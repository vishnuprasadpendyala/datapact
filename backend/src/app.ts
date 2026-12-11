import 'dotenv/config';
import express from 'express';
import {readRoles,type Roles} from './config.js';
import {openStore} from './storage.js';
type Options={storageDir?:string;fixtureDir?:string;now?:()=>number;roles?:Partial<Roles>;origin?:string;};
/** PBI-01: application factory with explicit resource ownership. */
export function createApp(options:Options={}){
  const roles=readRoles(1,options.roles);
  const now=options.now??(()=>Math.floor(Date.now()/1000));
  const store=openStore(options.storageDir??(process.env.STORAGE_DIR||'storage/private'),options.fixtureDir??(process.env.FIXTURE_DIR||'fixtures'),1);
  const app=express();app.disable('x-powered-by');app.disable('etag');
  app.use((_req,res,next)=>{res.set('Cache-Control','no-store');next();});
  app.use(express.json({limit:'16kb'}));
  app.get('/health',(_req,res)=>res.json({status:'ok'}));
  app.use((_req,res)=>res.sendStatus(404));
  app.use((_err:unknown,_req:express.Request,res:express.Response,_next:express.NextFunction)=>res.sendStatus(400));
  let closed=false;
  return {app,close(){if(closed)return;closed=true;store.close();}};
}
