// Encrypts the duty roster into content/duty.json. The plain file and the key live OUTSIDE this public repo.
// Usage: DUTY_KEY=<43 characters> node tools/duty-encrypt.mjs /path/outside/duty-plain.json
import fs from 'fs'; import path from 'path'; import { webcrypto as c } from 'crypto';
const k = Buffer.from(process.env.DUTY_KEY || '', 'base64url'), src = path.resolve(process.argv[2] || '');
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
if (k.length !== 32) throw Error('DUTY_KEY must be 32 bytes, base64url');
if (src.startsWith(root + path.sep)) throw Error('Keep the plain roster outside the repo');
const d = JSON.parse(fs.readFileSync(src, 'utf8'));
for (const m of d.months) { const n = new Date(+m.m.slice(0, 4), +m.m.slice(5), 0).getDate(); if (m.rows.length !== n || m.rows.some(r => r.length !== 4)) throw Error('Bad rows in ' + m.m); }
const iv = c.getRandomValues(new Uint8Array(12)), key = await c.subtle.importKey('raw', k, 'AES-GCM', false, ['encrypt']);
const ct = await c.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(d)));
fs.writeFileSync(path.join(root, 'content/duty.json'), JSON.stringify({ v: Date.now(), iv: Buffer.from(iv).toString('base64url'), ct: Buffer.from(ct).toString('base64url') }));
