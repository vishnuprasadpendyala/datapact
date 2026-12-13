import 'dotenv/config';
import express from 'express';
import {readRoles,type Roles} from './config.js';
import {openStore} from './storage.js';
import {installAuthentication} from './authentication.js';
import {installGovernance} from './governance.js';
type Options={storageDir?:string;fixtureDir?:string;now?:()=>number;roles?:Partial<Roles>;origin?:string;};
/** PBI-03: application factory with explicit resource ownership. */
export function createApp(options:Options={}){
  const roles=readRoles(3,options.roles);
  const now=options.now??(()=>Math.floor(Date.now()/1000));
  const store=openStore(options.storageDir??(process.env.STORAGE_DIR||'storage/private'),options.fixtureDir??(process.env.FIXTURE_DIR||'fixtures'),3);
  const app=express();app.disable('x-powered-by');app.disable('etag');
  app.use((_req,res,next)=>{res.set('Cache-Control','no-store');next();});
  app.use(express.json({limit:'16kb'}));
  app.get('/health',(_req,res)=>res.json({status:'ok'}));
  const authentication=installAuthentication(app,{...roles,now,origin:options.origin});
  app.get('/api/config',(_req,res)=>res.json(roles));
  app.get('/api/datasets',(_req,res)=>res.json(store.catalogue()));
  app.get('/api/dataset-registration',(_req,res)=>{if(res.locals.wallet!==roles.sender)return res.sendStatus(403);res.json(store.registrationOptions());});
  app.post('/api/dataset-registration',(req,res)=>{
    if(res.locals.wallet!==roles.sender)return res.sendStatus(403);
    const id=req.body?.id;if(typeof id!=='string'||!store.registrationOptions().some(d=>d.id===id))return res.sendStatus(400);
    try{return res.status(200).json(store.register(id));}catch{return res.sendStatus(409);}
  });
  installGovernance(app,store,roles,now);
  app.use((_req,res)=>res.sendStatus(404));
  app.use((_err:unknown,_req:express.Request,res:express.Response,_next:express.NextFunction)=>res.sendStatus(400));
  let closed=false;
  return {app,close(){if(closed)return;closed=true;authentication.close();store.close();}};
}
