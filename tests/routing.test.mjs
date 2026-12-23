import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

const cache = new Map();
function load(file) {
  file = path.resolve(file);
  if (cache.has(file)) return cache.get(file).exports;
  const loaded = { exports: {} };
  cache.set(file, loaded);
  const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  const native = createRequire(file);
  function resolve(spec) {
    if (spec.startsWith('@/')) return load(path.join('src', spec.slice(2)) + '.ts');
    if (spec.startsWith('.')) return load(path.resolve(path.dirname(file), spec) + '.ts');
    return native(spec);
  }
  runInNewContext('(function(require,module,exports){' + code + '\n})', { console, Date, Math, Number, Boolean, String })(resolve, loaded, loaded.exports);
  return loaded.exports;
}
const { executeRoutingAnalysis } = load('src/lib/routingEngine.ts');
const { DEFAULT_FALLBACK_HARDWARE } = load('src/lib/hardwareDetector.ts');
test('restricted and blocked routes never select Groq', () => {
  for (const [sensitivity, preferences] of [
    ['CONFIDENTIAL', { allowCloudProviders: true, priorityWeight: 'balanced' }],
    ['PUBLIC', { allowCloudProviders: true, blockedProviders: ['groq'], priorityWeight: 'latency' }],
  ]) {
    const result = executeRoutingAnalysis('Write a Python function', sensitivity, DEFAULT_FALLBACK_HARDWARE, preferences);
    assert.ok(!result.hasEligibleRoute || !result.recommendedModel.groqModelId);
    assert.ok(result.alternatives.every(m => !m.groqModelId));
  }
});
test('invalid budget yields no eligible recommendation', () => {
  const result = executeRoutingAnalysis('Hello', 'PUBLIC', DEFAULT_FALLBACK_HARDWARE,
    { allowCloudProviders: true, priorityWeight: 'balanced', maxBudgetUSD: -1 });
  assert.equal(result.hasEligibleRoute, false);
});

test('blocking all local and cloud providers yields no eligible route', () => {
  const result = executeRoutingAnalysis('Hello', 'CONFIDENTIAL', DEFAULT_FALLBACK_HARDWARE,
    { allowCloudProviders: false, priorityWeight: 'balanced', blockedProviders: ['ollama'] });
  assert.equal(result.hasEligibleRoute, false);
});
