/**
 * All validators are deliberately strict allow-lists rather than deny-lists.
 * Anything passed to child_process (even via execFile, which does not spawn
 * a shell) is validated here first. Never relax these to "make something work".
 */

const IPV4_REGEX =
  /^(25[0-5]|2[0-4][0-9]|1[0-9]{2}|[1-9]?[0-9])(\.(25[0-5]|2[0-4][0-9]|1[0-9]{2}|[1-9]?[0-9])){3}$/;

// Conservative hostname allow-list: letters, digits, dots, hyphens only.
const HOSTNAME_REGEX = /^[a-zA-Z0-9]([a-zA-Z0-9-]{0,62}\.)*[a-zA-Z0-9-]{1,63}$/;

export function isValidIPv4(ip: string): boolean {
  return typeof ip === "string" && ip.length <= 15 && IPV4_REGEX.test(ip);
}

export function isValidHostname(host: string): boolean {
  return typeof host === "string" && host.length <= 253 && HOSTNAME_REGEX.test(host);
}

/** Accepts either a valid IPv4 or a valid hostname - the common case for "target" params. */
export function isValidTarget(target: string): boolean {
  return isValidIPv4(target) || isValidHostname(target);
}

export function isValidPort(port: number): boolean {
  return Number.isInteger(port) && port >= 1 && port <= 65535;
}

export function isValidPortRange(start: number, end: number, maxSpan = 1024): boolean {
  return isValidPort(start) && isValidPort(end) && start <= end && end - start + 1 <= maxSpan;
}

/**
 * Validates "a.b.c.d/prefix" and restricts prefix to /24 or smaller networks
 * (i.e. prefix >= 24) so a sweep can never be asked to enumerate huge ranges.
 */
export function isValidSweepCidr(cidr: string): { valid: boolean; base?: string; prefix?: number } {
  const parts = cidr.split("/");
  if (parts.length !== 2) return { valid: false };
  const [base, prefixStr] = parts;
  const prefix = Number(prefixStr);
  if (!isValidIPv4(base)) return { valid: false };
  if (!Number.isInteger(prefix) || prefix < 24 || prefix > 32) return { valid: false };
  return { valid: true, base, prefix };
}
