const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const BASE32_LOOKUP = new Map();
for (let i = 0; i < BASE32_ALPHABET.length; i += 1) {
  BASE32_LOOKUP.set(BASE32_ALPHABET[i], i);
}

const VALID_ALGORITHMS = new Map([
  ['SHA1', 'SHA1'],
  ['SHA-1', 'SHA1'],
  ['SHA256', 'SHA256'],
  ['SHA-256', 'SHA256'],
  ['SHA512', 'SHA512'],
  ['SHA-512', 'SHA512'],
]);

const SUBTLE_ALGORITHMS = {
  SHA1: 'SHA-1',
  SHA256: 'SHA-256',
  SHA512: 'SHA-512',
};

export function normalizeAlgorithm(algorithm = 'SHA1') {
  const key = String(algorithm || 'SHA1').trim().toUpperCase();
  const normalized = VALID_ALGORITHMS.get(key);
  if (!normalized) {
    throw new Error(`不支持的哈希算法：${algorithm}（仅支持 SHA1、SHA256、SHA512）`);
  }
  return normalized;
}

export function normalizeBase32(input) {
  if (typeof input !== 'string') {
    throw new Error('密钥格式无效，请输入 Base32 字符串');
  }
  const cleaned = input.replace(/[\s-]+/g, '').toUpperCase().replace(/=+$/g, '');
  if (!cleaned) {
    throw new Error('密钥不能为空');
  }
  for (let i = 0; i < cleaned.length; i += 1) {
    if (!BASE32_LOOKUP.has(cleaned[i])) {
      throw new Error(`密钥包含非法字符 "${cleaned[i]}"（仅允许 A-Z 与 2-7）`);
    }
  }
  return cleaned;
}

export function decodeBase32(input) {
  const cleaned = normalizeBase32(input);
  const out = [];
  let bits = 0;
  let value = 0;
  for (let i = 0; i < cleaned.length; i += 1) {
    const idx = BASE32_LOOKUP.get(cleaned[i]);
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bits -= 8;
      out.push((value >>> bits) & 0xff);
    }
  }
  if (out.length === 0) {
    throw new Error('密钥长度过短，无法解码出有效字节');
  }
  return new Uint8Array(out);
}

function rotl32(n, s) {
  return ((n << s) | (n >>> (32 - s))) >>> 0;
}

function rotr32(n, s) {
  return ((n >>> s) | (n << (32 - s))) >>> 0;
}

function sha1(bytes) {
  const msgLen = bytes.length;
  const bitLen = BigInt(msgLen) * 8n;
  const padLen = ((56 - ((msgLen + 1) % 64)) + 64) % 64;
  const padded = new Uint8Array(msgLen + 1 + padLen + 8);
  padded.set(bytes);
  padded[msgLen] = 0x80;
  const view = new DataView(padded.buffer);
  view.setBigUint64(padded.length - 8, bitLen, false);

  let h0 = 0x67452301;
  let h1 = 0xefcdab89;
  let h2 = 0x98badcfe;
  let h3 = 0x10325476;
  let h4 = 0xc3d2e1f0;
  const w = new Uint32Array(80);

  for (let offset = 0; offset < padded.length; offset += 64) {
    for (let i = 0; i < 16; i += 1) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 80; i += 1) {
      w[i] = rotl32(w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16], 1);
    }
    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;

    for (let i = 0; i < 80; i += 1) {
      let f;
      let k;
      if (i < 20) {
        f = (b & c) | (~b & d);
        k = 0x5a827999;
      } else if (i < 40) {
        f = b ^ c ^ d;
        k = 0x6ed9eba1;
      } else if (i < 60) {
        f = (b & c) | (b & d) | (c & d);
        k = 0x8f1bbcdc;
      } else {
        f = b ^ c ^ d;
        k = 0xca62c1d6;
      }
      const temp = (rotl32(a, 5) + (f >>> 0) + e + k + w[i]) >>> 0;
      e = d;
      d = c;
      c = rotl32(b, 30);
      b = a;
      a = temp;
    }

    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
  }

  const out = new Uint8Array(20);
  const outView = new DataView(out.buffer);
  outView.setUint32(0, h0, false);
  outView.setUint32(4, h1, false);
  outView.setUint32(8, h2, false);
  outView.setUint32(12, h3, false);
  outView.setUint32(16, h4, false);
  return out;
}

const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

function sha256(bytes) {
  const msgLen = bytes.length;
  const bitLen = BigInt(msgLen) * 8n;
  const padLen = ((56 - ((msgLen + 1) % 64)) + 64) % 64;
  const padded = new Uint8Array(msgLen + 1 + padLen + 8);
  padded.set(bytes);
  padded[msgLen] = 0x80;
  const view = new DataView(padded.buffer);
  view.setBigUint64(padded.length - 8, bitLen, false);

  const h = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ]);
  const w = new Uint32Array(64);

  for (let offset = 0; offset < padded.length; offset += 64) {
    for (let i = 0; i < 16; i += 1) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i += 1) {
      const s0 = rotr32(w[i - 15], 7) ^ rotr32(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr32(w[i - 2], 17) ^ rotr32(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let [a, b, c, d, e, f, g, hh] = h;
    for (let i = 0; i < 64; i += 1) {
      const S1 = rotr32(e, 6) ^ rotr32(e, 11) ^ rotr32(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (hh + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
      const S0 = rotr32(a, 2) ^ rotr32(a, 13) ^ rotr32(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      hh = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h[0] = (h[0] + a) >>> 0;
    h[1] = (h[1] + b) >>> 0;
    h[2] = (h[2] + c) >>> 0;
    h[3] = (h[3] + d) >>> 0;
    h[4] = (h[4] + e) >>> 0;
    h[5] = (h[5] + f) >>> 0;
    h[6] = (h[6] + g) >>> 0;
    h[7] = (h[7] + hh) >>> 0;
  }

  const out = new Uint8Array(32);
  const outView = new DataView(out.buffer);
  for (let i = 0; i < 8; i += 1) {
    outView.setUint32(i * 4, h[i], false);
  }
  return out;
}

const MASK64 = 0xffffffffffffffffn;
const SHA512_K = [
  0x428a2f98d728ae22n, 0x7137449123ef65cdn, 0xb5c0fbcfec4d3b2fn, 0xe9b5dba58189dbbcn,
  0x3956c25bf348b538n, 0x59f111f1b605d019n, 0x923f82a4af194f9bn, 0xab1c5ed5da6d8118n,
  0xd807aa98a3030242n, 0x12835b0145706fben, 0x243185be4ee4b28cn, 0x550c7dc3d5ffb4e2n,
  0x72be5d74f27b896fn, 0x80deb1fe3b1696b1n, 0x9bdc06a725c71235n, 0xc19bf174cf692694n,
  0xe49b69c19ef14ad2n, 0xefbe4786384f25e3n, 0x0fc19dc68b8cd5b5n, 0x240ca1cc77ac9c65n,
  0x2de92c6f592b0275n, 0x4a7484aa6ea6e483n, 0x5cb0a9dcbd41fbd4n, 0x76f988da831153b5n,
  0x983e5152ee66dfabn, 0xa831c66d2db43210n, 0xb00327c898fb213fn, 0xbf597fc7beef0ee4n,
  0xc6e00bf33da88fc2n, 0xd5a79147930aa725n, 0x06ca6351e003826fn, 0x142929670a0e6e70n,
  0x27b70a8546d22ffcn, 0x2e1b21385c26c926n, 0x4d2c6dfc5ac42aedn, 0x53380d139d95b3dfn,
  0x650a73548baf63den, 0x766a0abb3c77b2a8n, 0x81c2c92e47edaee6n, 0x92722c851482353bn,
  0xa2bfe8a14cf10364n, 0xa81a664bbc423001n, 0xc24b8b70d0f89791n, 0xc76c51a30654be30n,
  0xd192e819d6ef5218n, 0xd69906245565a910n, 0xf40e35855771202an, 0x106aa07032bbd1b8n,
  0x19a4c116b8d2d0c8n, 0x1e376c085141ab53n, 0x2748774cdf8eeb99n, 0x34b0bcb5e19b48a8n,
  0x391c0cb3c5c95a63n, 0x4ed8aa4ae3418acbn, 0x5b9cca4f7763e373n, 0x682e6ff3d6b2b8a3n,
  0x748f82ee5defb2fcn, 0x78a5636f43172f60n, 0x84c87814a1f0ab72n, 0x8cc702081a6439ecn,
  0x90befffa23631e28n, 0xa4506cebde82bde9n, 0xbef9a3f7b2c67915n, 0xc67178f2e372532bn,
  0xca273eceea26619cn, 0xd186b8c721c0c207n, 0xeada7dd6cde0eb1en, 0xf57d4f7fee6ed178n,
  0x06f067aa72176fban, 0x0a637dc5a2c898a6n, 0x113f9804bef90daen, 0x1b710b35131c471bn,
  0x28db77f523047d84n, 0x32caab7b40c72493n, 0x3c9ebe0a15c9bebcn, 0x431d67c49c100d4cn,
  0x4cc5d4becb3e42b6n, 0x597f299cfc657e2an, 0x5fcb6fab3ad6faecn, 0x6c44198c4a475817n,
];

function rotr64(n, s) {
  return ((n >> s) | (n << (64n - s))) & MASK64;
}

function sha512(bytes) {
  const msgLen = bytes.length;
  const bitLen = BigInt(msgLen) * 8n;
  const padLen = ((112 - ((msgLen + 1) % 128)) + 128) % 128;
  const padded = new Uint8Array(msgLen + 1 + padLen + 16);
  padded.set(bytes);
  padded[msgLen] = 0x80;
  const view = new DataView(padded.buffer);
  view.setBigUint64(padded.length - 16, bitLen >> 64n, false);
  view.setBigUint64(padded.length - 8, bitLen & MASK64, false);

  const h = [
    0x6a09e667f3bcc908n, 0xbb67ae8584caa73bn, 0x3c6ef372fe94f82bn, 0xa54ff53a5f1d36f1n,
    0x510e527fade682d1n, 0x9b05688c2b3e6c1fn, 0x1f83d9abfb41bd6bn, 0x5be0cd19137e2179n,
  ];
  const w = new Array(80);

  for (let offset = 0; offset < padded.length; offset += 128) {
    for (let i = 0; i < 16; i += 1) {
      w[i] = view.getBigUint64(offset + i * 8, false);
    }
    for (let i = 16; i < 80; i += 1) {
      const s0 = rotr64(w[i - 15], 1n) ^ rotr64(w[i - 15], 8n) ^ (w[i - 15] >> 7n);
      const s1 = rotr64(w[i - 2], 19n) ^ rotr64(w[i - 2], 61n) ^ (w[i - 2] >> 6n);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) & MASK64;
    }

    let [a, b, c, d, e, f, g, hh] = h;
    for (let i = 0; i < 80; i += 1) {
      const S1 = rotr64(e, 14n) ^ rotr64(e, 18n) ^ rotr64(e, 41n);
      const ch = (e & f) ^ ((~e & MASK64) & g);
      const temp1 = (hh + S1 + ch + SHA512_K[i] + w[i]) & MASK64;
      const S0 = rotr64(a, 28n) ^ rotr64(a, 34n) ^ rotr64(a, 39n);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) & MASK64;

      hh = g;
      g = f;
      f = e;
      e = (d + temp1) & MASK64;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) & MASK64;
    }

    h[0] = (h[0] + a) & MASK64;
    h[1] = (h[1] + b) & MASK64;
    h[2] = (h[2] + c) & MASK64;
    h[3] = (h[3] + d) & MASK64;
    h[4] = (h[4] + e) & MASK64;
    h[5] = (h[5] + f) & MASK64;
    h[6] = (h[6] + g) & MASK64;
    h[7] = (h[7] + hh) & MASK64;
  }

  const out = new Uint8Array(64);
  const outView = new DataView(out.buffer);
  for (let i = 0; i < 8; i += 1) {
    outView.setBigUint64(i * 8, h[i], false);
  }
  return out;
}

export function hmacPureJs(algorithm, keyBytes, msgBytes) {
  const alg = normalizeAlgorithm(algorithm);
  const blockSize = alg === 'SHA512' ? 128 : 64;
  const hashFn = alg === 'SHA1' ? sha1 : (alg === 'SHA256' ? sha256 : sha512);

  let key = keyBytes instanceof Uint8Array ? keyBytes : new Uint8Array(keyBytes);
  const msg = msgBytes instanceof Uint8Array ? msgBytes : new Uint8Array(msgBytes);
  if (key.length > blockSize) {
    key = hashFn(key);
  }

  const oKeyPad = new Uint8Array(blockSize);
  const iKeyPad = new Uint8Array(blockSize);
  for (let i = 0; i < blockSize; i += 1) {
    const k = i < key.length ? key[i] : 0;
    oKeyPad[i] = k ^ 0x5c;
    iKeyPad[i] = k ^ 0x36;
  }

  const innerInput = new Uint8Array(blockSize + msg.length);
  innerInput.set(iKeyPad, 0);
  innerInput.set(msg, blockSize);
  const innerHash = hashFn(innerInput);

  const outerInput = new Uint8Array(blockSize + innerHash.length);
  outerInput.set(oKeyPad, 0);
  outerInput.set(innerHash, blockSize);
  return hashFn(outerInput);
}

export async function hmac(algorithm, keyBytes, msgBytes, { forcePureJs = false } = {}) {
  const alg = normalizeAlgorithm(algorithm);
  const key = keyBytes instanceof Uint8Array ? keyBytes : new Uint8Array(keyBytes);
  const msg = msgBytes instanceof Uint8Array ? msgBytes : new Uint8Array(msgBytes);

  if (!forcePureJs && globalThis.crypto?.subtle) {
    try {
      const cryptoKey = await globalThis.crypto.subtle.importKey(
        'raw',
        key,
        { name: 'HMAC', hash: SUBTLE_ALGORITHMS[alg] },
        false,
        ['sign'],
      );
      const signature = await globalThis.crypto.subtle.sign('HMAC', cryptoKey, msg);
      return new Uint8Array(signature);
    } catch {
      return hmacPureJs(alg, key, msg);
    }
  }
  return hmacPureJs(alg, key, msg);
}

export async function generateHOTP(secretBytes, counterBigInt, { algorithm = 'SHA1', digits = 6, forcePureJs = false } = {}) {
  const alg = normalizeAlgorithm(algorithm);
  const digitCount = Number(digits);
  if (!Number.isInteger(digitCount) || digitCount < 6 || digitCount > 10) {
    throw new Error(`不支持的验证码位数：${digits}`);
  }

  const counterBuf = new Uint8Array(8);
  const counterView = new DataView(counterBuf.buffer);
  counterView.setBigUint64(0, BigInt(counterBigInt), false);

  const digest = await hmac(alg, secretBytes, counterBuf, { forcePureJs });
  const offset = digest[digest.length - 1] & 0x0f;
  const binary =
    ((digest[offset] & 0x7f) << 24) |
    ((digest[offset + 1] & 0xff) << 16) |
    ((digest[offset + 2] & 0xff) << 8) |
    (digest[offset + 3] & 0xff);

  const mod = 10 ** digitCount;
  return String(binary % mod).padStart(digitCount, '0');
}

export async function generateTOTP({
  secret,
  algorithm = 'SHA1',
  digits = 6,
  period = 30,
  timestamp = Date.now(),
  forcePureJs = false,
}) {
  const alg = normalizeAlgorithm(algorithm);
  const digitCount = Number(digits) || 6;
  const periodSec = Number(period) || 30;
  if (!Number.isInteger(periodSec) || periodSec <= 0) {
    throw new Error(`刷新周期必须是正整数秒：${period}`);
  }

  const secretBytes = secret instanceof Uint8Array ? secret : decodeBase32(secret);
  const nowSec = timestamp / 1000;
  const counter = BigInt(Math.floor(nowSec / periodSec));
  const elapsed = nowSec % periodSec;
  const remaining = Math.max(0, periodSec - elapsed);
  const remainingSeconds = Math.max(1, Math.ceil(remaining));
  const progress = remaining / periodSec;

  const [code, nextCode] = await Promise.all([
    generateHOTP(secretBytes, counter, { algorithm: alg, digits: digitCount, forcePureJs }),
    generateHOTP(secretBytes, counter + 1n, { algorithm: alg, digits: digitCount, forcePureJs }),
  ]);

  return {
    code,
    nextCode,
    remaining,
    remainingSeconds,
    progress,
    period: periodSec,
    counter,
  };
}

export function parseOtpAuthUri(rawUri) {
  if (typeof rawUri !== 'string') {
    throw new Error('请输入有效的 otpauth:// 链接');
  }
  const trimmed = rawUri.trim();
  if (!trimmed) {
    throw new Error('链接不能为空');
  }
  if (/^otpauth-migration:\/\//i.test(trimmed)) {
    throw new Error('检测到 Google Authenticator 批量迁移二维码，暂不支持直接导入，请逐个导出或使用服务商单账号二维码');
  }
  if (!/^otpauth:\/\//i.test(trimmed)) {
    throw new Error('链接必须以 otpauth://totp/ 开头');
  }

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error('无法解析 otpauth:// 链接，请检查格式是否完整');
  }

  const type = parsed.hostname.toLowerCase();
  if (type === 'hotp') {
    throw new Error('暂不支持计数器型 HOTP 验证（仅支持时间型 TOTP）');
  }
  if (type !== 'totp') {
    throw new Error(`不支持的 OTP 类型：${type}`);
  }

  const rawLabel = decodeURIComponent(parsed.pathname.replace(/^\/+/, ''));
  let labelIssuer = '';
  let account = rawLabel;
  const colonIdx = rawLabel.indexOf(':');
  if (colonIdx !== -1) {
    labelIssuer = rawLabel.slice(0, colonIdx).trim();
    account = rawLabel.slice(colonIdx + 1).trim();
  }

  const paramIssuer = (parsed.searchParams.get('issuer') || '').trim();
  const issuer = paramIssuer || labelIssuer || '未命名服务';
  const finalAccount = account || '';

  const secretRaw = parsed.searchParams.get('secret') || '';
  const secret = normalizeBase32(secretRaw);

  const algParam = parsed.searchParams.get('algorithm') || 'SHA1';
  const algorithm = normalizeAlgorithm(algParam);

  const digitsParam = parsed.searchParams.get('digits');
  const digits = digitsParam ? Number(digitsParam) : 6;
  if (digits !== 6 && digits !== 8) {
    throw new Error(`暂不支持 ${digits} 位验证码（常见为 6 位或 8 位）`);
  }

  const periodParam = parsed.searchParams.get('period');
  const period = periodParam ? Number(periodParam) : 30;
  if (!Number.isInteger(period) || period <= 0) {
    throw new Error(`刷新周期无效：${periodParam}`);
  }

  return {
    issuer,
    account: finalAccount,
    secret,
    algorithm,
    digits,
    period,
  };
}

export function buildOtpAuthUri({ issuer, account, secret, algorithm = 'SHA1', digits = 6, period = 30 }) {
  const cleanIssuer = String(issuer || '未命名服务').trim();
  const cleanAccount = String(account || '').trim();
  const cleanSecret = normalizeBase32(secret);
  const alg = normalizeAlgorithm(algorithm);
  const digitCount = Number(digits) || 6;
  const periodSec = Number(period) || 30;

  const label = cleanAccount
    ? `${encodeURIComponent(cleanIssuer)}:${encodeURIComponent(cleanAccount)}`
    : encodeURIComponent(cleanIssuer);

  const params = new URLSearchParams({
    secret: cleanSecret,
    issuer: cleanIssuer,
    algorithm: alg,
    digits: String(digitCount),
    period: String(periodSec),
  });
  return `otpauth://totp/${label}?${params.toString()}`;
}

export function formatCode(code) {
  const str = String(code || '');
  if (str.length === 6) return `${str.slice(0, 3)} ${str.slice(3)}`;
  if (str.length === 8) return `${str.slice(0, 4)} ${str.slice(4)}`;
  return str;
}
