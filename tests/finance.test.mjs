import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateLoan, installmentDate, monthlyTotal, compareTotals, shiftMonth, categoryDefinitions } from '../app/dashboard/finance.ts';

const base = { principal: 100000, rate: 12, rateUnit: 'annual', months: 12, method: 'reducing', mode: 'emi', payment: 10000, fee: 0, feeTax: 0, interestTax: 0, paid: 0, firstDue: '2026-01-31' };
test('nine supplied category codes are present', () => {
  assert.deepEqual(categoryDefinitions.map(c=>c.code), ['EC','CC','UE','DE','OF','TM','EE','BL','SE']);
});
test('reducing balance EMI matches reference calculation and amortizes principal', () => {
  const result=calculateLoan(base);
  assert.equal(result.basePayment,8884.88);
  assert.equal(result.rows.length,12);
  assert.equal(result.rows.at(-1).balance,0);
  assert.ok(Math.abs(result.rows.reduce((s,r)=>s+r.principal,0)-100000)<0.01);
  assert.equal(result.rows[0].interest,1000);
  assert.ok(result.rows[1].interest < result.rows[0].interest);
});
test('zero-interest loans spread principal and clear rounding residual', () => {
  const r=calculateLoan({...base,principal:1000,rate:0,months:3});
  assert.equal(r.basePayment,333.33); assert.equal(r.total,1000); assert.equal(r.interest,0); assert.equal(r.rows.at(-1).principal,333.34);
});
test('flat interest remains based on original principal', () => {
  const r=calculateLoan({...base,method:'flat'});
  assert.equal(r.interest,12000);assert.equal(r.total,112000);assert.ok(r.rows.every(row=>row.interest===1000));
});
test('monthly and nominal annual rate inputs are equivalent', () => {
  assert.deepEqual(calculateLoan(base),calculateLoan({...base,rate:1,rateUnit:'monthly'}));
});
test('fees and taxes are included exactly once and remain separate from remaining instalments', () => {
  const r=calculateLoan({...base,fee:500,feeTax:18,interestTax:18,paid:2});
  assert.equal(r.upfront,590);assert.equal(r.rows[0].tax,180);
  assert.equal(r.next.number,3);assert.equal(r.outstanding,r.rows[1].balance);
  assert.ok(Math.abs(r.total-r.remaining-r.rows[0].total-r.rows[1].total-590)<0.01);
});
test('fully repaid loan has no remaining payment', () => {
  const r=calculateLoan({...base,paid:12}); assert.equal(r.next,null);assert.equal(r.remaining,0);assert.equal(r.outstanding,0);
});
test('fixed-payment card plan includes interest tax in payment and reduces final payment', () => {
  const r=calculateLoan({...base,mode:'revolving',payment:10000,interestTax:18});
  assert.equal(r.rows[0].total,10000); assert.equal(r.rows[0].principal,8820);assert.equal(r.rows.at(-1).balance,0); assert.ok(r.rows.at(-1).total<=10000);
});
test('rejects card payments that cannot repay the debt', () => {
  assert.throws(()=>calculateLoan({...base,mode:'revolving',payment:1000}), /does not cover/);
  assert.throws(()=>calculateLoan({...base,mode:'revolving',rate:0,payment:1}), /600 months/);
});
test('invalid inputs do not generate misleading schedules', () => {
  for (const patch of [{principal:0},{rate:-1},{rate:NaN},{months:0},{months:1.5},{months:601},{paid:13},{fee:-1},{interestTax:101},{firstDue:'2026-02-30'}]) assert.throws(()=>calculateLoan({...base,...patch}));
});
test('end-of-month and leap-year due dates clamp without drifting', () => {
  assert.equal(installmentDate('2026-01-31',1),'2026-02-28');assert.equal(installmentDate('2026-01-31',2),'2026-03-31');assert.equal(installmentDate('2028-01-31',1),'2028-02-29');
});
test('monthly totals use exact month and handle additions or deletions', () => {
  const e=[{date:'2026-09-01',amount:100},{date:'2026-10-01',amount:0.1},{date:'2026-10-03',amount:0.2}];
  assert.equal(monthlyTotal(e,'2026-10'),0.3);assert.equal(monthlyTotal(e.slice(0,2),'2026-10'),0.1);assert.equal(monthlyTotal(e,'2026-11'),0);
});
test('comparison uses chosen baseline and never divides by zero', () => {
  assert.equal(compareTotals(150,100).percent,50);assert.equal(compareTotals(50,100).percent,-50);assert.equal(compareTotals(100,100).percent,0);assert.equal(compareTotals(100,0).percent,null);assert.equal(compareTotals(0,0).percent,null);
});
test('month navigation crosses year boundaries', () => {
  assert.equal(shiftMonth('2026-01',-1),'2025-12');assert.equal(shiftMonth('2026-12',1),'2027-01');
});
