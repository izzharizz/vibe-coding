import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import nextEnv from "@next/env";
import pg from "pg";
import { readFile } from "node:fs/promises";
import { utils, write } from "xlsx";
import { createRemoteJWKSet, jwtVerify } from "jose";

nextEnv.loadEnvConfig(process.cwd());
const base = process.env.TEST_BASE_URL || "http://localhost:3100";
const testAi = process.argv.includes("--ai");
if (testAi && !(process.env.GEMINI_API_KEY?.trim() || process.env.GOOGLE_API_KEY?.trim())) throw new Error("Save GEMINI_API_KEY in .env.local before running the live AI test.");
const accounts = [];
const resources = { expenses: [], loans: [], uploads: [] };
function browser() {
  const jar = new Map();
  return async (path, options = {}) => {
    const headers = new Headers(options.headers);
    headers.set("Origin", base);
    if (jar.size) headers.set("Cookie", [...jar].map(([key,value])=>`${key}=${value}`).join("; "));
    if (options.body && !(options.body instanceof FormData)) headers.set("Content-Type","application/json");
    const response = await fetch(base+path,{...options,headers,redirect:"manual",signal:AbortSignal.timeout(90000)});
    for(const cookie of response.headers.getSetCookie()) {
      const [pair]=cookie.split(";"); const index=pair.indexOf("=");
      if (/max-age=0(?:;|$)/i.test(cookie)) jar.delete(pair.slice(0,index));
      else jar.set(pair.slice(0,index),pair.slice(index+1));
    }
    return response;
  };
}
const pass = message => console.log(`PASS: ${message}`);
async function json(response, expected=200) {
  const body=await response.json();
  assert.equal(response.status,expected,`HTTP ${response.status}: ${body?.error?.message || body?.error || body?.message || "unexpected response"}`);
  return body;
}
const a=browser(), b=browser(), anonymous=browser();
async function createAccount(client) {
  const email=`clarity-test-${randomUUID()}@example.com`;
  const password=randomUUID()+"Aa9!";
  const result=await json(await client("/api/auth/sign-up/email",{method:"POST",body:JSON.stringify({email,password,name:"Integration test"})}));
  assert.ok(result.user?.id,"Sign-up must create a user.");
  accounts.push({id:result.user.id,email,password});
  return accounts.at(-1);
}
let completed=false;
try {
  const dashboard=await anonymous("/dashboard");
  assert.ok([302,303,307,308].includes(dashboard.status));
  assert.match(dashboard.headers.get("location") || "",/auth\/sign-in/);
  pass("signed-out dashboard redirects to sign-in");
  for (const path of ["/api/backend/expenses","/api/backend/loans","/api/backend/uploads","/api/ai/status"]) {
    const response=await anonymous(path); assert.ok([401,302,307].includes(response.status),`${path} must deny anonymous access`);
  }
  pass("anonymous app API requests denied");
  const native=await fetch(new URL("expenses",process.env.NEON_FUNCTION_HELLO_BASE_URL),{signal:AbortSignal.timeout(90000)});
  assert.equal(native.status,401);pass("native Neon Function rejects requests without credentials");
  const first=await createAccount(a);await createAccount(b);
  const session=await json(await a("/api/auth/get-session"));assert.equal(session.user.id,first.id);
  pass("Neon Auth sign-up and session restoration");
  const wrong=await anonymous("/api/auth/sign-in/email",{method:"POST",body:JSON.stringify({email:first.email,password:"wrong-password-123"})});
  assert.equal(wrong.status,401);pass("wrong password rejected");
  const tokenResult=await json(await a("/api/auth/token"));
  assert.equal(typeof tokenResult.token,"string");
  const issuer=new URL(process.env.NEON_AUTH_BASE_URL).origin;
  await jwtVerify(tokenResult.token,createRemoteJWKSet(new URL(process.env.NEON_AUTH_JWKS_URL)),{issuer,audience:issuer,algorithms:["EdDSA"]});
  pass("Auth JWT signature, issuer, audience and expiry validated");
  const direct=await fetch(new URL("expenses",process.env.NEON_FUNCTION_HELLO_BASE_URL),{headers:{Authorization:`Bearer ${tokenResult.token}`,"X-Secret":process.env.ORIGIN_SECRET},signal:AbortSignal.timeout(90000)});
  await json(direct);
  pass("authenticated direct Function invocation");
  const entry={description:"Integration test groceries",amount:123.45,date:"2026-11-02",category:"Daily Expenses",source:"Typed"};
  const created=await json(await a("/api/backend/expenses",{method:"POST",body:JSON.stringify({entries:[entry]})}),201);
  const id=created.entries[0].id;resources.expenses.push(id);
  assert.equal(created.entries[0].amount,123.45);
  const read=await json(await a("/api/backend/expenses"));assert.equal(read.entries.find(row=>row.id===id).amount,123.45);
  await json(await a(`/api/backend/expenses/${id}`,{method:"PUT",body:JSON.stringify({...entry,amount:150})}));
  assert.equal((await json(await a("/api/backend/expenses"))).entries.find(row=>row.id===id).amount,150);
  pass("Postgres expense create/read/update survives new HTTP requests through Neon Functions");
  const other=await json(await b("/api/backend/expenses"));assert.equal(other.entries.length,0);
  assert.equal((await b(`/api/backend/expenses/${id}`,{method:"DELETE"})).status,404);
  assert.equal((await b(`/api/backend/expenses/${id}`,{method:"PUT",body:JSON.stringify(entry)})).status,404);
  pass("cross-account expense reads, updates and deletes denied");
  assert.equal((await a("/api/backend/expenses",{method:"POST",body:JSON.stringify({entries:[{...entry,date:"2026-02-30"}]})})).status,400);
  assert.equal((await a("/api/backend/expenses",{method:"POST",body:JSON.stringify({entries:[{...entry,amount:-1}]})})).status,400);
  pass("invalid expense dates and amounts rejected by backend");
  const loan={name:"Test loan",lender:"Test lender",kind:"Personal loan",principal:"12000",rate:"12",rateUnit:"annual",months:"12",method:"reducing",mode:"emi",payment:"1200",fee:"0",feeTax:"0",interestTax:"0",paid:"0",firstDue:"2026-12-01"};
  const saved=await json(await a("/api/backend/loans",{method:"POST",body:JSON.stringify(loan)}),201);
  const loanId=saved.loan.id;resources.loans.push(loanId);
  await json(await a(`/api/backend/loans/${loanId}`,{method:"PUT",body:JSON.stringify({...loan,principal:"24000"})}));
  assert.equal((await json(await a("/api/backend/loans"))).loans.find(row=>row.id===loanId).form.principal,"24000");
  assert.equal((await json(await b("/api/backend/loans"))).loans.length,0);
  assert.equal((await b(`/api/backend/loans/${loanId}`,{method:"DELETE"})).status,404);
  pass("loan create/update/reload and account isolation");
  const content="Date,Description,Amount\n2026-11-02,Test groceries,123.45\n";
  const form=new FormData();form.append("file",new File([content],"integration-test.csv",{type:"text/csv"}));
  const uploaded=await json(await a("/api/backend/uploads",{method:"POST",body:form}),201);
  const uploadId=uploaded.upload.id;resources.uploads.push(uploadId);
  const list=await json(await a("/api/backend/uploads"));assert.ok(list.uploads.some(row=>row.id===uploadId));
  const signed=await json(await a(`/api/backend/uploads/${uploadId}`));
  const download=await fetch(signed.url,{signal:AbortSignal.timeout(30000)});assert.equal(download.status,200);assert.equal(await download.text(),content);
  const unsigned=new URL(signed.url);unsigned.search="";
  assert.ok([401,403].includes((await fetch(unsigned,{signal:AbortSignal.timeout(30000)})).status));
  assert.equal((await b(`/api/backend/uploads/${uploadId}`)).status,404);
  assert.equal((await b(`/api/backend/uploads/${uploadId}`,{method:"DELETE"})).status,404);
  pass("private Object Storage upload/list/download; anonymous and cross-account access denied");
  await json(await a(`/api/backend/uploads/${uploadId}`,{method:"DELETE"}));resources.uploads=[];
  assert.equal((await a(`/api/backend/uploads/${uploadId}`)).status,404);
  pass("file deletion removes access");
  if(testAi) {
    const status=await json(await a("/api/ai/status"));assert.equal(status.configured,true,"Restart the app after saving GEMINI_API_KEY.");
    const previous=await json(await a("/api/backend/expenses",{method:"POST",body:JSON.stringify({entries:[{...entry,description:"Previous month test groceries",date:"2026-10-02",amount:100}]})}),201);
    const previousId=previous.entries[0].id;resources.expenses.push(previousId);
    const summary=await json(await a("/api/ai/summary",{method:"POST",body:JSON.stringify({month:"2026-11"})}));
    assert.equal(typeof summary.headline,"string");assert.ok(summary.comparison.length>0);assert.ok(summary.suggestions.length>0);assert.ok(summary.observations.every(row=>typeof row.finding==="string"&&typeof row.evidence==="string"));
    pass("live Gemini summary compares synthetic saved months and returns saving suggestions");
    const book=utils.book_new();utils.book_append_sheet(book,utils.aoa_to_sheet([["Date","Description","Amount INR"],["2026-11-02","Groceries",123.45]]),"Expenses");
    const fixtures=[
      {name:"expenses.csv",kind:"document",bytes:Buffer.from("Date,Description,Amount INR\n2026-11-02,Groceries,123.45"),amount:123.45},
      {name:"expenses.xlsx",kind:"document",bytes:write(book,{type:"buffer",bookType:"xlsx"}),amount:123.45},
      {name:"handwritten.png",kind:"handwritten",bytes:await readFile(new URL("../tests/fixtures/expenses.png",import.meta.url)),amount:150},
    ];
    for(const fixture of fixtures) {
      const form=new FormData();form.append("file",new File([fixture.bytes],fixture.name));form.append("kind",fixture.kind);
      const extracted=await json(await a("/api/ai/extract",{method:"POST",body:form}));
      assert.ok(extracted.entries.some(row=>row.amount===fixture.amount&&row.date==="2026-11-02"),`${fixture.name} should yield the known expense amount and date`);
      pass(`live Gemini extraction: ${fixture.name}`);
    }
    assert.equal((await json(await a("/api/backend/expenses"))).entries.length,2);
    pass("AI extraction creates drafts without automatically saving expenses");
    await json(await a(`/api/backend/expenses/${previousId}`,{method:"DELETE"}));resources.expenses=resources.expenses.filter(value=>value!==previousId);
  }
  await json(await a(`/api/backend/expenses/${id}`,{method:"DELETE"}));resources.expenses=[];
  await json(await a(`/api/backend/loans/${loanId}`,{method:"DELETE"}));resources.loans=[];
  assert.equal((await json(await a("/api/backend/expenses"))).entries.length,0);
  assert.equal((await json(await a("/api/backend/loans"))).loans.length,0);
  pass("expense and loan deletion persists");
  const status=await json(await a("/api/ai/status"));
  if(!status.configured) {
    assert.equal((await a("/api/ai/summary",{method:"POST",body:JSON.stringify({month:"2026-11"})})).status,503);
    pass("AI unavailable state is explicit (no Gemini API key)");
  } else if (!testAi) console.log("SKIP: live AI inference is outside this backend smoke test. Use npm run test:ai.");
  await json(await a("/api/auth/sign-out",{method:"POST",body:"{}"}));
  assert.equal((await json(await a("/api/auth/get-session"))),null);
  await json(await a("/api/auth/sign-in/email",{method:"POST",body:JSON.stringify({email:first.email,password:first.password})}));
  assert.equal((await json(await a("/api/auth/get-session"))).user.id,first.id);
  pass("sign-out, sign-in and restored authenticated session");
  completed=true;
} finally {
  for(const [type,ids] of Object.entries(resources)) for(const id of ids) {
    try { await a(`/api/backend/${type}/${id}`,{method:"DELETE"}); } catch { /* DB cleanup below is a second safeguard. */ }
  }
  const pool=new pg.Pool({connectionString:process.env.DATABASE_URL_UNPOOLED,max:1,connectionTimeoutMillis:15000});
  try {
    for(const account of accounts) {
      // Only the test accounts created by this invocation can be removed.
      for(const table of ["clarity_expenses","clarity_loans","clarity_uploads"]) await pool.query(`DELETE FROM ${table} WHERE user_id=$1`,[account.id]);
      await pool.query('DELETE FROM neon_auth."user" WHERE id=$1 AND email=$2',[account.id,account.email]);
    }
    if(accounts.length)pass("temporary test users and records cleaned up");
  } finally {await pool.end();}
}
if(completed) console.log(testAi ? "PASS: Gemini summaries and extraction verified end to end; test data cleaned up." : "PASS: All enabled Neon services verified end to end.");
