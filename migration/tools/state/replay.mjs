import fs from 'node:fs';
import { dirname, join } from 'node:path';
import { replay } from './state.mjs';

const journal = process.argv[2];
const events = JSON.parse(fs.readFileSync(journal));
const snapshot = replay(events, hash => fs.readFileSync(join(dirname(journal), 'evidence', hash + '.json')));
console.log(JSON.stringify(snapshot, null, 2));
