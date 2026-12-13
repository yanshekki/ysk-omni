import { describe, expect, it, vi } from 'vitest';
import {
  assertResolvedPublicHost,
  embeddedIpv4,
  isBlockedHostname,
  isBlockedIp,
  parsePublicHttpUrl,
  resolvePublicConnectIp,
  stripIpBrackets,
} from '../../src/utils/ssrf';

describe('ssrf guards', () => {
  it('blocks private and metadata IPs', () => {
    expect(isBlockedIp('127.0.0.1')).toBe(true);
    expect(isBlockedIp('10.0.0.5')).toBe(true);
    expect(isBlockedIp('192.168.1.1')).toBe(true);
    expect(isBlockedIp('172.16.0.1')).toBe(true);
    expect(isBlockedIp('169.254.169.254')).toBe(true);
    expect(isBlockedIp('::1')).toBe(true);
    expect(isBlockedIp('::ffff:127.0.0.1')).toBe(true);
    expect(isBlockedIp('8.8.8.8')).toBe(false);
    expect(isBlockedIp('64:ff9b::a00:1')).toBe(true);
    expect(isBlockedIp('2002:c0a8:1::1')).toBe(true);
    expect(isBlockedIp('fd00::1')).toBe(true);
  });

  it('blocks localhost names and non-http schemes', () => {
    expect(isBlockedHostname('localhost')).toBe(true);
    expect(isBlockedHostname('foo.localhost')).toBe(true);
    expect(() => parsePublicHttpUrl('file:///etc/passwd')).toThrow();
    expect(() => parsePublicHttpUrl('http://127.0.0.1/x')).toThrow();
    expect(parsePublicHttpUrl('https://example.com/a.png').hostname).toBe(
      'example.com',
    );
  });

  it('strips Node 26 IPv6 hostname brackets and does not DNS-lookup literals', async () => {
    expect(stripIpBrackets('[2606:4700:4700::1111]')).toBe(
      '2606:4700:4700::1111',
    );
    expect(embeddedIpv4('::ffff:7f00:1')).toBe('127.0.0.1');
    expect(embeddedIpv4('::7f00:1')).toBe('127.0.0.1');
    expect(embeddedIpv4('0:0:0:0:0:0:7f00:1')).toBe('127.0.0.1');
    expect(embeddedIpv4('::127.0.0.1')).toBe('127.0.0.1');
    const lookup = vi.fn(async () => {
      throw new Error('lookup should not run for IP literals');
    });
    const pinned = await resolvePublicConnectIp(
      '[2606:4700:4700::1111]',
      lookup as never,
    );
    expect(pinned).toEqual({ address: '2606:4700:4700::1111', family: 6 });
    expect(lookup).not.toHaveBeenCalled();
    await expect(
      assertResolvedPublicHost('[2606:4700:4700::1111]', lookup as never),
    ).resolves.toBeUndefined();
    expect(lookup).not.toHaveBeenCalled();
    await expect(
      assertResolvedPublicHost('[::ffff:7f00:1]', lookup as never),
    ).rejects.toThrow(/blocked/);
    expect(parsePublicHttpUrl('https://[2606:4700:4700::1111]/a.png').hostname).toBe(
      '2606:4700:4700::1111',
    );
    expect(() => parsePublicHttpUrl('https://[::1]/a.png')).toThrow();
    expect(() => parsePublicHttpUrl('https://[::ffff:7f00:1]/a.png')).toThrow();
    expect(() => parsePublicHttpUrl('https://[::7f00:1]/a.png')).toThrow();
    // Node/WHATWG rewrites dotted IPv4-compatible to hex ::7f00:1.
    expect(() => parsePublicHttpUrl('https://[::127.0.0.1]/a.png')).toThrow();
  });

  it('blocks hex IPv4-compatible loopback and private space', () => {
    expect(isBlockedIp('::7f00:1')).toBe(true);
    expect(isBlockedIp('::7f00:0001')).toBe(true);
    expect(isBlockedIp('[::7f00:1]')).toBe(true);
    expect(isBlockedIp('0:0:0:0:0:0:7f00:1')).toBe(true);
    expect(isBlockedIp('0000:0000:0000:0000:0000:0000:7f00:0001')).toBe(true);
    expect(isBlockedIp('::127.0.0.1')).toBe(true);
    expect(isBlockedIp('0:0:0:0:0:0:127.0.0.1')).toBe(true);
    expect(isBlockedIp('::a9fe:a9fe')).toBe(true);
    expect(isBlockedIp('::c0a8:1')).toBe(true);
    expect(isBlockedIp('::a00:1')).toBe(true);
    expect(isBlockedIp('::808:808')).toBe(false);
    expect(isBlockedIp('2606:4700:4700::1111')).toBe(false);
  });
});
