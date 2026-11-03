import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';
import * as finance from '../app/dashboard/finance.ts';

// Exercise the actual route with an authenticated session and isolated saved data.
function summaryRoute(entries, provider) {
  const filename = new URL('../app/api/ai/summary/route.ts', import.meta.url);
  const source = ts.transpileModule(readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const exports = {};
  const require = createRequire(filename);
  runInNewContext(source, { exports, Response, URL, require: name => {
    if (name.endsWith('/finance')) return finance;
    if (name === '@/lib/auth/server') return { getAuth: () => ({ getSession: async () => ({ data: { user: { id: 'test' } } }) }) };
    if (name === '@/lib/backend') return { backendRequest: async () => Response.json({ entries }) };
    if (name === '../shared') return { configured: () => true, structuredResponse: provider, errorResponse: () => Response.json({ error: 'Failed' }, { status: 502 }) };
    return require(name);
  } });
  return exports.POST;
}

test('AI review accepts month-only requests and aggregates more than 500 saved entries', async () => {
  const entries = Array.from({ length: 501 }, () => ({ date: '2026-11-03', description: 'Groceries', category: 'Daily Expenses', amount: 10 }));
  entries.push({ date: '2026-10-03', description: 'Groceries', category: 'Daily Expenses', amount: 100 });
  const route = summaryRoute(entries, async parts => {
    const input = JSON.parse(parts[0].text);
    assert.equal(input.transactions.length, 100);
    assert.equal(input.transactionsAreSample, true);
    assert.equal(input.totals[0].count, 501);
    assert.equal(input.totals[0].categories.find(row => row.category === 'Daily Expenses').amount, 5010);
    assert.equal(input.totals[1].count, 1);
    return { headline: 'Review', comparison: 'Compared', observations: [], suggestions: [] };
  });
  const response = await route(new Request('http://localhost/api/ai/summary', { method: 'POST', body: JSON.stringify({ month: '2026-11' }) }));
  assert.equal(response.status, 200);
  assert.equal((await response.json()).headline, 'Review');
});

test('empty selected months do not call the AI provider', async () => {
  const route = summaryRoute([], () => assert.fail('Unexpected provider call'));
  const response = await route(new Request('http://localhost/api/ai/summary', { method: 'POST', body: JSON.stringify({ month: '2026-11' }) }));
  assert.equal(response.status, 400);
});
