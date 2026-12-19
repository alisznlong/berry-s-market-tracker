const ALNUM = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const RALNUM: Record<string, bigint> = Object.fromEntries(
  Array.from(ALNUM).map((ch, idx) => [ch, BigInt(idx)]),
);

const DEFAULT_STEAM_ID = 0x110000100000000n;

// Standard RFC 1321 MD5 over Uint8Array (returns 16-byte digest)
function md5(data: Uint8Array): Uint8Array {
  const s = [
    7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
    5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
    4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
    6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21,
  ];
  const K = new Uint32Array(64);
  for (let i = 0; i < 64; i++) {
    K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 0x100000000) >>> 0;
  }

  const bitLen = data.length * 8;
  const padLen = ((56 - ((data.length + 1) % 64)) + 64) % 64;
  const padded = new Uint8Array(data.length + 1 + padLen + 8);
  padded.set(data);
  padded[data.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(padded.length - 8, bitLen >>> 0, true);
  view.setUint32(padded.length - 4, Math.floor(bitLen / 0x100000000), true);

  let a0 = 0x67452301;
  let b0 = 0xefcdab89;
  let c0 = 0x98badcfe;
  let d0 = 0x10325476;

  const M = new Uint32Array(16);
  for (let offset = 0; offset < padded.length; offset += 64) {
    for (let j = 0; j < 16; j++) {
      M[j] = view.getUint32(offset + j * 4, true);
    }
    let A = a0;
    let B = b0;
    let C = c0;
    let D = d0;

    for (let i = 0; i < 64; i++) {
      let F: number;
      let g: number;
      if (i < 16) {
        F = (B & C) | (~B & D);
        g = i;
      } else if (i < 32) {
        F = (D & B) | (~D & C);
        g = (5 * i + 1) % 16;
      } else if (i < 48) {
        F = B ^ C ^ D;
        g = (3 * i + 5) % 16;
      } else {
        F = C ^ (B | ~D);
        g = (7 * i) % 16;
      }

      const temp = (D >>> 0);
      D = C;
      C = B;
      const sum = (A + F + K[i] + M[g]) >>> 0;
      const rot = ((sum << s[i]) | (sum >>> (32 - s[i]))) >>> 0;
      B = (B + rot) >>> 0;
      A = temp;
    }

    a0 = (a0 + A) >>> 0;
    b0 = (b0 + B) >>> 0;
    c0 = (c0 + C) >>> 0;
    d0 = (d0 + D) >>> 0;
  }

  const out = new Uint8Array(16);
  const outView = new DataView(out.buffer);
  outView.setUint32(0, a0, true);
  outView.setUint32(4, b0, true);
  outView.setUint32(8, c0, true);
  outView.setUint32(12, d0, true);
  return out;
}

function fromLittleEndian(bytes: Uint8Array): bigint {
  let result = 0n;
  let base = 1n;
  for (const byte of bytes) {
    result += base * BigInt(byte);
    base *= 256n;
  }
  return result;
}

function toLittleEndian64(val: bigint): Uint8Array {
  const result = new Uint8Array(8);
  let temp = val;
  for (let i = 0; i < 8 && temp > 0n; i++) {
    result[i] = Number(temp & 0xffn);
    temp >>= 8n;
  }
  return result;
}

function byteSwap64(val: bigint): bigint {
  const le = toLittleEndian64(val);
  const reversed = new Uint8Array(le).reverse();
  return fromLittleEndian(reversed);
}

function hashSteamId(steamid: bigint): bigint {
  const accountId = steamid & 0xffffffffn;
  const strangeId = accountId | 0x4353474f00000000n;
  const digest = md5(toLittleEndian64(strangeId));
  return fromLittleEndian(digest.subarray(0, 4));
}

export function encodeFriendCode(steam64Id: string): string {
  let steamid = BigInt(steam64Id);
  const h = hashSteamId(steamid);
  let r = 0n;

  for (let i = 0; i < 8; i++) {
    const idNibble = steamid & 0xfn;
    steamid >>= 4n;
    const hashNibble = (h >> BigInt(i)) & 1n;
    const a = (r << 4n) | idNibble;
    r = ((r >> 28n) << 32n) | a;
    r = ((r >> 31n) << 32n) | ((a << 1n) | hashNibble);
  }

  let res = "";
  let current = byteSwap64(r);
  for (let i = 0; i < 13; i++) {
    if (i === 4 || i === 9) res += "-";
    res += ALNUM[Number(current & 0x1fn)];
    current >>= 5n;
  }

  return res.startsWith("AAAA-") ? res.slice(5) : res;
}

export function decodeFriendCode(code: string): string | null {
  const upper = code.trim().toUpperCase();
  if (!/^[A-HJ-NP-Z2-9]{5}-[A-HJ-NP-Z2-9]{4}$/.test(upper)) {
    return null;
  }

  const full = `AAAA-${upper}`;
  let res = 0n;
  let pos = 0;

  for (let i = 0; i < 13; i++) {
    if (i === 4 || i === 9) pos++;
    const digit = RALNUM[full[pos++]];
    if (digit === undefined) return null;
    res |= digit << (5n * BigInt(i));
  }

  let val = byteSwap64(res);
  let id = 0n;
  for (let i = 0; i < 8; i++) {
    val >>= 1n;
    const nibble = val & 0xfn;
    val >>= 4n;
    id <<= 4n;
    id |= nibble;
  }

  return (id | DEFAULT_STEAM_ID).toString();
}
