import test from 'node:test';
import assert from 'node:assert/strict';
import { expenseDate, localDate, uploadYear } from '../lib/expense-date.ts';

test('normalizes Indian numeric and named dates without changing the day', () => {
  for (const value of ['03/11/2026', '3-11-26', '2026-11-3', '3 Nov 2026']) {
    assert.equal(expenseDate(value), '2026-11-03');
  }
  assert.equal(expenseDate('29/02/2028'), '2028-02-29');
});
test('missing, partial and impossible dates stay blank for user review', () => {
  for (const value of ['', null, '03/11', '31/02/2026', '29/02/2026', '2026-13-01', '1999-01-01']) {
    assert.equal(expenseDate(value), '');
  }
});
test('default date uses local calendar fields in ISO order', () => {
  assert.equal(localDate(new Date(2026, 10, 3, 0, 5)), '2026-11-03');
});
test('upload dates without a year use the supplied current year', () => {
  assert.equal(expenseDate('21/OCT', 2026), '2026-10-21');
  assert.equal(expenseDate('5/JAN', 2026), '2026-01-05');
  assert.equal(expenseDate('5 january', 2027), '2027-01-05');
  assert.equal(expenseDate('21/10', 2026), '2026-10-21');
  assert.equal(expenseDate('21/OCT/2024', 2026), '2024-10-21');
  assert.equal(expenseDate('5/JAN/25', 2026), '2025-01-05');
  assert.equal(expenseDate('29/FEB', 2026), '');
  assert.equal(expenseDate('29/FEB', 2028), '2028-02-29');
  assert.equal(expenseDate('5/JANgarbage', 2026), '');
  assert.equal(expenseDate('OCT', 2026), '');
});
test('upload year rolls over at Indian midnight rather than server midnight', () => {
  assert.equal(uploadYear(new Date('2026-12-31T18:29:59Z')), 2026);
  assert.equal(uploadYear(new Date('2026-12-31T18:30:00Z')), 2027);
});
