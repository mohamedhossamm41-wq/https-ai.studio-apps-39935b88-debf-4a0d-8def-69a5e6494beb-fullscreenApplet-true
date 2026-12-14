import test from 'node:test';
import assert from 'node:assert/strict';
import { parseInlineMarkdown, parseMarkdown } from './markdown';

test('parseMarkdown parses headings, lists, and paragraphs', () => {
  const md = [
    '## خطة العمل',
    '',
    'هذه فقرة تمهيدية تحتوي على **نص عريض** و`كود`.',
    '',
    '- العنصر الأول',
    '- العنصر الثاني',
    '',
    '1. الخطوة الأولى',
    '2. الخطوة الثانية',
  ].join('\n');

  const blocks = parseMarkdown(md);
  assert.equal(blocks.length, 4);
  assert.equal(blocks[0].type, 'heading');
  assert.equal(blocks[1].type, 'paragraph');
  assert.deepEqual(
    blocks[2],
    {
      type: 'list',
      ordered: false,
      items: [[{ type: 'text', value: 'العنصر الأول' }], [{ type: 'text', value: 'العنصر الثاني' }]],
    },
  );
  assert.equal(blocks[3].type, 'list');
  if (blocks[3].type === 'list') {
    assert.equal(blocks[3].ordered, true);
    assert.equal(blocks[3].items.length, 2);
  }
});

test('parseMarkdown parses closed and unclosed streaming fenced code blocks', () => {
  const closedMd = '```typescript\nconst greet = (name: string) => `Hi ${name}`;\n```';
  const closedBlocks = parseMarkdown(closedMd);
  assert.equal(closedBlocks.length, 1);
  assert.deepEqual(closedBlocks[0], {
    type: 'code',
    language: 'typescript',
    code: 'const greet = (name: string) => `Hi ${name}`;',
    closed: true,
  });

  const streamingMd = '```python\ndef hello():\n    print("Moody AI")';
  const streamingBlocks = parseMarkdown(streamingMd);
  assert.equal(streamingBlocks.length, 1);
  assert.deepEqual(streamingBlocks[0], {
    type: 'code',
    language: 'python',
    code: 'def hello():\n    print("Moody AI")',
    closed: false,
  });
});

test('parseMarkdown parses tables and rejects unsafe javascript links', () => {
  const md = [
    '| الميزة | الوصف |',
    '| --- | --- |',
    '| السرعة | استجابة فورية |',
  ].join('\n');
  const blocks = parseMarkdown(md);
  assert.equal(blocks.length, 1);
  assert.equal(blocks[0].type, 'table');

  const safeNodes = parseInlineMarkdown('[Docs](https://example.com)');
  assert.deepEqual(safeNodes, [{ type: 'link', label: 'Docs', href: 'https://example.com' }]);

  const unsafeNodes = parseInlineMarkdown('[Bad](javascript:alert(1))');
  assert.deepEqual(unsafeNodes, [{ type: 'text', value: '[Bad](javascript:alert(1))' }]);
});
