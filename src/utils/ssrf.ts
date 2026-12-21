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
// Deprecated IPv4-compatible ::/96 (covers ::7f00:1 when hex unwrap fails).
blockV6.addSubnet('::', 96, 'ipv6');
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

function hextetsToIpv4(hi: number, lo: number): string {
  return `${(hi >> 8) & 255}.${hi & 255}.${(lo >> 8) & 255}.${lo & 255}`;
}

function parseHextetSide(side: string): number[] | null {
  if (side === '') return [];
  const out: number[] = [];
  for (const g of side.split(':')) {
    if (!/^[0-9a-f]{1,4}$/.test(g)) return null;
    const n = Number.parseInt(g, 16);
    if (!Number.isInteger(n) || n < 0 || n > 0xffff) return null;
    out.push(n);
  }
  return out;
}

/** Expand an IPv6 literal to 8 hextets, or null. */
function parseIpv6Groups(ip: string): number[] | null {
  let raw = stripIpBrackets(ip).trim().toLowerCase();
  const pct = raw.indexOf('%');
  if (pct !== -1) raw = raw.slice(0, pct);
  if (!raw.includes(':') || raw.includes(':::')) return null;

  const dotted = raw.match(/^(.*:)(\d{1,3}(?:\.\d{1,3}){3})$/);
  if (dotted) {
    const oct = ipv4Octets(dotted[2]!);
    if (!oct) return null;
    raw = `${dotted[1]}${((oct[0]! << 8) | oct[1]!).toString(16)}:${(
      (oct[2]! << 8) | oct[3]!
    ).toString(16)}`;
  }

  const sides = raw.split('::');
  if (sides.length > 2) return null;
  if (sides.length === 1) {
    const g = parseHextetSide(sides[0]!);
    return g && g.length === 8 ? g : null;
  }
  const left = parseHextetSide(sides[0]!);
  const right = parseHextetSide(sides[1]!);
  if (!left || !right) return null;
  const miss = 8 - left.length - right.length;
  if (miss < 1) return null;
  return [...left, ...Array<number>(miss).fill(0), ...right];
}

/**
 * IPv4 embedded in IPv4-mapped (::ffff:…), IPv4-translated (::ffff:0:…),
 * or deprecated IPv4-compatible (::a.b.c.d / ::7f00:1) forms — dotted or hex.
 * WHATWG/Node canonicalizes [::127.0.0.1] to ::7f00:1, so hex-compatible
 * must unwrap the same way as mapped ::ffff:7f00:1.
 */
export function embeddedIpv4(ip: string): string | null {
  const groups = parseIpv6Groups(ip);
  if (!groups || groups.length !== 8) return null;
  const [a, b, c, d, e, f, hi, lo] = groups;
  if (
    a === undefined ||
    b === undefined ||
    c === undefined ||
    d === undefined ||
    e === undefined ||
    f === undefined ||
    hi === undefined ||
    lo === undefined
  ) {
    return null;
  }
  const v4 = hextetsToIpv4(hi, lo);
  // IPv4-mapped ::ffff:x.x.x.x
  if (a === 0 && b === 0 && c === 0 && d === 0 && e === 0 && f === 0xffff) {
    return v4;
  }
  // IPv4-translated ::ffff:0:x.x.x.x
  if (a === 0 && b === 0 && c === 0 && d === 0 && e === 0xffff && f === 0) {
    return v4;
  }
  // Deprecated IPv4-compatible ::x.x.x.x — not :: or ::1 (those stay IPv6).
  if (a === 0 && b === 0 && c === 0 && d === 0 && e === 0 && f === 0) {
    if (hi === 0 && lo <= 1) return null;
    return v4;
  }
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
