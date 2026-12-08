import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const html = readFileSync(resolve(import.meta.dirname, '../index.html'), 'utf8');

test('desk refuses to send an agreement when the stored email is not an address', () => {
  assert.match(html, /function isRealEmail\(value\)/);
  assert.match(html, /The email on this booking/);
  assert.match(html, /Nothing was sent/);
  const guardAt = html.indexOf('if(!isRealEmail(storedEmail))');
  const sendAt = html.indexOf("functions.invoke('create-agreement-link'");
  assert.ok(guardAt > 0 && sendAt > guardAt);
});
