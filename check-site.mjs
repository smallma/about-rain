import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const read = (name) => readFileSync(name, 'utf8');
const html = read('dist/index.html');
const entries = JSON.parse(read('src/portfolio/projects.json'));
const cases = JSON.parse(read('src/portfolio/cases.json'));
const domain = read('public/CNAME').trim();
assert.equal(read('dist/CNAME').trim(), domain);
assert.ok(html.includes('https://' + domain + '/'));
assert.ok(!html.includes('noindex'));
assert.equal(cases.length, (html.match(/class="case"/g) || []).length);
assert.equal(new Set(entries.map((e) => e.key)).size, entries.length);
assert.equal(new Set(entries.map((e) => e.num)).size, entries.length);
const featured = entries.filter((e) => e.featured);
assert.deepEqual(
  featured.map((e) => e.key),
  Array.from(html.matchAll(/<article\b[^>]*\sid="featured-(\w+)"/g), (m) => m[1]),
);
const urls = new Set();
let last = true;
for (const e of entries) {
  assert.ok(e.title && e.cat && e.tech && e.content);
  assert.ok(e.detail.problem && e.detail.approach && e.detail.proof && e.detail.stack.length);
  if (e.detail.photo) assert.ok(existsSync('dist/portfolio/' + e.key + '.webp'), e.key);
  else assert.equal(e.detail.steps.length, 3, e.key);
  assert.ok(last || !e.links.length, 'Keep linked work before unlinked work');
  last = Boolean(e.links.length);
  assert.equal(
    e.github,
    e.links.some((l) => new URL(l.url).hostname === 'github.com'),
  );
  for (const link of e.links) {
    assert.equal(new URL(link.url).protocol, 'https:');
    assert(!urls.has(link.url), e.key);
    urls.add(link.url);
    if (e.featured) assert(html.includes(link.url), e.key);
  }
}
const ids = Array.from(html.matchAll(/\sid="([^"]+)"/g), (m) => m[1]);
assert.equal(new Set(ids).size, ids.length);
for (const [, src] of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
  if (src.startsWith('#')) assert.ok(ids.includes(src.slice(1)), src);
  else if (!/^(https:|mailto:)/.test(src)) assert.ok(existsSync(resolve('dist', src)), src);
}
assert(existsSync('dist/portfolio/rain-lin.jpg'));
assert(
  !/\/Users\/|file:\/\/|\.csv\b|@asus\.com|localhost|127\.0\.0\.1/.test(
    html + JSON.stringify(entries) + JSON.stringify(cases),
  ),
);
console.log(
  entries.length +
    ' projects, ' +
    new Set(entries.map((e) => e.cat)).size +
    ' categories, ' +
    urls.size +
    ' project links',
);
