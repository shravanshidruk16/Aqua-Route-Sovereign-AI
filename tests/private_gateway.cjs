/* eslint-disable @typescript-eslint/no-require-imports -- CommonJS test harness loads transpiled modules. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const source = fs.readFileSync('src/app/api/private-runtime/route.ts', 'utf8');
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
const credentials = 'x'.repeat(40);
const checkNames = [...source.match(/const requiredChecks = \[(.*?)\];/)[1].matchAll(/'([^']+)'/g)].map(m => m[1]);
const report = { schema: 1, observedAt: Date.now()/1000, checks:Object.fromEntries(checkNames.map(k=>[k,true])), socketInode:'2',socketDevice:'3',modelSha256:'a'.repeat(64) };
let socketCalled = false;
let workerPayload;
const moduleObject = { exports:{} };
const env = { AQUAROUTE_PRIVATE_SOCKET:'/private/inference.sock', AQUAROUTE_PRIVATE_EVIDENCE:'/private/report', AQUAROUTE_PRIVATE_TOKEN:credentials };
vm.runInNewContext(compiled, { module:moduleObject, exports:moduleObject.exports, process:{env}, Response, TextDecoder, Buffer, Date, setTimeout, clearTimeout, require(name){
 if(name==='node:fs/promises')return {readFile:async()=>JSON.stringify(report),stat:async()=>({isSocket:()=>true,ino:2n,dev:3n})};
 if(name==='node:http')return {request(options, callback){
  socketCalled=true;
  const {EventEmitter}=require('node:events');
  const req=new EventEmitter();
  req.destroy=error=>req.emit('error',error);
  req.end=body=>{
   workerPayload=JSON.parse(body || '{}');
   const res=new EventEmitter();res.statusCode=200;callback(res);
   queueMicrotask(()=>{res.emit('data',Buffer.from(JSON.stringify({choices:[{message:{content:'test response'}}],usage:{prompt_tokens:5,completion_tokens:3}})));res.emit('end');req.emit('close');});
  };
  return req;
 }};
 return require(name);
}});
const post = moduleObject.exports.POST;
const request = (body, token=credentials) => new Request('http://localhost/api/private-runtime',{method:'POST',headers:{authorization:`Bearer ${token}`},body:JSON.stringify(body)});
(async()=>{
 assert.equal((await post(request({action:'status'}, 'wrong'))).status,401);
 assert.equal((await post(request({action:'infer',prompt:'public',tools:[]}))).status,400);
 assert.equal((await post(request({action:'infer',prompt:'gsk_'+ 'a'.repeat(30)}))).status,422);
 assert.equal((await post(request({action:'infer',prompt:'public',maxTokens:1000}))).status,400);
 report.checks.network_none=false;
 assert.equal((await post(request({action:'status'}))).status,503);
 report.checks.network_none=true;report.observedAt-=90000;
 assert.equal((await post(request({action:'infer',prompt:'public'}))).status,503);
 assert.equal(socketCalled,false);
 report.observedAt=Date.now()/1000;
 const success=await post(request({action:'infer',prompt:'public test',maxTokens:32}));
 assert.equal(success.status,200);
 const result=await success.json();
 assert.equal(result.answer,'test response');
 assert.equal(result.outputTokens,3);
 assert.equal(workerPayload.cache_prompt,false);
 assert.equal(workerPayload.max_tokens,32);
 assert.equal(workerPayload.model,'company-model');
 assert.equal('tools' in workerPayload,false);
 console.log('PASS: private gateway rejected unauthorized, tool-bearing, secret-bearing, oversized and unverified requests before calling worker.');
})().catch(e=>{console.error(e);process.exitCode=1;});
