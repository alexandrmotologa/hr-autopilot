import net from "node:net";

const BLOCKED_EXACT_HOSTS = new Set([
  "localhost",
  "localhost.localdomain",
  "ip6-localhost",
  "ip6-loopback",
  "metadata.google.internal",
  "metadata",
]);

const BLOCKED_SUFFIXES = [".localhost", ".local", ".internal", ".home.arpa", ".lan"];

function isPrivateOrReservedIpv4(ip: string): boolean {
  const parts = ip.split(".").map((segment) => Number(segment));
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0) return true; // 0.0.0.0/8 ("this network")
  if (a === 10) return true; // 10.0.0.0/8 private
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 CGNAT
  if (a === 127) return true; // 127.0.0.0/8 loopback
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 link-local / cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12 private
  if (a === 192 && b === 168) return true; // 192.168.0.0/16 private
  if (a === 192 && b === 0 && parts[2] === 0) return true; // 192.0.0.0/24 IETF protocol
  if (a === 198 && (b === 18 || b === 19)) return true; // 198.18.0.0/15 benchmark
  if (a >= 224) return true; // multicast / reserved
  return false;
}

function isPrivateOrReservedIpv6(rawIp: string): boolean {
  const normalized = rawIp.toLowerCase().split("%")[0];
  if (normalized === "::" || normalized === "::1") return true;
  if (normalized.startsWith("fc") || normalized.startsWith("fd")) return true; // fc00::/7 ULA
  if (
    normalized.startsWith("fe8") ||
    normalized.startsWith("fe9") ||
    normalized.startsWith("fea") ||
    normalized.startsWith("feb")
  ) {
    return true; // fe80::/10 link-local
  }
  if (normalized.startsWith("ff")) return true; // multicast
  if (normalized.startsWith("::ffff:")) {
    const v4Part = normalized.slice("::ffff:".length);
    if (net.isIPv4(v4Part)) return isPrivateOrReservedIpv4(v4Part);
    return true;
  }
  return false;
}

/**
 * Validates that an outbound webhook URL targets a public HTTP(S) host
 * and does not point to loopback, link-local metadata, or private intranet hosts.
 */
export function validatePublicWebhookUrl(
  rawUrl: string
): { ok: true; url: URL } | { ok: false; reason: string } {
  let urlObj: URL;
  try {
    urlObj = new URL(rawUrl.trim());
  } catch {
    return { ok: false, reason: "Invalid webhook URL syntax" };
  }

  if (urlObj.protocol !== "https:" && urlObj.protocol !== "http:") {
    return { ok: false, reason: "Only HTTP/HTTPS webhook protocols are permitted" };
  }

  if (urlObj.username || urlObj.password) {
    return { ok: false, reason: "Embedded credentials in webhook URL are not permitted" };
  }

  const host = urlObj.hostname.toLowerCase().replace(/^\[|\]$/g, "").replace(/\.$/, "");
  if (!host) {
    return { ok: false, reason: "Missing webhook hostname" };
  }

  if (BLOCKED_EXACT_HOSTS.has(host) || BLOCKED_SUFFIXES.some((sfx) => host.endsWith(sfx))) {
    return { ok: false, reason: "Private or local webhook hostnames are blocked" };
  }

  const ipType = net.isIP(host);
  if (ipType === 4 && isPrivateOrReservedIpv4(host)) {
    return { ok: false, reason: "Private or reserved IPv4 targets are blocked" };
  }
  if (ipType === 6 && isPrivateOrReservedIpv6(host)) {
    return { ok: false, reason: "Private or reserved IPv6 targets are blocked" };
  }

  // Reject decimal/hex single-integer IPv4 obfuscations like http://2130706433 or http://0x7f000001
  if (/^(0x[0-9a-f]+|\d+)$/i.test(host)) {
    return { ok: false, reason: "Numeric IP literal hosts are blocked" };
  }

  return { ok: true, url: urlObj };
}
