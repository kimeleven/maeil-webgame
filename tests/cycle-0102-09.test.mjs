import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { SEO_FROMS } from '../lib/events.js';

const read = (p) => readFileSync(new URL('../public/' + p, import.meta.url), 'utf8');
const LANGS = ['ko', 'en', 'ja', 'zh-hans', 'es', 'pt-br'];
const PAGES = ['play/quick-break/', 'play/30-second-game/', 'play/30-second-games/', 'play/commute/', 'play/winter-break/', ''];

test('0102-09: 랜딩·언어 홈 gate-rush 링크 bare 0, from 은 allowlist', () => {
  let checked = 0;
  for (const l of LANGS) for (const pg of PAGES) {
    const f = `${l}/${pg}index.html`;
    if (!existsSync(new URL('../public/' + f, import.meta.url))) continue;
    const h = read(f); checked++;
    assert.ok(!h.includes(`href="/${l}/play/gate-rush/"`), `${f} bare link`);
    for (const m of h.matchAll(new RegExp(`href="/${l}/play/gate-rush/\\?from=([a-z0-9-]+)"`, 'g'))) {
      if (m[1].startsWith('seo-')) assert.ok(SEO_FROMS.includes(m[1]), `${f} from ${m[1]}`);
    }
  }
  assert.ok(checked >= 26, 'checked ' + checked);
});
