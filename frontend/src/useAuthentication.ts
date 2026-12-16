import { useEffect, useRef, useState } from 'react';
import { BrowserProvider, getAddress, isError, type Eip1193Provider } from 'ethers';
import type { Api, Session } from './types.js';
import { createSessionGate } from './session.js';
type WalletProvider = Eip1193Provider & {
    on?: (event: string, handler: () => void) => void;
    removeListener?: (event: string, handler: () => void) => void;
};
export function walletProvider() {
    const eth = (window as Window & {
        ethereum?: WalletProvider;
    }).ethereum;
    if (!eth)
        throw Error('Install MetaMask');
    return eth;
}
async function logout(token: string) {
    const r = await fetch('/api/logout', { method: 'POST', headers: { Authorization: 'Bearer ' + token }, cache: 'no-store', signal: AbortSignal.timeout(5000) });
    if (!r.ok && r.status !== 401)
        throw Error('Logout failed');
}
export function useAuthentication() {
    const [session, setSession] = useState<Session | null>(null), [message, setMessage] = useState(''), [busy, setBusy] = useState(false);
    const gate = useRef(createSessionGate()).current, loginBusy = useRef(false);
    function clear() {
        const old = gate.clear();
        const epoch = gate.epoch();
        setSession(null);
        setMessage('');
        if (old)
            void logout(old.token).catch(() => {
                if (gate.valid(epoch))
                    setMessage('Signed out locally; server session may remain valid until expiry.');
            });
    }
    useEffect(() => {
        const eth = (window as Window & {
            ethereum?: WalletProvider;
        }).ethereum;
        const changed = () => clear();
        eth?.on?.('accountsChanged', changed);
        eth?.on?.('chainChanged', changed);
        eth?.on?.('disconnect', changed);
        return () => { eth?.removeListener?.('accountsChanged', changed); eth?.removeListener?.('chainChanged', changed); eth?.removeListener?.('disconnect', changed); };
    }, []);
    useEffect(() => {
        if (!session)
            return;
        const t = setTimeout(clear, Math.max(0, session.expiry * 1000 - Date.now()));
        return () => clearTimeout(t);
    }, [session]);
    async function request<T>(path: string, body: unknown, epoch: number, token?: string): Promise<T> {
        if (!gate.valid(epoch, token))
            throw Error('Session changed');
        const r = await fetch('/api/' + path, { method: body === undefined ? 'GET' : 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: body === undefined ? undefined : JSON.stringify(body), cache: 'no-store' });
        if (r.status === 401 && token && gate.valid(epoch, token))
            clear();
        if (!r.ok) {
            let message = `Request denied: ${r.status}`;
            if (r.headers.get('content-type')?.includes('application/json')) {
                const response = await r.json().catch(() => null);
                if (typeof response?.error === 'string') {
                    message = response.error;
                }
            }
            throw new Error(message);
        }
        const result = r.status === 204 ? null : await r.json();
        if (!gate.valid(epoch, token)) {
            if (path === 'login' && result?.token)
                void logout(result.token).catch(() => { });
            throw Error('Session changed');
        }
        return result as T;
    }
    async function login(expectedRole: Session['role']) {
        if (loginBusy.current || gate.current())
            return;
        loginBusy.current = true;
        setBusy(true);
        setMessage('');
        const epoch = gate.epoch();
        try {
            const p = new BrowserProvider(walletProvider());
            await p.send('eth_requestAccounts', []);
            if (!gate.valid(epoch))
                throw Error('Wallet changed; authenticate again');
            const signer = await p.getSigner();
            const address = await signer.getAddress();
            const challenge = await request<{
                nonce: string;
                message: string;
            }>('challenge', { wallet: address }, epoch);
            const accounts = await p.send('eth_accounts', []) as string[];
            if (!gate.valid(epoch) || !accounts.length || getAddress(accounts[0]) !== getAddress(address))
                throw Error('Wallet changed; authenticate again');
            const signature = await signer.signMessage(challenge.message);
            if (!gate.valid(epoch))
                throw Error('Wallet changed; authenticate again');
            const result = await request<Session>('login', { nonce: challenge.nonce, signature }, epoch);
            if (!result || result.wallet !== getAddress(address)) {
                if (result?.token)
                    void logout(result.token).catch(() => { });
                throw Error('Invalid login response');
            }
            if (result.role !== expectedRole) {
                const roleLabel = expectedRole === 'sender' ? 'Sender' : 'Receiver';
                const hint = `Wrong wallet. Select the DataPact ${roleLabel} account in MetaMask and authenticate again.`;
                try {
                    await logout(result.token);
                }
                catch {
                    throw Error(hint + ' Server sign-out failed; the unused session may remain valid until expiry.');
                }
                throw Error(hint);
            }
            if (!gate.install(epoch, result)) {
                void logout(result.token).catch(() => { });
                throw Error('Session changed or invalid login response');
            }
            setSession(result);
        }
        catch (error) {
            if (gate.valid(epoch)) {
                if (isError(error, 'ACTION_REJECTED')) {
                    setMessage('Authentication cancelled. You declined the request in MetaMask. Please try again.');
                }
                else {
                    const detail = error instanceof Error ? error.message : '';
                    const roleLabel = expectedRole === 'sender' ? 'Sender' : 'Receiver';
                    const wrongWallet = `Wrong wallet. Select the DataPact ${roleLabel} account in MetaMask and authenticate again.`;
                    const safeMessages = [
                        'Install MetaMask',
                        'Wallet changed; authenticate again',
                        'Session changed',
                        'Session changed or invalid login response',
                        'Invalid login response',
                        wrongWallet,
                        wrongWallet + ' Server sign-out failed; the unused session may remain valid until expiry.',
                    ];
                    if (safeMessages.includes(detail)) {
                        setMessage(detail);
                    }
                    else if (detail === 'Request denied: 403') {
                        setMessage('Authentication denied. Check the selected wallet or request a new signature.');
                    }
                    else if (detail === 'Request denied: 429') {
                        setMessage('Too many authentication attempts. Please try again later.');
                    }
                    else {
                        setMessage('Authentication could not be completed. Check MetaMask and the server connection, then try again.');
                    }
                }
            }
            else if (!gate.current()) {
                setMessage('Wallet or network changed; authenticate again.');
            }
        }
        finally {
            loginBusy.current = false;
            setBusy(false);
        }
    }
    function apiFor(s: Session): Api { const epoch = gate.epoch(); return <T,>(path: string, body?: unknown) => request<T>(path, body, epoch, s.token); }
    function assertSession(s: Session) {
        if (!gate.valid(gate.epoch(), s.token))
            throw Error('Session changed');
    }
    return { session, message, busy, login, clear, apiFor, assertSession };
}
