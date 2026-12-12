import { BlockList, isIP } from 'node:net';
import { promises as dns } from 'node:dns';

const BLOCKED_HOSTS = new Set([
  'localhost',
  'localhost.localdomain',
  'ip6-localhost',
  'metadata.google.internal',
  'metadata.goog',
  'metadata',
]);

const blockV4 = new BlockList();
blockV4.addSubnet('0.0.0.0', 8, 'ipv4');
blockV4.addSubnet('10.0.0.0', 8, 'ipv4');
blockV4.addSubnet('127.0.0.0', 8, 'ipv4');
blockV4.addSubnet('169.254.0.0', 16, 'ipv4');
blockV4.addSubnet('172.16.0.0', 12, 'ipv4');
blockV4.addSubnet('192.168.0.0', 16, 'ipv4');
blockV4.addSubnet('100.64.0.0', 10, 'ipv4');
blockV4.addSubnet('198.18.0.0', 15, 'ipv4');
blockV4.addSubnet('224.0.0.0', 4, 'ipv4');

const blockV6 = new BlockList();
blockV6.addAddress('::1', 'ipv6');
blockV6.addAddress('::', 'ipv6');
blockV6.addSubnet('fc00::', 7, 'ipv6');
blockV6.addSubnet('fe80::', 10, 'ipv6');
blockV6.addSubnet('ff00::', 8, 'ipv6');
blockV6.addSubnet('64:ff9b::', 96, 'ipv6');
blockV6.addSubnet('64:ff9b:1::', 48, 'ipv6');
blockV6.addSubnet('2002::', 16, 'ipv6');
blockV6.addSubnet('2001:db8::', 32, 'ipv6');
blockV6.addSubnet('100::', 64, 'ipv6');
blockV6.addSubnet('2001::', 32, 'ipv6');

function ipv4Octets(ip: string): number[] | null {
  const parts = ip.split('.');
  if (parts.length !== 4) return null;
  const nums = parts.map((p) => Number(p));
  if (nums.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return null;
  return nums;
}

/** WHATWG / Node 26 may leave IPv6 hostnames wrapped in []. */
export function stripIpBrackets(host: string): string {
  const s = host.trim();
  if (s.startsWith('[') && s.endsWith(']') && s.includes(':')) {
    return s.slice(1, -1);
  }
  return s;
}

function hexPairToIpv4(aHex: string, bHex: string): string | null {
  if (!/^[0-9a-f]{1,4}$/i.test(aHex) || !/^[0-9a-f]{1,4}$/i.test(bHex)) {
    return null;
  }
  const a = Number.parseInt(aHex, 16);
  const b = Number.parseInt(bHex, 16);
  if (!Number.isInteger(a) || !Number.isInteger(b) || a > 0xffff || b > 0xffff) {
    return null;
  }
  return `${(a >> 8) & 255}.${a & 255}.${(b >> 8) & 255}.${b & 255}`;
}

function ipv4FromRest(rest: string): string | null {
  if (isIP(rest) === 4) return rest;
  const hx = rest.match(/^([0-9a-f]{1,4}):([0-9a-f]{1,4})$/i);
  if (!hx) return null;
  return hexPairToIpv4(hx[1]!, hx[2]!);
}

/**
 * IPv4 embedded in IPv4-mapped (::ffff:…), IPv4-translated (::ffff:0:…),
 * or deprecated IPv4-compatible (::a.b.c.d) forms — dotted or hex.
 */
export function embeddedIpv4(ip: string): string | null {
  const raw = stripIpBrackets(ip).trim().toLowerCase();
  let m = raw.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (m) return ipv4FromRest(m[1]!);
  m = raw.match(/^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
  if (m) return hexPairToIpv4(m[1]!, m[2]!);
  m = raw.match(/^(?:0:){5}ffff:(.+)$/);
  if (m) return ipv4FromRest(m[1]!);
  m = raw.match(/^::ffff:0:(.+)$/);
  if (m) return ipv4FromRest(m[1]!);
  m = raw.match(/^::(\d+\.\d+\.\d+\.\d+)$/);
  if (m) return ipv4FromRest(m[1]!);
  return null;
}

/** True when the address must not be fetched as a vision source. */
export function isBlockedIp(ip: string): boolean {
  const raw = stripIpBrackets(ip).trim().toLowerCase();
  if (!raw) return true;

  const embedded = embeddedIpv4(raw);
  if (embedded && embedded !== raw) {
    return isBlockedIp(embedded);
  }

  const kind = isIP(raw);
  if (kind === 4) {
    if (blockV4.check(raw, 'ipv4')) return true;
    const o = ipv4Octets(raw);
    if (!o) return true;
    const [a, b] = o;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b! >= 16 && b! <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b! >= 64 && b! <= 127) return true;
    if (a === 198 && (b === 18 || b === 19)) return true;
    if (a! >= 224) return true;
    return false;
  }
  if (kind === 6) {
    if (blockV6.check(raw, 'ipv6')) return true;
    // Node BlockList maps ::ffff:7f00:1 onto IPv4 subnets when family is ipv6.
    try {
      if (blockV4.check(raw, 'ipv6')) return true;
    } catch {
      /* not an IPv4-mapped address */
    }
    if (raw === '::1' || raw === '::') return true;
    if (raw.startsWith('fc') || raw.startsWith('fd')) return true;
    if (raw.startsWith('fe8') || raw.startsWith('fe9') || raw.startsWith('fea') || raw.startsWith('feb')) {
      return true;
    }
    if (raw.startsWith('64:ff9b:')) return true;
    if (raw.startsWith('2002:')) return true;
    return false;
  }
  return false;
}

/** Resolve hostname and return a single public address to connect to (pins DNS). */
export async function resolvePublicConnectIp(
  hostname: string,
  lookup: typeof dns.lookup = dns.lookup,
): Promise<{ address: string; family: 4 | 6 }> {
  const host = stripIpBrackets(hostname);
  if (isIP(host)) {
    if (isBlockedIp(host)) throw new Error('blocked ip');
    return {
      address: host,
      family: isIP(host) === 6 ? 6 : 4,
    };
  }
  const addrs = await lookup(host, { all: true, verbatim: true });
  const list = Array.isArray(addrs) ? addrs : [addrs];
  if (!list.length) throw new Error('dns empty');
  for (const a of list) {
    const addr = typeof a === 'string' ? a : a.address;
    if (isBlockedIp(addr)) throw new Error(`blocked resolved ip ${addr}`);
  }
  const first = list[0]!;
  const address = typeof first === 'string' ? first : first.address;
  const fam = typeof first === 'string' ? isIP(first) : first.family;
  return { address, family: fam === 6 ? 6 : 4 };
}

export function isBlockedHostname(hostname: string): boolean {
  const h = stripIpBrackets(hostname).trim().toLowerCase().replace(/\.$/, '');
  if (!h) return true;
  if (BLOCKED_HOSTS.has(h) || h.endsWith('.localhost') || h.endsWith('.local')) {
    return true;
  }
  if (isIP(h) && isBlockedIp(h)) return true;
  return false;
}

export type ParsedVisionUrl = {
  href: string;
  hostname: string;
};

export function parsePublicHttpUrl(raw: string): ParsedVisionUrl {
  let u: URL;
  try {
    u = new URL(raw.trim());
  } catch {
    throw new Error('invalid url');
  }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') {
    throw new Error('non-http scheme');
  }
  if (u.username || u.password) {
    throw new Error('url credentials');
  }
  if (isBlockedHostname(u.hostname)) {
    throw new Error('blocked host');
  }
  return { href: u.href, hostname: stripIpBrackets(u.hostname) };
}

export async function assertResolvedPublicHost(
  hostname: string,
  lookup: typeof dns.lookup = dns.lookup,
): Promise<void> {
  const host = stripIpBrackets(hostname);
  if (isIP(host)) {
    if (isBlockedIp(host)) throw new Error('blocked ip');
    return;
  }
  const addrs = await lookup(host, { all: true, verbatim: true });
  const list = Array.isArray(addrs) ? addrs : [addrs];
  if (!list.length) throw new Error('dns empty');
  for (const a of list) {
    const addr = typeof a === 'string' ? a : a.address;
    if (isBlockedIp(addr)) throw new Error(`blocked resolved ip ${addr}`);
  }
}
