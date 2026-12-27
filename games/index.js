// Games that passed vetting, plus anything in candidates/ (a local folder, not in the repo).
import fs from 'node:fs';
import tanks from './tanks.js';
import dungeon from './dungeon.js';
import { SPR } from './base.js';
export { SPR };
export const GAMES = [tanks, dungeon];
const local = new URL('../candidates/index.js', import.meta.url);
if (!process.env.NO_CANDIDATES && fs.existsSync(local)) GAMES.push(...(await import(local.href)).default.map(g => ({ ...g, candidate: true })));
