import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const folder = join(homedir(), '.catcher');
const keystore = join(folder, 'release.jks');
const passwordFile = join(folder, 'release-password.txt');
const alias = 'catcher';

if (existsSync(keystore)) throw new Error(`${keystore} already exists`);

const password = randomBytes(24).toString('hex');
const keytool = process.env.JAVA_HOME ? join(process.env.JAVA_HOME, 'bin', 'keytool') : 'keytool';

mkdirSync(folder, { recursive: true, mode: 0o700 });
writeFileSync(passwordFile, password, { mode: 0o600 });
execFileSync(
  keytool,
  [
    ...['-genkeypair', '-keystore', keystore, '-alias', alias, '-keyalg', 'RSA', '-keysize', '4096', '-validity', '10000'],
    ...['-dname', 'CN=CATCHER', '-storepass:env', 'KEYSTORE_PASSWORD', '-keypass:env', 'KEYSTORE_PASSWORD'],
  ],
  { env: { ...process.env, KEYSTORE_PASSWORD: password }, stdio: ['ignore', 'inherit', 'inherit'] },
);

const secrets = {
  ANDROID_KEYSTORE: readFileSync(keystore, 'base64'),
  ANDROID_KEYSTORE_PASSWORD: password,
  ANDROID_KEY_ALIAS: alias,
};
for (const [name, input] of Object.entries(secrets)) {
  execFileSync('gh', ['secret', 'set', name], { input, stdio: ['pipe', 'inherit', 'inherit'] });
}

console.log(`Back up ${folder}. Updates can only be installed when they are signed with this key.`);
