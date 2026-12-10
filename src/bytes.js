import { encode } from './base58.js';

export class Reader {
  constructor(bytes) { this.b = bytes; this.o = 0; }
  need(n) { if (this.o + n > this.b.length) throw new Error('unexpected end of transaction data'); }
  u8() { this.need(1); return this.b[this.o++]; }
  bytes(n) { this.need(n); const s = this.b.subarray(this.o, this.o + n); this.o += n; return s; }
  pubkey() { return encode(this.bytes(32)); }
  shortvec() {
    let len = 0, shift = 0;
    for (let i = 0; i < 3; i++) {
      const v = this.u8();
      len |= (v & 0x7f) << shift;
      if ((v & 0x80) === 0) return len;
      shift += 7;
    }
    throw new Error('invalid compact-u16');
  }
}

export const u32 = (d, o = 0) => new DataView(d.buffer, d.byteOffset, d.byteLength).getUint32(o, true);
export const u64 = (d, o = 0) => new DataView(d.buffer, d.byteOffset, d.byteLength).getBigUint64(o, true);
export const b64ToBytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
export const bytesToB64 = (b) => btoa(String.fromCharCode(...b));
