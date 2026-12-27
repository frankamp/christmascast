// Games that passed vetting, plus anything in candidates/ (a local folder, not in the repo).
import fs from 'node:fs';
import tanks from './tanks.js';
import survivors from './survivors.js';
import tree from './tree.js';
import ostrich from './ostrich.js';
import grab from './grab.js';
import chimney from './chimney.js';
import { SPR } from './base.js';
export { SPR };
export const GAMES = [tanks, survivors, tree, ostrich, grab, chimney];
const local = new URL('../candidates/index.js', import.meta.url);
if (!process.env.NO_CANDIDATES && fs.existsSync(local)) GAMES.push(...(await import(local.href)).default.map(g => ({ ...g, candidate: true })));
