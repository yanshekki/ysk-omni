/**
 * Vendor DOMPurify 3.5.0: file identity + Admin chat sanitizer wiring.
 * Parser-level 3.5.0 behavior (SAFE_FOR_TEMPLATES reparse, IN_PLACE, custom
 * elements) needs a spec HTML parser. happy-dom 15 is not that parser and is
 * HOLD. Admin only sanitizes string HTML from marked with USE_PROFILES html.
 *
 * Do not statically import admin/src/pages/chat/deps — that barrel loads
 * store.ts, which reads sessionStorage at module init. Same pattern as L2.
 */
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { installBrowserShim } from '../../helpers/browser-shim';

installBrowserShim();

const VENDOR_PURIFY = path.resolve(
  process.cwd(),
  'public/admin/vendor/purify.min.js',
);
const INDEX_HTML = path.resolve(process.cwd(), 'public/admin/index.html');
const DEPS_SRC = path.resolve(process.cwd(), 'admin/src/pages/chat/deps.ts');

/** Official npm dist/purify.min.js === GitHub release asset 3.5.0. */
const OFFICIAL_SHA256 =
  'f69a46022ab1f53e969c8ebbca98172c8995785a9b3be72ea4a12d25b1a1bf67';

type Win = {
  marked?: {
    parse?: (s: string, o?: object) => string;
    setOptions?: (o: object) => void;
    __gogConfigured?: boolean;
  };
  DOMPurify?: {
    sanitize: (h: string, o?: object) => string;
  };
};

function win(): Win {
  return window as unknown as Win;
}

describe('vendored DOMPurify 3.5.0', () => {
  it('matches the official minified 3.5.0 build', () => {
    const buf = fs.readFileSync(VENDOR_PURIFY);
    const header = buf.subarray(0, 240).toString('utf8');
    expect(header).toContain('DOMPurify 3.5.0');
    expect(header).toContain('github.com/cure53/DOMPurify/blob/3.5.0/LICENSE');
    expect(buf.toString('utf8')).toContain('t.version=`3.5.0`');
    expect(createHash('sha256').update(buf).digest('hex')).toBe(OFFICIAL_SHA256);
    expect(fs.readFileSync(INDEX_HTML, 'utf8')).toContain('dompurify@3.5.0');
  });

  it('Admin usage is string-input USE_PROFILES html (no IN_PLACE / hooks / custom elements)', () => {
    const src = fs.readFileSync(DEPS_SRC, 'utf8');
    expect(src).toMatch(/USE_PROFILES:\s*\{\s*html:\s*true\s*\}/);
    expect(src).toMatch(/ADD_ATTR:\s*\[\s*'target',\s*'rel'\s*\]/);
    expect(src).toMatch(/purify\.sanitize\(html,/);
    expect(src).not.toMatch(/SAFE_FOR_TEMPLATES/);
    expect(src).not.toMatch(/IN_PLACE/);
    expect(src).not.toMatch(/CUSTOM_ELEMENT_HANDLING/);
    expect(src).not.toMatch(/uponSanitize/);
    expect(src).not.toMatch(/addHook/);
  });
});

describe('formatChatMarkdown sanitizer wiring', () => {
  let formatChatMarkdown: (src: string) => string;

  beforeAll(async () => {
    ({ formatChatMarkdown } = await import(
      '../../../../admin/src/pages/chat/deps'
    ));
  });

  afterEach(() => {
    const w = win();
    delete w.marked;
    delete w.DOMPurify;
  });

  it('passes marked HTML to sanitize with Admin config and keeps string input', () => {
    const calls: Array<{ html: string; cfg: unknown }> = [];
    const w = win();
    w.marked = {
      parse: (s: string) => `<p>${s}</p><script>x</script>`,
    };
    w.DOMPurify = {
      sanitize: (html: string, cfg?: object) => {
        calls.push({ html, cfg });
        return String(html).replace(/<script[\s\S]*?<\/script>/gi, '');
      },
    };
    const out = formatChatMarkdown('hello **bold**');
    expect(calls).toHaveLength(1);
    expect(typeof calls[0].html).toBe('string');
    expect(calls[0].cfg).toEqual({
      USE_PROFILES: { html: true },
      ADD_ATTR: ['target', 'rel'],
    });
    expect(calls[0].cfg).not.toMatchObject({
      SAFE_FOR_TEMPLATES: true,
      IN_PLACE: true,
    });
    expect(out).toContain('<p>hello **bold**</p>');
    expect(out).not.toMatch(/<script/i);
  });

  it('adds target/rel on links after sanitize', () => {
    const w = win();
    w.marked = {
      parse: () => '<p><a href="https://ysk.hk">a</a></p>',
    };
    w.DOMPurify = {
      sanitize: (html: string) => html,
    };
    const out = formatChatMarkdown('[a](https://ysk.hk)');
    expect(out).toContain('target="_blank"');
    expect(out).toContain('rel="noopener noreferrer"');
    expect(out).toContain('https://ysk.hk');
  });

  it('falls back to escaped text when DOMPurify is missing', () => {
    const w = win();
    w.marked = { parse: () => '<p>x</p>' };
    const out = formatChatMarkdown('<b>raw</b>');
    expect(out).toBe('&lt;b&gt;raw&lt;/b&gt;');
  });
});
