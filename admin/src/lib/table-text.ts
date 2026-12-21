import { escapeHtml } from './dom';

/** Inner nodes that hold a single overflowing value in Admin tables / list rows. */
export const TABLE_TRUNC_SEL =
  '.cell-primary, .cell-sub, .linkish, .preview-text, .audit-meta, .audit-id, .cell-trunc, .cell-code';

const FULL_READ_SEL = '.modal-b .pre, .pre, .chat-bubble, .chat-content, .chat-think-body';

/**
 * `title="…"` attribute for native hover tooltips.
 * Empty / whitespace-only values omit the attribute.
 */
export function titleAttr(value: unknown): string {
  const s = String(value ?? '');
  if (!s) return '';
  return ` title="${escapeHtml(s)}"`;
}

function visibleText(el: Element): string {
  return (el.textContent || '').replace(/\s+/g, ' ').trim();
}

function fillTitle(el: Element): void {
  if (el.getAttribute('title')) return;
  const text = visibleText(el);
  if (text) el.setAttribute('title', text);
}

function isActionCell(td: Element): boolean {
  if (td.classList.contains('is-actions') || td.classList.contains('row-actions')) {
    return true;
  }
  return Boolean(td.querySelector(':scope > .row-actions'));
}

function isEmptyCell(td: Element): boolean {
  if (td.closest('tr.empty-row')) return true;
  if (td.classList.contains('empty') || td.classList.contains('data-empty-cell')) {
    return true;
  }
  return Boolean(td.querySelector('.data-empty'));
}

function isInteractiveCell(td: Element): boolean {
  return Boolean(
    td.querySelector(
      'button:not(.linkish), .badge, select, input, textarea, .usage-bar, .row-actions',
    ),
  );
}

/**
 * Attach native `title` tooltips with the full cell value so CSS ellipsis
 * still reveals the complete string on hover. Skips action columns, empty
 * rows, and surfaces meant to be read in full (transcript / `.pre` / modal).
 */
export function applyOverflowTitles(
  root: ParentNode | Document | null | undefined,
): void {
  if (!root || typeof (root as ParentNode).querySelectorAll !== 'function') {
    return;
  }

  (root as ParentNode).querySelectorAll(TABLE_TRUNC_SEL).forEach((el) => {
    if (el.closest(FULL_READ_SEL)) return;
    fillTitle(el);
  });

  (root as ParentNode)
    .querySelectorAll('table.data-table tbody td, table.data tbody td')
    .forEach((td) => {
      if (isEmptyCell(td) || isActionCell(td) || isInteractiveCell(td)) return;
      if (td.querySelector(TABLE_TRUNC_SEL)) return;
      fillTitle(td);
    });
}
