import { existsSync, writeFileSync } from 'node:fs';
import { createSecrets } from './secrets.mjs';

const file = new URL('../.dev.vars', import.meta.url);

if (!existsSync(file)) writeFileSync(file, `${await createSecrets()}\nLOCAL_SIGN_IN=true\nDEMO_BANK=true\n`);
