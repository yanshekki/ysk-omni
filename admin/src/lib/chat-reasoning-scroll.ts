/**
 * Keep the Chat thinking/reasoning pane following the newest tokens
 * unless the user has scrolled up. Survives innerHTML re-paints.
 */

export type ThoughtScrollSnap = {
  follow: boolean;
  top: number;
};

const SLOP = 48;

/** Live streaming thought pane (OpenAI reasoning_content or <think> body). */
export const STREAMING_THOUGHT_SEL =
  '.chat-bubble.is-streaming .chat-reasoning pre, .chat-bubble.is-streaming .chat-think-body';

/** Open (expanded) thought pane, including a finished reply. */
export const OPEN_THOUGHT_SEL =
  '.chat-reasoning[open] pre, .chat-think-details[open] .chat-think-body';

export type ScrollBox = {
  scrollHeight: number;
  scrollTop: number;
  clientHeight: number;
};

export function isPinnedToBottom(el: ScrollBox, slop = SLOP): boolean {
  return el.scrollHeight - el.scrollTop - el.clientHeight <= slop;
}

export function thoughtScrollEl(
  root: ParentNode | null | undefined,
): HTMLElement | null {
  if (!root) return null;
  return (
    (root.querySelector(STREAMING_THOUGHT_SEL) as HTMLElement | null) ||
    (root.querySelector(OPEN_THOUGHT_SEL) as HTMLElement | null)
  );
}

export function snapshotThoughtScroll(
  root: ParentNode | null | undefined,
  followFallback = true,
): ThoughtScrollSnap {
  const el = thoughtScrollEl(root);
  if (!el) return { follow: followFallback, top: 0 };
  return {
    follow: isPinnedToBottom(el),
    top: el.scrollTop,
  };
}

/** Apply stick-to-bottom or restore the user's earlier offset. Returns follow. */
export function restoreThoughtScroll(
  root: ParentNode | null | undefined,
  snap: ThoughtScrollSnap,
): boolean {
  const el = thoughtScrollEl(root);
  if (!el) return snap.follow;
  if (snap.follow) {
    el.scrollTop = el.scrollHeight;
    return true;
  }
  const max = Math.max(0, el.scrollHeight - el.clientHeight);
  el.scrollTop = Math.min(max, snap.top);
  return isPinnedToBottom(el);
}

export function bindThoughtFollow(
  root: ParentNode | null | undefined,
  onFollowChange: (follow: boolean) => void,
): void {
  const el = thoughtScrollEl(root);
  if (!el) return;
  el.addEventListener(
    'scroll',
    () => onFollowChange(isPinnedToBottom(el)),
    { passive: true },
  );
}
