// Real Client-Side Cybersecurity Workbench Utilities

function ipv4ToInt(ip) {
  const parts = ip.trim().split(".");
  if (parts.length !== 4) return null;
  let num = 0;
  for (const p of parts) {
    if (!/^\d+$/.test(p)) return null;
    const n = Number(p);
    if (n < 0 || n > 255) return null;
    num = (num * 256) + n;
  }
  return num >>> 0;
}

function intToIpv4(int) {
  return [
    (int >>> 24) & 255,
    (int >>> 16) & 255,
    (int >>> 8) & 255,
    int & 255
  ].join(".");
}

function intToBinaryOctets(int) {
  return (int >>> 0).toString(2).padStart(32, "0");
}

function computeCidr(input) {
  const [ipStr, prefixStr] = input.trim().split("/");
  const ip = ipv4ToInt(ipStr || "");
  const prefix = prefixStr !== undefined ? Number(prefixStr) : 24;
  if (ip === null || !Number.isInteger(prefix) || prefix < 0 || prefix > 32) {
    return null;
  }
  const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
  const wildcard = (~mask) >>> 0;
  const network = (ip & mask) >>> 0;
  const broadcast = (network | wildcard) >>> 0;
  const total = Math.pow(2, 32 - prefix);
  const usable = prefix === 32 ? 1 : prefix === 31 ? 2 : Math.max(0, total - 2);
  const first = prefix >= 31 ? network : (network + 1) >>> 0;
  const last = prefix >= 31 ? broadcast : (broadcast - 1) >>> 0;

  const firstOctet = (network >>> 24) & 255;
  const secondOctet = (network >>> 16) & 255;
  let scope = "Public routable";
  if (firstOctet === 10 || (firstOctet === 172 && secondOctet >= 16 && secondOctet <= 31) || (firstOctet === 192 && secondOctet === 168)) {
    scope = "Private (RFC 1918)";
  } else if (firstOctet === 127) {
    scope = "Loopback";
  } else if (firstOctet === 169 && secondOctet === 254) {
    scope = "Link-local / Cloud IMDS";
  } else if (firstOctet >= 224 && firstOctet <= 239) {
    scope = "Multicast";
  }

  return {
    cidr: `${intToIpv4(network)}/${prefix}`,
    network: intToIpv4(network),
    broadcast: intToIpv4(broadcast),
    netmask: intToIpv4(mask),
    wildcard: intToIpv4(wildcard),
    first: intToIpv4(first),
    last: intToIpv4(last),
    total,
    usable,
    prefix,
    scope,
    bin: intToBinaryOctets(ip)
  };
}

function decodeBase64Url(str) {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(str.length / 4) * 4, "=");
  const bytes = Uint8Array.from(atob(padded), c => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

function encodeBase64(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = "";
  bytes.forEach(b => { bin += String.fromCharCode(b); });
  return btoa(bin);
}

function decodeBase64(str) {
  const cleaned = str.trim().replace(/-/g, "+").replace(/_/g, "/");
  const padded = cleaned.padEnd(Math.ceil(cleaned.length / 4) * 4, "=");
  const bytes = Uint8Array.from(atob(padded), c => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

async function computeWebHash(alg, text) {
  const data = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest(alg, data);
  return Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, "0")).join("");
}

function inspectJwt(token) {
  const parts = token.trim().split(".");
  if (parts.length !== 3) return { error: "A JWT must contain exactly 3 dot-separated parts (header.payload.signature)." };
  try {
    const header = JSON.parse(decodeBase64Url(parts[0]));
    const payload = JSON.parse(decodeBase64Url(parts[1]));
    const warnings = [];
    const alg = String(header.alg || "").toLowerCase();
    if (alg === "none" || !alg) warnings.push("Critical: alg is 'none' or missing — signature verification can be bypassed.");
    if (alg.startsWith("hs")) warnings.push("Symmetric HMAC algorithm detected — ensure secret entropy is at least 256 bits and prevent RS256/HS256 confusion.");
    if (!payload.exp) warnings.push("Missing 'exp' claim — non-expiring tokens greatly increase theft impact.");
    else if (payload.exp * 1000 < Date.now()) warnings.push("Token expiration ('exp') is in the past.");
    if (!payload.aud) warnings.push("Missing 'aud' claim — verify audience binding on the server.");
    const sensitiveKeys = Object.keys(payload).filter(k => /pass|secret|token|ssn|key|card/i.test(k));
    if (sensitiveKeys.length) warnings.push(`Sensitive-looking payload claim(s): ${sensitiveKeys.join(", ")}. JWT payloads are readable by anyone.`);
    return { header, payload, signature: parts[2], warnings };
  } catch {
    return { error: "Could not decode Base64URL JSON from header or payload." };
  }
}

function computeCvssScore(v) {
  const avMap = { N: 0.85, A: 0.62, L: 0.55, P: 0.2 };
  const acMap = { L: 0.77, H: 0.44 };
  const uiMap = { N: 0.85, R: 0.62 };
  const ciaMap = { N: 0, L: 0.22, H: 0.56 };
  const prMap = v.S === "C"
    ? { N: 0.85, L: 0.68, H: 0.5 }
    : { N: 0.85, L: 0.62, H: 0.27 };

  const iss = 1 - ((1 - ciaMap[v.C]) * (1 - ciaMap[v.I]) * (1 - ciaMap[v.A]));
  const impact = v.S === "U"
    ? 6.42 * iss
    : 7.52 * (iss - 0.029) - 3.25 * Math.pow(iss - 0.02, 15);
  const exploit = 8.22 * avMap[v.AV] * acMap[v.AC] * prMap[v.PR] * uiMap[v.UI];

  let score = 0;
  if (impact > 0) {
    const raw = v.S === "U" ? Math.min(impact + exploit, 10) : Math.min(1.08 * (impact + exploit), 10);
    score = Math.ceil(raw * 10) / 10;
  }

  let rating = "None";
  if (score >= 9.0) rating = "Critical";
  else if (score >= 7.0) rating = "High";
  else if (score >= 4.0) rating = "Medium";
  else if (score > 0) rating = "Low";

  const vector = `CVSS:3.1/AV:${v.AV}/AC:${v.AC}/PR:${v.PR}/UI:${v.UI}/S:${v.S}/C:${v.C}/I:${v.I}/A:${v.A}`;
  return { score: score.toFixed(1), rating, vector };
}
