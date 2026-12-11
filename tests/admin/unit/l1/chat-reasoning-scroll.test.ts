import { describe, expect, it } from 'vitest';
import {
  isPinnedToBottom,
  restoreThoughtScroll,
  snapshotThoughtScroll,
  STREAMING_THOUGHT_SEL,
} from '../../../../admin/src/lib/chat-reasoning-scroll';

function makePane(opts: {
  scrollHeight: number;
  clientHeight: number;
  scrollTop: number;
  streaming?: boolean;
  open?: boolean;
}) {
  const pre = {
    scrollHeight: opts.scrollHeight,
    clientHeight: opts.clientHeight,
    scrollTop: opts.scrollTop,
  };
  const bubbling = {
    querySelector(sel: string) {
      if (sel === STREAMING_THOUGHT_SEL && opts.streaming === false) return null;
      if (sel.includes('.chat-reasoning') && opts.open === false) return null;
      return pre;
    },
  };
  return { root: bubbling as unknown as ParentNode, pre };
}

describe('chat reasoning scroll follow', () => {
  it('treats a pane near the bottom as pinned', () => {
    expect(
      isPinnedToBottom({ scrollHeight: 400, scrollTop: 350, clientHeight: 80 }),
    ).toBe(true);
    expect(
      isPinnedToBottom({ scrollHeight: 400, scrollTop: 0, clientHeight: 80 }),
    ).toBe(false);
  });

  it('snaps to the latest tokens after a streaming innerHTML rebuild when following', () => {
    const before = makePane({
      scrollHeight: 200,
      clientHeight: 80,
      scrollTop: 120,
      streaming: true,
    });
    const snap = snapshotThoughtScroll(before.root, true);
    expect(snap.follow).toBe(true);

    const after = makePane({
      scrollHeight: 600,
      clientHeight: 80,
      scrollTop: 0,
      streaming: true,
    });
    expect(restoreThoughtScroll(after.root, snap)).toBe(true);
    expect(after.pre.scrollTop).toBe(600);
  });

  it('keeps a user-scrolled-up offset across rebuilds', () => {
    const before = makePane({
      scrollHeight: 400,
      clientHeight: 80,
      scrollTop: 40,
      streaming: true,
    });
    const snap = snapshotThoughtScroll(before.root, true);
    expect(snap.follow).toBe(false);
    expect(snap.top).toBe(40);

    const after = makePane({
      scrollHeight: 800,
      clientHeight: 80,
      scrollTop: 0,
      streaming: true,
    });
    expect(restoreThoughtScroll(after.root, snap)).toBe(false);
    expect(after.pre.scrollTop).toBe(40);
  });

  it('still follows an open finished-reply pane when asked', () => {
    const pane = makePane({
      scrollHeight: 500,
      clientHeight: 80,
      scrollTop: 0,
      streaming: false,
      open: true,
    });
    restoreThoughtScroll(pane.root, { follow: true, top: 0 });
    expect(pane.pre.scrollTop).toBe(500);
  });
});
