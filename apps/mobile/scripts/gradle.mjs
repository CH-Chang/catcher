import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';

const gradle = process.platform === 'win32' ? '.\\gradlew.bat' : './gradlew';
const { status } = spawnSync(`${gradle} ${process.argv.slice(2).join(' ')}`, {
  cwd: resolve(import.meta.dirname, '../android'),
  shell: true,
  stdio: 'inherit',
});
process.exit(status ?? 1);
