/* eslint-disable @typescript-eslint/no-require-imports -- CommonJS test harness loads transpiled modules. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
function load(file, fetch) {
  const loadedModule = { exports: {} };
  vm.runInNewContext(ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText, { module: loadedModule, exports: loadedModule.exports, fetch, TextDecoder, Date, AbortController, setTimeout, clearTimeout, console });
  return loadedModule.exports;
}
function fragmented(text) {
  const bytes = new TextEncoder().encode(text);
  return async () => new Response(new ReadableStream({ start(controller) { for (const byte of bytes) controller.enqueue(Uint8Array.of(byte)); controller.close(); } }));
}
(async () => {
  let answer = '';
  const groq = load('src/lib/groqClient.ts', fragmented('data: {"text":"Hello 🌊"}\n\ndata: {"text":" world"}\n\ndata: [DONE]\n\n'));
  await groq.streamGroqChat('test', [], text => { answer += text; });
  assert.equal(answer, 'Hello 🌊 world');
  answer = '';
  const ollama = load('src/lib/ollamaClient.ts', fragmented('{"message":{"content":"Hello 🌊"}}\n{"message":{"content":" world"}}\n'));
  await ollama.streamOllamaChat('test', [], text => { answer += text; });
  assert.equal(answer, 'Hello 🌊 world');
  console.log('PASS: Groq and Ollama preserve JSON and UTF-8 across one-byte network fragments.');
})().catch(error => { console.error(error); process.exitCode = 1; });
