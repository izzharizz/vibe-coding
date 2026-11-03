import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

test('auth initializes only at request time, rejects missing secrets and reuses its instance', () => {
  const source = ts.transpileModule(readFileSync(new URL('../lib/auth/server.ts', import.meta.url), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const env = {};
  let calls = 0;
  const instance = { getSession() {} };
  const exports = {};
  runInNewContext(source, { exports, process: { env }, require: () => ({ createNeonAuth: config => {
    calls++;
    assert.equal(config.cookies.secret, env.NEON_AUTH_COOKIE_SECRET);
    return instance;
  } }) });
  assert.equal(calls, 0);
  assert.throws(() => exports.getAuth(), /NEON_AUTH_BASE_URL/);
  env.NEON_AUTH_BASE_URL = 'https://auth.example.test';
  assert.throws(() => exports.getAuth(), /NEON_AUTH_COOKIE_SECRET/);
  env.NEON_AUTH_COOKIE_SECRET = 'short';
  assert.throws(() => exports.getAuth(), /at least 32/);
  assert.equal(calls, 0);
  env.NEON_AUTH_COOKIE_SECRET = 'synthetic-test-secret-only-32-characters';
  assert.equal(exports.getAuth(), instance);
  assert.equal(exports.getAuth(), instance);
  assert.equal(calls, 1);
});
