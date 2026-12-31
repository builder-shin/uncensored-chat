// 고정 키로 서명한 APK를 만든다. `--test`는 가짜 서버(scripts/fake-server.mjs)에 붙는 시험용이다.
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const test = process.argv.includes('--test');
const keys = join(homedir(), '.android-keys/uncensored-chat');
const password = readFileSync(join(keys, 'password.txt'), 'utf8').trim();
const expected = readFileSync(join(keys, 'certificate-sha256.txt'), 'utf8').trim();
const sdk = process.env.ANDROID_HOME ?? join(homedir(), 'Library/Android/sdk');

const sign = 'ORG_GRADLE_PROJECT_android.injected.signing';
const env = {
  ...process.env,
  ANDROID_HOME: sdk,
  JAVA_HOME: process.env.JAVA_HOME ?? '/Applications/Android Studio.app/Contents/jbr/Contents/Home',
  NODE_ENV: 'production',
  EXPO_PUBLIC_TEST_API: test ? 'http://10.0.2.2:8797/v1' : '',
  [`${sign}.store.file`]: join(keys, 'release.keystore'),
  [`${sign}.store.password`]: password,
  [`${sign}.key.alias`]: 'uncensored-chat',
  [`${sign}.key.password`]: password,
};
const run = (cmd, args, cwd = '.') => execFileSync(cmd, args, { cwd, env, stdio: 'inherit' });

run('npx', ['expo', 'prebuild', '-p', 'android', '--clean', '--no-install']);
// 에뮬레이터와 S21, S25는 모두 arm64다. Gradle 데몬이 이전 환경 변수를 쓰지 않게 --no-daemon으로 돌린다.
run('./gradlew', ['assembleRelease', '--no-daemon', '--build-cache', '-PreactNativeArchitectures=arm64-v8a'], 'android');

const built = 'android/app/build/outputs/apk/release/app-release.apk';
const tools = join(sdk, 'build-tools', readdirSync(join(sdk, 'build-tools')).sort().at(-1));
const certs = execFileSync(join(tools, 'apksigner'), ['verify', '--print-certs', built], { env, encoding: 'utf8' });
if (!certs.includes(expected)) throw new Error(`서명이 고정 키와 다릅니다.\n${certs}`);

const { version } = JSON.parse(readFileSync('package.json', 'utf8'));
const out = `dist/uncensored-chat-${test ? 'TEST' : version}.apk`;
mkdirSync('dist', { recursive: true });
copyFileSync(built, out);
console.log(`서명 확인 완료: ${out}`);
