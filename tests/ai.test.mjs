import test from "node:test";
import assert from "node:assert/strict";
import { configured, structuredResponse, errorResponse } from "../app/api/ai/shared.ts";
import { filePart } from "../app/api/ai/file-input.ts";
import { utils, write } from "xlsx";

async function mockProvider(fetcher, run, key="test-key-not-real") {
  const previous = Object.fromEntries(["GEMINI_API_KEY","GOOGLE_API_KEY","GEMINI_MODEL"].map(name=>[name,process.env[name]]));
  const oldFetch=globalThis.fetch;
  delete process.env.GOOGLE_API_KEY;delete process.env.GEMINI_MODEL;
  if(key)process.env.GEMINI_API_KEY=key;else delete process.env.GEMINI_API_KEY;
  globalThis.fetch=fetcher;
  try {await run();} finally {globalThis.fetch=oldFetch;for(const [name,value] of Object.entries(previous)){if(value===undefined)delete process.env[name];else process.env[name]=value;}}
}
const call=()=>structuredResponse([{text:"test"}],"instructions","test_summary",{type:"object"});
test("Gemini stays disabled without a key and never makes a request", async()=>{
  await mockProvider(()=>assert.fail("Unexpected provider request"),async()=>{assert.equal(configured(),false);await assert.rejects(call,/not configured/);},null);
});
test("Gemini receives server-only header credentials and a structured output schema",async()=>{
  await mockProvider(async(url,options)=>{
    assert.equal(url,"https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent");
    assert.equal(options.headers["x-goog-api-key"],"test-key-not-real");
    assert.ok(!url.includes("test-key"));
    const body=JSON.parse(options.body);
    assert.equal(body.generationConfig.responseMimeType,"application/json");
    assert.equal(body.generationConfig.responseJsonSchema.title,"test_summary");
    assert.equal(body.systemInstruction.parts[0].text,"instructions");
    assert.equal(body.contents[0].parts[0].text,"test");
    return Response.json({candidates:[{finishReason:"STOP",content:{parts:[{thought:true,text:"internal text"},{text:'{"headline":"Checked"}'}]}}]});
  },async()=>assert.deepEqual(await call(),{headline:"Checked"}));
});
test("Google key alias and explicit model override are supported",async()=>{
  await mockProvider(async(url,options)=>{assert.match(url,/gemini-test-model:generateContent$/);assert.equal(options.headers["x-goog-api-key"],"alias-key");return Response.json({candidates:[{finishReason:"STOP",content:{parts:[{text:"{}"}]}}]});},async()=>{
    delete process.env.GEMINI_API_KEY;process.env.GOOGLE_API_KEY="alias-key";process.env.GEMINI_MODEL="gemini-test-model";
    assert.equal(configured(),true);await call();
  });
});
for(const [label,response,expected,status] of [
  ["quota limit",{status:429,body:{error:{message:"sensitive provider detail"}}},/quota or rate limit/,429],
  ["invalid key",{status:400,body:{error:{details:[{reason:"API_KEY_INVALID"}],message:"sensitive provider detail"}}},/rejected the API key/,503],
  ["blocked input",{status:200,body:{promptFeedback:{blockReason:"SAFETY"}}},/could not process/,422],
  ["truncated response",{status:200,body:{candidates:[{finishReason:"MAX_TOKENS",content:{parts:[{text:'{"partial"'}]}}]}},/incomplete/,502],
  ["invalid JSON",{status:200,body:{candidates:[{finishReason:"STOP",content:{parts:[{text:"not JSON"}]}}]}},/invalid structured/,502],
]) test(`Gemini ${label} produces a safe actionable error`,async()=>{
  await mockProvider(async()=>Response.json(response.body,{status:response.status}),async()=>{
    try{await call();assert.fail("Expected an error");}catch(error){assert.match(error.message,expected);const result=errorResponse(error);assert.equal(result.status,status);assert.doesNotMatch(JSON.stringify(await result.json()),/sensitive provider/);}
  });
});
test("images and PDFs become Gemini inline data",()=>{
  for(const [extension,mimeType] of [["png","image/png"],["pdf","application/pdf"]])assert.deepEqual(filePart(Buffer.from("test bytes"),extension),{inlineData:{mimeType,data:Buffer.from("test bytes").toString("base64")}});
});
test("CSV is passed as document text; empty and excessive text are rejected",()=>{
  assert.match(filePart(Buffer.from("Date,Amount\n2026-11-02,100"),"csv").text,/2026-11-02,100/);
  assert.throws(()=>filePart(Buffer.alloc(0),"csv"),/no readable/);
  assert.throws(()=>filePart(Buffer.from("x".repeat(200001)),"csv"),/too much text/);
});
test("XLS and XLSX are converted to readable rows instead of unsupported binary inputs",()=>{
  for(const bookType of ["xls","xlsx"]){const book=utils.book_new();utils.book_append_sheet(book,utils.aoa_to_sheet([["Date","Description","Amount"],["2026-11-02","Groceries",123.45]]),"Expenses");const bytes=write(book,{type:"buffer",bookType});const part=filePart(bytes,bookType);assert.match(part.text,/Groceries,123.45/);assert.match(part.text,/Sheet: Expenses/);}
});
test("Excel date cells retain an explicit calendar date for extraction",()=>{
  const book=utils.book_new();
  utils.book_append_sheet(book,utils.aoa_to_sheet([["Date","Amount"],[new Date(2026,10,3),100]]),"Expenses");
  const part=filePart(write(book,{type:"buffer",bookType:"xlsx"}),"xlsx");
  assert.match(part.text,/2026-11-03/);
});
