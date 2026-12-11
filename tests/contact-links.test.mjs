import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createContext, runInContext } from 'node:vm';
import {
  emailActionHtml,
  emailContactHtml,
  emailHref,
  phoneActionHtml,
  phoneContactHtml,
  phoneDialString,
  phoneHref,
  smsHref,
} from '../lib/contact-links.mjs';

const desk = readFileSync(resolve(import.meta.dirname, '..', 'index.html'), 'utf8');

test('phone href strips spaces, parens, and dashes and keeps a leading +', () => {
  assert.equal(phoneDialString('+1 (318) 555-0100'), '+13185550100');
  assert.equal(phoneHref('+1 (318) 555-0100'), 'tel:+13185550100');
  assert.equal(smsHref('+1 (318) 555-0100'), 'sms:+13185550100');
  assert.equal(phoneHref('318.555.0100'), 'tel:3185550100');
  assert.equal(phoneHref('318–555–0100'), 'tel:3185550100');
  assert.equal(phoneHref('  555-0100  '), 'tel:5550100');
  assert.match(phoneHref('(318) 555-0100'), /^tel:\d+$/);
  assert.equal(phoneHref('(318) 555-0100'), smsHref('(318) 555-0100').replace(/^sms:/, 'tel:'));
});

test('phone display stays readable and Text sits beside a tel link', () => {
  const html = phoneContactHtml('+1 (318) 555-0100');
  assert.match(html, /href="tel:\+13185550100"/);
  assert.match(html, /href="sms:\+13185550100"/);
  assert.match(html, />\+1 \(318\) 555-0100</);
  assert.match(html, />Text</);
  assert.match(html, /event\.stopPropagation\(\)/);
  assert.doesNotMatch(html, /tel:\+1 /);
  assert.match(phoneActionHtml('+1 (318) 555-0100'), /href="tel:\+13185550100"/);
  assert.match(phoneActionHtml('+1 (318) 555-0100'), />Call</);
  assert.match(phoneActionHtml('+1 (318) 555-0100'), />Text</);
});

test('empty, placeholder, and non-phone values are plain text', () => {
  const plain = [null, '', '   ', '-', '—', '–', 'N/A', 'n/a', 'NA', 'none', 'call the front desk', 'Room 4', '555-010', '12345', '<img>'];
  for (const value of plain) {
    assert.equal(phoneHref(value), null, `phoneHref ${JSON.stringify(value)}`);
    assert.equal(smsHref(value), null, `smsHref ${JSON.stringify(value)}`);
    const html = phoneContactHtml(value);
    assert.doesNotMatch(html, /href=|tel:|sms:/, `phone html ${JSON.stringify(value)}: ${html}`);
    assert.equal(phoneActionHtml(value), '');
  }
  assert.equal(phoneContactHtml('N/A'), 'N/A');
  assert.equal(phoneContactHtml('-'), '-');
  assert.equal(phoneContactHtml(null), '');
  assert.equal(phoneContactHtml('<img src=x>'), '&lt;img src=x&gt;');
});

test('email is a mailto link only when it looks like an email', () => {
  assert.equal(emailHref(' ada@example.com '), 'mailto:ada@example.com');
  assert.equal(emailHref('Tim@Skylark.com'), 'mailto:Tim@Skylark.com');
  const html = emailContactHtml(' ada@example.com ');
  assert.match(html, /href="mailto:ada@example.com"/);
  assert.match(html, />ada@example.com</);
  assert.match(html, /event\.stopPropagation\(\)/);
  assert.match(emailActionHtml('ada@example.com'), /href="mailto:ada@example.com"/);
  assert.match(emailActionHtml('ada@example.com'), />Email</);

  const plain = [null, '', '   ', '-', 'N/A', 'n/a', 'not-an-email', 'a b@c.com', 'a@', '@b.com', 'a@b@c.com', 'a@b c'];
  for (const value of plain) {
    assert.equal(emailHref(value), null, `emailHref ${JSON.stringify(value)}`);
    const rendered = emailContactHtml(value);
    assert.doesNotMatch(rendered, /mailto:|href=/, `email html ${JSON.stringify(value)}: ${rendered}`);
    assert.equal(emailActionHtml(value), '');
  }
  assert.equal(emailContactHtml('-'), '-');
  assert.equal(emailContactHtml(null), '');
});

test('email href is escaped when the address contains markup characters', () => {
  const html = emailContactHtml('a"b&c@example.com');
  assert.match(html, /href="mailto:a&quot;b&amp;c@example.com"/);
  assert.match(html, />a&quot;b&amp;c@example.com</);
  assert.doesNotMatch(html, /href="mailto:a"b/);
});

test('desk booking view and edit modal use the same contact links', () => {
  const start = desk.indexOf('const CONTACT_PLACEHOLDERS');
  const end = desk.indexOf('function viewValueHtml(');
  assert.ok(start !== -1 && end > start);
  const context = createContext({});
  runInContext(`
    function escPicker(v){
      return String(v == null ? '' : v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    }
    ${desk.slice(start, end)}
    this.out = { phoneDialString, phoneHref, smsHref, emailHref, phoneContactHtml, emailContactHtml, phoneActionHtml, emailActionHtml };
  `, context);

  const samples = [
    '+1 (318) 555-0100',
    '318.555.0100',
    '318–555–0100',
    '(318) 555-0100',
    '555-0100',
    '555-010',
    '-',
    '—',
    'N/A',
    'n/a',
    'none',
    'call me',
    '',
    null,
    '<b>no</b>',
    'ada@example.com',
    ' ada@example.com ',
    'not-an-email',
    'a b@c.com',
    'a"b&c@example.com',
  ];
  for (const value of samples) {
    assert.equal(context.out.phoneHref(value), phoneHref(value), `desk phoneHref ${JSON.stringify(value)}`);
    assert.equal(context.out.smsHref(value), smsHref(value));
    assert.equal(context.out.emailHref(value), emailHref(value));
    assert.equal(context.out.phoneContactHtml(value), phoneContactHtml(value), `desk phone html ${JSON.stringify(value)}`);
    assert.equal(context.out.emailContactHtml(value), emailContactHtml(value));
    assert.equal(context.out.phoneActionHtml(value), phoneActionHtml(value));
    assert.equal(context.out.emailActionHtml(value), emailActionHtml(value));
    assert.equal(context.out.phoneDialString(value), phoneDialString(value));
  }

  assert.match(desk, /function viewValueHtml\(key, value\)/);
  assert.match(desk, /if\(key === 'Phone'\) return phoneContactHtml\(value\)/);
  assert.match(desk, /if\(key === 'Email'\) return emailContactHtml\(value\)/);
  assert.match(desk, /view-v">\$\{viewValueHtml\(k, v\)\}/);
  assert.match(desk, /id="phoneLinks"/);
  assert.match(desk, /id="emailLinks"/);
  assert.match(desk, /function syncContactLinks\(\)/);
  const modalAt = desk.indexOf('function openBookingModal(');
  const saveAt = desk.indexOf('async function saveBooking(');
  const convertAt = desk.indexOf('function convertInquiry(');
  const dismissAt = desk.indexOf('async function dismissInquiry(');
  assert.ok(modalAt > 0 && saveAt > modalAt && convertAt > saveAt && dismissAt > convertAt);
  assert.match(desk.slice(modalAt, saveAt), /syncContactLinks\(\)/);
  assert.match(desk.slice(convertAt, dismissAt), /syncContactLinks\(\)/);
  assert.match(desk, /oninput="syncContactLinks\(\)"/);
});
