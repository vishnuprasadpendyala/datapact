import type { Express, Request } from 'express';
import { getAddress, verifyMessage } from 'ethers';
import { token } from './core.js';
import type { Roles } from './config.js';
/**
 * Installs one-use signed challenges and bounded in-memory wallet sessions.
 * Authentication establishes control of an allowlisted wallet, not a person's
 * identity or institutional authority. The institution assigns the wallet roles.
 * @param app - Express application receiving the authentication middleware.
 * @param config - Allowed roles, deployment context, clock in Unix seconds and origin.
 * @returns Session validation and resource cleanup operations.
 */
export function installAuthentication(
  app: Express,
  config: Roles & {
    now: () => number;
    origin?: string;
  }
) {
  const { sender, receiver, contract, chainId, now } = config;
  const origin = config.origin ?? process.env.FRONTEND_ORIGIN ?? 'http://127.0.0.1:5173';
  const challenges = new Map<
      string,
      {
        wallet: string;
        message: string;
        expiry: number;
      }
    >(),
    sessions = new Map<
      string,
      {
        wallet: string;
        expiry: number;
      }
    >(),
    rate = new Map<
      string,
      {
        count: number;
        until: number;
      }
    >();
  const cleanup = () => {
    const time = now();
    for (const [k, v] of challenges) if (v.expiry <= time) challenges.delete(k);
    for (const [k, v] of sessions) if (v.expiry <= time) sessions.delete(k);
    for (const [k, v] of rate) if (v.until <= time) rate.delete(k);
  };
  const timer = setInterval(cleanup, 60000).unref();
  app.use(['/api/challenge', '/api/login'], (req, res, next) => {
    cleanup();
    const key = req.ip || 'local';
    const time = now();
    let entry = rate.get(key);
    if (!entry) {
      if (rate.size >= 1000) return res.sendStatus(429);
      entry = { count: 0, until: time + 60 };
      rate.set(key, entry);
    }
    if (++entry.count > 30) return res.sendStatus(429);
    next();
  });
  app.post('/api/challenge', (req, res) => {
    let wallet: string;
    try {
      wallet = getAddress(req.body?.wallet);
    } catch {
      return res.sendStatus(403);
    }
    if (![sender, receiver].includes(wallet) || challenges.size >= 1000) return res.sendStatus(403);
    const nonce = token(),
      expiry = now() + 120;
    const message = `DataPact local authentication\nOrigin: ${origin}\nWallet: ${wallet}\nChain: ${chainId}\nContract: ${contract}\nNonce: ${nonce}\nExpiry: ${expiry}`;
    challenges.set(nonce, { wallet, message, expiry });
    res.json({ nonce, message });
  });
  app.post('/api/login', (req, res) => {
    const { nonce, signature } = req.body ?? {};
    if (typeof nonce !== 'string' || !/^[0-9a-f]{64}$/.test(nonce)) return res.sendStatus(403);
    const c = challenges.get(nonce);
    // Consume every presented challenge before verifying its signature to prevent replay.
    challenges.delete(nonce);
    if (
      !c ||
      c.expiry <= now() ||
      typeof signature !== 'string' ||
      !/^0x(?:[0-9a-fA-F]{128}|[0-9a-fA-F]{130})$/.test(signature)
    )
      return res.sendStatus(403);
    try {
      if (verifyMessage(c.message, signature) !== c.wallet) return res.sendStatus(403);
    } catch {
      return res.sendStatus(403);
    }
    // A successful login replaces any earlier session for the same wallet.
    for (const [k, v] of sessions) if (v.wallet === c.wallet) sessions.delete(k);
    const key = token(),
      expiry = now() + 900;
    sessions.set(key, { wallet: c.wallet, expiry });
    res.json({
      token: key,
      expiry,
      wallet: c.wallet,
      role: c.wallet === sender ? 'sender' : 'receiver',
    });
  });
  const bearer = (req: Request) =>
    /^Bearer ([0-9a-f]{64})$/.exec(req.get('Authorization') || '')?.[1] || '';
  const sessionValid = (req: Request, wallet: string) => {
    const s = sessions.get(bearer(req));
    return !!s && s.wallet === wallet && s.expiry > now();
  };
  app.use('/api', (req, res, next) => {
    const s = sessions.get(bearer(req));
    if (!s || s.expiry <= now()) return res.sendStatus(401);
    res.locals.wallet = s.wallet;
    next();
  });
  app.post('/api/logout', (req, res) => {
    sessions.delete(bearer(req));
    res.sendStatus(204);
  });
  return {
    sessionValid,
    close: () => {
      clearInterval(timer);
      sessions.clear();
      challenges.clear();
      rate.clear();
    },
  };
}
