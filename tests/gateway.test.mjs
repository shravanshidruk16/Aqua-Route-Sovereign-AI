import test from 'node:test';
import assert from 'node:assert/strict';
import { cloudPolicyAllows, highestSensitivity, validateChat, RequestLimiter } from '../src/lib/gatewayPolicy.ts';
import { samples } from '../src/lib/sampleWorkflows.ts';

const publicPolicy = { sensitivity: 'PUBLIC', localOnly: false, blockedProviders: [] };
test('cloud policy fails closed for missing, restricted and blocked settings', () => {
  assert.equal(cloudPolicyAllows(publicPolicy), true);
  for (const policy of [undefined, {}, { ...publicPolicy, localOnly: true },
    { ...publicPolicy, sensitivity: 'CONFIDENTIAL' }, { ...publicPolicy, sensitivity: 'HIGHLY_SENSITIVE' },
    { ...publicPolicy, blockedProviders: ['GROQ'] }, { ...publicPolicy, blockedProviders: undefined }]) {
    assert.equal(cloudPolicyAllows(policy), false);
  }
});
test('conversation sensitivity cannot be lowered', () => {
  assert.equal(highestSensitivity('CONFIDENTIAL', 'PUBLIC'), 'CONFIDENTIAL');
  assert.equal(highestSensitivity('PUBLIC', 'HIGHLY_SENSITIVE'), 'HIGHLY_SENSITIVE');
  assert.equal(highestSensitivity('invalid', 'PUBLIC'), 'HIGHLY_SENSITIVE');
});
test('model, role and payload validation', () => {
  const request = { model: 'approved', stream: false, messages: [{ role: 'user', content: 'Hello' }] };
  assert.equal(validateChat(request, ['approved']), null);
  for (const bad of [{ ...request, model: 'other' }, { ...request, stream: null },
    { ...request, messages: [{ role: 'tool', content: 'x' }] },
    { ...request, messages: [{ role: 'user', content: 'x'.repeat(24001) }] }]) {
    assert.notEqual(validateChat(bad, ['approved']), null);
  }
});
test('rate and daily limits reset at their boundaries', () => {
  const limiter = new RequestLimiter();
  assert.equal(limiter.take('a', 60001, 2, 3), true);
  assert.equal(limiter.take('b', 60002, 2, 3), true);
  assert.equal(limiter.take('c', 60003, 2, 3), false);
  assert.equal(limiter.take('a', 120001, 2, 3), true);
  assert.equal(limiter.take('a', 120002, 2, 3), false);
  assert.equal(limiter.take('a', 86400001, 2, 3), true);
});
test('each sample produces deterministic illustrative output', () => {
  assert.equal(Object.keys(samples).length, 17);
  for (const sample of Object.values(samples)) {
    assert.ok(sample.title && sample.input);
    assert.ok(sample.run().length > 0);
    assert.deepEqual(sample.run(), sample.run());
  }
  assert.ok(samples.usage.run().includes('Budget used: 72.0%'));
  assert.ok(samples.navigator.run().includes('Cloud allowed by sample policy: No'));
});
