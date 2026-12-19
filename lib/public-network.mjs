// @ts-check
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import http from "node:http";
import https from "node:https";

const IPV4_BLOCKED = [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10],
  ["127.0.0.0", 8], ["169.254.0.0", 16], ["172.16.0.0", 12],
  ["192.0.0.0", 24], ["192.0.2.0", 24], ["192.88.99.0", 24],
  ["192.168.0.0", 16], ["198.18.0.0", 15], ["198.51.100.0", 24],
  ["203.0.113.0", 24], ["224.0.0.0", 4], ["240.0.0.0", 4],
];

function ipv4Number(address) {
  const parts = address.split(".");
  if (parts.length !== 4 || parts.some((part) => !/^\d{1,3}$/.test(part) || Number(part) > 255)) return null;
  return parts.reduce((value, part) => (value << 8n) | BigInt(Number(part)), 0n);
}

function inIpv4Range(address, network, prefix) {
  const value = ipv4Number(address);
  const base = ipv4Number(network);
  if (value === null || base === null) return true;
  const shift = BigInt(32 - prefix);
  return (value >> shift) === (base >> shift);
}

function ipv6Number(address) {
  let value = address.toLowerCase().split("%")[0];
  if (value.includes(".")) {
    const lastColon = value.lastIndexOf(":");
    const v4 = ipv4Number(value.slice(lastColon + 1));
    if (v4 === null) return null;
    value = value.slice(0, lastColon) + ":" + ((v4 >> 16n).toString(16)) + ":" + (v4 & 0xffffn).toString(16);
  }
  if ((value.match(/::/g) || []).length > 1) return null;
  const halves = value.split("::");
  const left = halves[0] ? halves[0].split(":") : [];
  const right = halves.length > 1 && halves[1] ? halves[1].split(":") : [];
  const missing = 8 - left.length - right.length;
  if ((halves.length === 1 && missing !== 0) || (halves.length === 2 && missing < 1)) return null;
  const groups = [...left, ...Array(Math.max(0, missing)).fill("0"), ...right];
  if (groups.length !== 8 || groups.some((group) => !/^[0-9a-f]{1,4}$/.test(group))) return null;
  return groups.reduce((result, group) => (result << 16n) | BigInt("0x" + group), 0n);
}

/** Only globally routable unicast addresses are allowed. */
export function isPublicAddress(address) {
  const family = isIP(address);
  if (family === 4) return !IPV4_BLOCKED.some(([network, prefix]) => inIpv4Range(address, network, prefix));
  if (family !== 6) return false;
  const value = ipv6Number(address);
  if (value === null) return false;

  // IPv4-mapped IPv6 addresses inherit the embedded IPv4 address's policy.
  if ((value >> 32n) === 0xffffn) {
    const embedded = value & 0xffffffffn;
    const v4 = [24n, 16n, 8n, 0n].map((shift) => Number((embedded >> shift) & 255n)).join(".");
    return isPublicAddress(v4);
  }

  // Permit global-unicast 2000::/3 only; exclude special-purpose and transition ranges.
  if ((value >> 125n) !== 1n) return false;
  const blocked = [
    ["2001:db8::", 32], ["2001:10::", 28], ["2001:20::", 28],
    ["2001::", 32], ["2002::", 16],
  ];
  return !blocked.some(([network, prefix]) => {
    const base = ipv6Number(network);
    const shift = BigInt(128 - prefix);
    return base !== null && (value >> shift) === (base >> shift);
  });
}

function withTimeout(promise, timeoutMs) {
  let timer;
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error("PIXELPILOT_TIMEOUT")), timeoutMs);
    }),
  ]).finally(() => clearTimeout(timer));
}

/**
 * Fetch one public HTML response while pinning the HTTP connection to the IP
 * address that was validated. Redirects are deliberately not followed.
 */
export async function fetchPublicHtml(target, { maxBytes = 1_000_000, timeoutMs = 10_000 } = {}) {
  const hostname = target.hostname.replace(/^\[|\]$/g, "").toLowerCase();
  if (hostname === "localhost" || hostname.endsWith(".localhost") || hostname.endsWith(".local") || hostname.endsWith(".internal")) {
    throw new Error("PIXELPILOT_PRIVATE_HOST");
  }

  const family = isIP(hostname);
  let addresses;
  if (family) {
    addresses = [{ address: hostname, family }];
  } else {
    addresses = await withTimeout(lookup(hostname, { all: true, verbatim: true }), timeoutMs);
  }
  if (!addresses.length || addresses.some((entry) => !isPublicAddress(entry.address))) {
    throw new Error("PIXELPILOT_PRIVATE_ADDRESS");
  }

  // Pin the socket lookup to the validated result to prevent DNS rebinding.
  const selected = addresses[0];
  const transport = target.protocol === "https:" ? https : http;
  return new Promise((resolve, reject) => {
    let settled = false;
    const finish = (error, result) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (error) reject(error);
      else resolve(result);
    };
    const timer = setTimeout(() => req.destroy(new Error("PIXELPILOT_TIMEOUT")), timeoutMs);
    const requestOptions = {
      method: "GET",
      headers: {
        "User-Agent": "PixelPilotBot/0.2 (+https://github.com/irshadangillath/pixelpilot)",
        "Accept": "text/html",
        "Accept-Encoding": "identity",
      },
      lookup: (_host, options, callback) => {
        if (options && options.all) callback(null, [{ address: selected.address, family: selected.family }]);
        else callback(null, selected.address, selected.family);
      },
      ...(family ? {} : { servername: hostname }),
    };
    const req = transport.request(target, requestOptions, (res) => {
      const chunks = [];
      let size = 0;
      const declaredLength = Number(res.headers["content-length"] || 0);
      if (declaredLength > maxBytes) {
        res.destroy(new Error("PIXELPILOT_TOO_LARGE"));
        return;
      }
      res.on("data", (chunk) => {
        size += chunk.length;
        if (size > maxBytes) {
          res.destroy(new Error("PIXELPILOT_TOO_LARGE"));
          return;
        }
        chunks.push(chunk);
      });
      res.on("end", () => finish(null, {
        status: res.statusCode || 0,
        contentType: String(res.headers["content-type"] || ""),
        body: Buffer.concat(chunks).toString("utf8"),
      }));
      res.on("error", (error) => finish(error));
    });
    req.on("error", (error) => finish(error));
    req.end();
  });
}
