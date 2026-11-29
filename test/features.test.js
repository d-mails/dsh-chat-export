import test from 'node:test';
import assert from 'node:assert/strict';

import { renderHtmlDocument, renderHtmlFragment } from '../src/render.js';
import { extractConversation } from '../src/extract.js';
import { collectAttachmentImages } from '../src/production.js';

function surface(type, data, extra = {}) {
  return { type, seq: extra.seq ?? 1, time: 0, data, surfaceOp: 'append', ...extra };
}

function turnEvents(assistantSteps) {
  const events = [
    { type: 'turn/start', seq: 1, time: 0, data: { turn: 1 } },
    surface('user/message', { role: 'user', source: { kind: 'user' }, content: [{ type: 'text', text: 'q' }] }, { seq: 2 }),
  ];
  let seq = 3;
  for (const text of assistantSteps) {
    events.push(surface('assistant/message', {
      turn: 1,
      step: seq,
      message: { role: 'assistant', source: { kind: 'model' }, content: [{ type: 'text', text }] },
    }, { seq: seq++ }));
  }
  events.push({ type: 'turn/end', seq: seq, time: 0, data: { turn: 1, reason: { kind: 'completed' } } });
  return events;
}

const uiSpec = {
  title: 'Report',
  items: [
    { type: 'table', columns: ['Name', 'Score'], rows: [['Ada', 9]] },
    { type: 'chart', data: [{ label: 'A', value: 1 }, { label: 'B', value: 3 }] },
    { type: 'scene3d', title: 'Model' },
  ],
};

test('HTML output renders dsh-ui fences as real document markup', () => {
  const source = 'Intro\n\n```dsh-ui\n' + JSON.stringify(uiSpec) + '\n```';
  const html = renderHtmlDocument([{ turn: 1, humans: ['q'], assistant: source, reasoning: null, tools: [] }], 'T');
  assert.ok(html.includes('<table class="dsh-table">'));
  assert.ok(html.includes('<div class="dsh-ui-chart">'));
  assert.ok(html.includes('dsh-ui-chart-bar'));
  assert.ok(html.includes('<details class="dsh-ui-raw">'));
  assert.ok(!html.includes('&quot;columns&quot;'));
  assert.ok(!html.includes('```dsh-ui'));
});

test('dsh-ui images use the attachment map when present', () => {
  const spec = { items: [{ type: 'image', src: 'a1', alt: 'shot' }] };
  const source = '```dsh-ui\n' + JSON.stringify(spec) + '\n```';
  const entries = [{ turn: 1, humans: [], assistant: source, reasoning: null, tools: [] }];
  const withImage = renderHtmlFragment(entries, 'T', { attachments: new Map([['a1', 'data:image/png;base64,AAAA']]) });
  assert.ok(withImage.bodyHtml.includes('src="data:image/png;base64,AAAA"'));
  const without = renderHtmlFragment(entries, 'T');
  assert.ok(without.bodyHtml.includes('dsh-img-note'));
});

test('message attachment markers become inline images or notes', () => {
  const entries = [{ turn: 1, humans: [], assistant: '![photo](attachment:abc)', reasoning: null, tools: [] }];
  const withImage = renderHtmlFragment(entries, 'T', { attachments: { abc: 'data:image/jpeg;base64,BBBB' } });
  assert.ok(withImage.bodyHtml.includes('data:image/jpeg;base64,BBBB'));
  const without = renderHtmlFragment(entries, 'T');
  assert.ok(without.bodyHtml.includes('[Image: photo]'));
});

test('includeIntermediate keeps every assistant step of a turn', () => {
  const events = turnEvents(['step one', 'step two', 'final']);
  const plain = extractConversation(events);
  assert.equal(plain.entries[0].assistant, 'final');
  assert.equal(plain.entries[0].assistantSteps, undefined);
  const full = extractConversation(events, { includeIntermediate: true });
  assert.deepEqual(full.entries[0].assistantSteps, ['step one', 'step two', 'final']);
  const markdown = renderHtmlDocument(full.entries, 'T');
  assert.ok(markdown.includes('step one'));
  assert.ok(markdown.includes('step two'));
  assert.ok(markdown.includes('final'));
});

test('collectAttachmentImages reads embeddable images and skips large ones', async () => {
  const refs = [
    { attachmentId: 'a', mediaType: 'image/png', bytes: 4 },
    { attachmentId: 'b', mediaType: 'image/png', bytes: 6 * 1024 * 1024 },
    { attachmentId: 'c', mediaType: 'application/pdf', bytes: 10 },
  ];
  const store = {
    async readImage(ref) {
      return { data: new Uint8Array([1, 2, 3, 4]) };
    },
  };
  const images = await collectAttachmentImages(store, refs);
  assert.equal(images.size, 1);
  assert.equal(images.get('a'), 'data:image/png;base64,AQIDBA==');
});

test('collectAttachmentImages tolerates unreadable attachments', async () => {
  const store = {
    async readImage() {
      throw new Error('missing');
    },
  };
  const images = await collectAttachmentImages(store, [{ attachmentId: 'a', mediaType: 'image/png', bytes: 4 }]);
  assert.equal(images.size, 0);
});
