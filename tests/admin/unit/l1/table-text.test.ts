/**
 * @vitest-environment happy-dom
 */
import { describe, expect, it } from 'vitest';
import {
  applyOverflowTitles,
  titleAttr,
} from '../../../../admin/src/lib/table-text';

describe('titleAttr', () => {
  it('emits an escaped native title for non-empty values', () => {
    expect(titleAttr('req_abc')).toBe(' title="req_abc"');
    expect(titleAttr('a "b" & c')).toBe(' title="a &quot;b&quot; &amp; c"');
  });

  it('omits title for empty values', () => {
    expect(titleAttr('')).toBe('');
    expect(titleAttr(null)).toBe('');
    expect(titleAttr(undefined)).toBe('');
  });
});

describe('applyOverflowTitles', () => {
  it('sets title from full text on table cells and truncatable nodes', () => {
    document.body.innerHTML = `
      <table class="data-table">
        <tbody>
          <tr>
            <td><button class="linkish cell-primary">req_5ec7459bfe384eef8bb5272</button></td>
            <td>Kujirachan/Qwen4-35B-A3B-CHiPS-Abliterated-GGUF:UD-Q4_K_M</td>
            <td class="chats-preview-cell"><div class="preview-text">[{"role":"user","content":"hi"}]</div></td>
            <td class="row-actions"><button class="btn">Edit</button></td>
          </tr>
          <tr class="empty-row"><td colspan="4"><div class="data-empty">none</div></td></tr>
        </tbody>
      </table>
      <div class="modal-b"><div class="pre">full transcript that must stay readable</div></div>
    `;

    applyOverflowTitles(document);

    const btn = document.querySelector('.linkish') as HTMLButtonElement;
    const model = document.querySelectorAll('td')[1] as HTMLTableCellElement;
    const preview = document.querySelector('.preview-text') as HTMLElement;
    const actions = document.querySelector('.row-actions')!.closest('td')!;
    const empty = document.querySelector('.empty-row td') as HTMLTableCellElement;
    const pre = document.querySelector('.pre') as HTMLElement;

    expect(btn.title).toBe('req_5ec7459bfe384eef8bb5272');
    expect(model.title).toBe(
      'Kujirachan/Qwen4-35B-A3B-CHiPS-Abliterated-GGUF:UD-Q4_K_M',
    );
    expect(preview.title).toBe('[{"role":"user","content":"hi"}]');
    expect(actions.getAttribute('title')).toBeNull();
    expect(empty.getAttribute('title')).toBeNull();
    expect(pre.getAttribute('title')).toBeNull();
  });

  it('does not overwrite an existing title', () => {
    document.body.innerHTML = `
      <table class="data-table">
        <tbody>
          <tr><td class="cell-primary" title="full-id">short…</td></tr>
        </tbody>
      </table>
    `;
    applyOverflowTitles(document);
    expect(
      (document.querySelector('.cell-primary') as HTMLElement).title,
    ).toBe('full-id');
  });
});
