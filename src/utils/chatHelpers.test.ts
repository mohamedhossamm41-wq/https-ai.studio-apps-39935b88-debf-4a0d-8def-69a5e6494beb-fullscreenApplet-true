import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildChatPayload,
  detectTextDirection,
  parseSseChunk,
  QUICK_SUGGESTIONS,
} from './chatHelpers';
import type { ChatMessage } from '../types/chat';

test('QUICK_SUGGESTIONS provides 4 distinct Arabic starter prompts', () => {
  assert.equal(QUICK_SUGGESTIONS.length, 4);
  for (const item of QUICK_SUGGESTIONS) {
    assert.ok(item.title.length > 0);
    assert.ok(item.prompt.length > 10);
  }
});

test('detectTextDirection identifies Arabic vs English dominant text', () => {
  assert.equal(detectTextDirection('مرحبا كيف حالك اليوم؟'), 'rtl');
  assert.equal(detectTextDirection('Explain async/await in TypeScript'), 'ltr');
  assert.equal(detectTextDirection('```ts\nconst x = 1;\n```\nاشرح هذا الكود'), 'rtl');
  assert.equal(detectTextDirection('   '), 'rtl');
});

test('buildChatPayload filters error messages and empty messages', () => {
  const messages: ChatMessage[] = [
    { id: '1', role: 'user', content: 'مرحبا', createdAt: 1 },
    { id: '2', role: 'assistant', content: 'خطأ مؤقت', createdAt: 2, isError: true },
    { id: '3', role: 'assistant', content: '   ', createdAt: 3 },
    { id: '4', role: 'assistant', content: 'أهلاً بك!', createdAt: 4 },
  ];

  assert.deepEqual(buildChatPayload(messages), [
    { role: 'user', content: 'مرحبا' },
    { role: 'assistant', content: 'أهلاً بك!' },
  ]);
});

test('parseSseChunk handles split chunks across frames cleanly', () => {
  const part1 = 'data: {"text":"أهلاً "}\n\ndata: {"te';
  const res1 = parseSseChunk(part1);
  assert.deepEqual(res1.events, [{ text: 'أهلاً ' }]);
  assert.equal(res1.remainder, 'data: {"te');

  const part2 = res1.remainder + 'xt":"بك"}\n\ndata: {"done":true}\n\n';
  const res2 = parseSseChunk(part2);
  assert.deepEqual(res2.events, [{ text: 'بك' }, { done: true }]);
  assert.equal(res2.remainder, '');
});
