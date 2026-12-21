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

describe('Admin table overflow ellipsis', () => {
  const table = extractRule(css, '\ntable.data-table {');
  const cells = extractRule(css, 'table.data-table tbody td {');
  const trunc = extractRule(css, 'table.data-table .cell-primary,');
  const preview = extractRule(css, '.chats-preview-cell .preview-text {');
  const pre = extractRule(css, '\n.pre {');
  const thought = extractRule(css, '.chat-reasoning pre {');

  it('keeps long table values on one line with ellipsis', () => {
    expect(table).toContain('table-layout: fixed');
    expect(cells).toContain('text-overflow: ellipsis');
    expect(cells).toContain('white-space: nowrap');
    expect(cells).toContain('overflow: hidden');
    expect(trunc).toContain('text-overflow: ellipsis');
    expect(trunc).toContain('white-space: nowrap');
    expect(trunc).not.toMatch(/overflow-wrap:\s*anywhere/);
    expect(preview).toContain('text-overflow: ellipsis');
    expect(preview).toContain('white-space: nowrap');
    expect(preview).not.toContain('-webkit-line-clamp');
  });

  it('does not ellipsis chat transcripts or detail pre blocks', () => {
    expect(pre).toContain('white-space: pre-wrap');
    expect(pre).toContain('overflow: auto');
    expect(pre).not.toContain('text-overflow: ellipsis');
    expect(thought).toContain('overflow-y: auto');
  });

  it('keeps footer contrast tokens from the dark-theme fix', () => {
    expect(css).toContain('--footer-bg');
    expect(css).toContain('--footer-fg');
    expect(css).toContain('--input-bg-focus');
    const footer = extractRule(css, '\n.site-footer {');
    expect(footer).toContain('background: var(--footer-bg)');
    expect(footer).not.toMatch(/background:\s*var\(--text-main\)/);
  });
});
