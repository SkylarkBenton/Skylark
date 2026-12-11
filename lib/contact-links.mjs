/**
 * Click-to-call, text, and email links for the booking desk.
 * Keep the copies in index.html in sync with these functions.
 * escapeHtml here is escPicker there.
 */

const CONTACT_PLACEHOLDERS = new Set([
  '-',
  '—',
  '–',
  'n/a',
  'na',
  'n.a.',
  'n.a',
  'none',
  'null',
  'undefined',
  'tbd',
  'unknown',
  '.',
]);

export function escapeHtml(value) {
  return String(value == null ? '' : value).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  }[c]));
}

export function isContactPlaceholder(value) {
  const s = String(value ?? '').trim().toLowerCase();
  return s === '' || CONTACT_PLACEHOLDERS.has(s);
}

/**
 * Digits only, optional leading +. Spaces, parentheses, dashes, and dots
 * are removed. Returns null for empty values, placeholders, and anything
 * that is not a phone number (letters, too short, too long).
 */
export function phoneDialString(value) {
  if (value == null) return null;
  const raw = String(value).trim();
  if (!raw || isContactPlaceholder(raw)) return null;
  if (/[a-z]/i.test(raw)) return null;
  const normalized = raw.replace(/[\s().\u2010\u2011\u2012\u2013\u2014-]/g, '');
  if (!/^\+?\d{7,15}$/.test(normalized)) return null;
  return normalized;
}

export function phoneHref(value) {
  const dial = phoneDialString(value);
  return dial ? `tel:${dial}` : null;
}

export function smsHref(value) {
  const dial = phoneDialString(value);
  return dial ? `sms:${dial}` : null;
}

/** Non-empty, no whitespace, one @ with text on both sides. */
export function emailHref(value) {
  if (value == null) return null;
  const email = String(value).trim();
  if (!email || isContactPlaceholder(email) || email.length > 254) return null;
  if (/\s/.test(email)) return null;
  const at = email.indexOf('@');
  if (at <= 0 || email.lastIndexOf('@') !== at || at === email.length - 1) return null;
  return `mailto:${email}`;
}

export function phoneContactHtml(value) {
  const dial = phoneDialString(value);
  if (!dial) return escapeHtml(value);
  const display = String(value).trim();
  return `<span class="contact-actions"><a class="contact-link" href="${escapeHtml(`tel:${dial}`)}" onclick="event.stopPropagation()">${escapeHtml(display)}</a><a class="contact-text" href="${escapeHtml(`sms:${dial}`)}" onclick="event.stopPropagation()">Text</a></span>`;
}

export function emailContactHtml(value) {
  const href = emailHref(value);
  if (!href) return escapeHtml(value);
  const display = String(value).trim();
  return `<a class="contact-link" href="${escapeHtml(href)}" onclick="event.stopPropagation()">${escapeHtml(display)}</a>`;
}

/** Call + Text actions for a form field whose value is already visible. */
export function phoneActionHtml(value) {
  const dial = phoneDialString(value);
  if (!dial) return '';
  return `<a class="contact-text" href="${escapeHtml(`tel:${dial}`)}" onclick="event.stopPropagation()">Call</a><a class="contact-text" href="${escapeHtml(`sms:${dial}`)}" onclick="event.stopPropagation()">Text</a>`;
}

export function emailActionHtml(value) {
  const href = emailHref(value);
  if (!href) return '';
  return `<a class="contact-text" href="${escapeHtml(href)}" onclick="event.stopPropagation()">Email</a>`;
}
