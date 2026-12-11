import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const CSS_PATH = path.resolve(process.cwd(), 'public/admin/styles.css');
const css = fs.readFileSync(CSS_PATH, 'utf8');

function extractRule(source: string, selector: string): string {
  const start = source.indexOf(selector);
  if (start < 0) throw new Error(`selector not found: ${selector}`);
  const brace = source.indexOf('{', start);
  let depth = 0;
  for (let i = brace; i < source.length; i += 1) {
    if (source[i] === '{') depth += 1;
    else if (source[i] === '}') {
      depth -= 1;
      if (depth === 0) return source.slice(brace + 1, i);
    }
  }
  throw new Error(`unclosed rule: ${selector}`);
}

function token(block: string, name: string): string {
  const m = block.match(new RegExp(`${name}:\\s*([^;]+);`));
  if (!m) throw new Error(`token ${name} missing`);
  return m[1].trim();
}

function relativeLuminance(hex: string): number {
  const h = hex.replace('#', '');
  const toLin = (c: number) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  const r = toLin(parseInt(h.slice(0, 2), 16));
  const g = toLin(parseInt(h.slice(2, 4), 16));
  const b = toLin(parseInt(h.slice(4, 6), 16));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(a: string, b: string): number {
  const l1 = relativeLuminance(a);
  const l2 = relativeLuminance(b);
  const hi = Math.max(l1, l2);
  const lo = Math.min(l1, l2);
  return (hi + 0.05) / (lo + 0.05);
}

describe('Admin theme contrast tokens', () => {
  const root = extractRule(css, ':root {');
  const darkIdx = css.indexOf("html[data-theme='dark'] {");
  const dark = extractRule(css.slice(darkIdx), "html[data-theme='dark'] {");
  const footer = extractRule(css, '\n.site-footer {');
  const composerFocus = extractRule(css, '.chat-composer textarea:focus {');
  const dlq = extractRule(css, '.queue-dlq-banner {');
  const inputs = extractRule(
    css,
    "input:not([type='checkbox']):not([type='radio']):not([type='file']):not([type='range']),",
  );

  it('does not invert the site footer with --text-main as background', () => {
    expect(footer).toContain('background: var(--footer-bg)');
    expect(footer).not.toMatch(/background:\s*var\(--text-main\)/);
    expect(footer).toContain('color: var(--footer-fg)');
  });

  it('keeps footer bars dark with readable foreground in light and Obsidian Dark', () => {
    const lightBg = token(root, '--footer-bg');
    const lightFg = token(root, '--footer-fg');
    const darkBg = token(dark, '--footer-bg');
    const darkFg = token(dark, '--footer-fg');
    expect(relativeLuminance(lightBg)).toBeLessThan(0.2);
    expect(relativeLuminance(darkBg)).toBeLessThan(0.2);
    expect(contrastRatio(lightBg, lightFg)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(darkBg, darkFg)).toBeGreaterThanOrEqual(4.5);
  });

  it('keeps focused chat composer and other inputs dark in Obsidian Dark', () => {
    expect(composerFocus).toContain('background: var(--input-bg-focus)');
    expect(composerFocus).not.toMatch(/background:\s*#fff\b/i);
    expect(composerFocus).toContain('color: var(--text-main)');
    expect(composerFocus).toContain('caret-color: var(--text-main)');
    expect(inputs).toContain('caret-color: var(--text-main)');
    expect(relativeLuminance(token(dark, '--input-bg-focus'))).toBeLessThan(0.2);
    expect(relativeLuminance(token(dark, '--input-bg'))).toBeLessThan(0.2);
  });

  it('tints the queue DLQ banner from --bg-white instead of a hardcoded pale strip', () => {
    expect(dlq).toContain('var(--bg-white)');
    expect(dlq).toContain('color: var(--text-main)');
    expect(dlq).not.toMatch(/rgba\(\s*255\s*,\s*255\s*,\s*255/);
    expect(css).toContain("html[data-theme='dark'] .queue-dlq-banner");
  });

  it('lets the thinking pane scroll with contained overflow', () => {
    const thought = extractRule(css, '.chat-reasoning pre {');
    expect(thought).toMatch(/overflow-y:\s*auto/);
    expect(thought).toContain('overscroll-behavior: contain');
    const thinkBody = extractRule(css, '.chat-think-body {');
    expect(thinkBody).toMatch(/overflow-y:\s*auto/);
  });

  it('ships the thinking-scroll helper in the production Admin bundle', () => {
    const boot = fs.readFileSync(
      path.resolve(process.cwd(), 'public/admin/boot.js'),
      'utf8',
    );
    expect(boot).toContain(
      '.chat-bubble.is-streaming .chat-reasoning pre, .chat-bubble.is-streaming .chat-think-body',
    );
  });
});
