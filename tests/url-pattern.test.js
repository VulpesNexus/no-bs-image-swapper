const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'No-BS-Image-Swapper.user.js'), 'utf8');
const start = source.indexOf('  // * is the only wildcard.');
const end = source.indexOf('  // querySelector() does not accept pseudo-elements', start);
assert.ok(start >= 0 && end > start, 'URL pattern functions must exist');
const context = { URL, document: { baseURI: 'https://page.example/articles/' } };
vm.createContext(context);
vm.runInContext(source.slice(start, end), context);

test('wildcard in a URL hostname survives normalization', () => {
  const pattern = context.normalizedPattern('https://*.cdn.example/logo.png');
  assert.equal(pattern, 'https://*.cdn.example/logo.png');
  const regex = context.globRegex(pattern);
  assert.equal(regex.test(context.normalizedURL('https://eu.cdn.example/logo.png')), true);
  assert.equal(regex.test(context.normalizedURL('https://eu.other.example/logo.png')), false);
});

test('wildcards in paths and relative patterns still resolve', () => {
  assert.equal(context.normalizedPattern('https://cdn.example/*.png'), 'https://cdn.example/*.png');
  assert.equal(context.normalizedPattern('images/*.png'), 'https://page.example/articles/images/*.png');
});

test('a leading wildcard matches any website and folder', () => {
  const matches = (pattern, url) =>
    context.globRegex(context.normalizedPattern(pattern)).test(context.normalizedURL(url));
  assert.equal(context.normalizedPattern('*logo.png'), '*logo.png');
  assert.equal(matches('*logo.png', 'https://cdn.example/a/logo.png'), true);
  assert.equal(matches('*logo.png', 'logo.png'), true);
  assert.equal(matches('*logo.png', 'https://cdn.example/a/logo.gif'), false);
  assert.equal(matches('*://cdn.example/x.png', 'http://cdn.example/x.png'), true);
  assert.equal(matches('*my logo.png?v=*', 'https://cdn.example/my logo.png?v=2'), true);
  assert.equal(matches('*', 'https://cdn.example/a/logo.png'), true);
});
