// Experimental QR Model 2: level L and mask 0.
// Inspiration: https://qiita.com/reipandada/items/17496db6ac5f64a5e61a
export const VERSIONS = [5, 6, 7, 8, 9, 10] as const;
export type Version = typeof VERSIONS[number];
export const CORNERS = ["左上", "右上", "左下", "右下"] as const;
export type Corner = 0 | 1 | 2 | 3;
export type Texts = readonly [string, string, string, string];
export const COVER = 8;
export const QUIET = 4;
export interface SymbolMatrix {
  version: Version; size: number; modules: Uint8Array;
  budget: number; correctionLimit: number;
}

// Total codewords, parity words per block, number of blocks (level L).
export const PARAMETERS: Record<Version, readonly [number, number, number]> = {
  5: [134, 26, 1], 6: [172, 18, 2], 7: [196, 20, 2],
  8: [242, 24, 2], 9: [292, 30, 2], 10: [346, 18, 4],
};
export function covered(size: number, row: number, col: number, corner: Corner): boolean {
  return (corner < 2 ? row < COVER : row >= size - COVER) &&
    (corner % 2 === 0 ? col < COVER : col >= size - COVER);
}
export function physicalIndex(size: number, corner: Corner, row: number, col: number): number {
  switch (corner) {
    case 0: return (size - 1 - row) * size + size - 1 - col;
    case 1: return (size - 1 - col) * size + row;
    case 2: return col * size + size - 1 - row;
    case 3: return row * size + col;
  }
}
type Kind = "finder" | "timing" | "align" | "align-hidden" | "format-a" | "format-b" | "dark" | "version-a" | "version-b";
interface Cell { value: number; kind: Kind }
const PRIORITY: Record<Kind, number> = {
  finder: 0, timing: 1, align: 2, "align-hidden": 9,
  "format-a": 3, dark: 4, "version-a": 5, "version-b": 5, "format-b": 6,
};

function standardFunctions(version: Version): Map<number, Cell> {
  const size = 17 + 4 * version;
  const cells = new Map<number, Cell>();
  const put = (r: number, c: number, value: number, kind: Kind) => {
    if (r >= 0 && c >= 0 && r < size && c < size) cells.set(r * size + c, { value, kind });
  };
  for (let i = 0; i < size; i++) {
    put(6, i, 1 - i % 2, "timing"); put(i, 6, 1 - i % 2, "timing");
  }
  for (const [r, c] of [[3, 3], [3, size - 4], [size - 4, 3]]) {
    for (let dr = -4; dr <= 4; dr++) for (let dc = -4; dc <= 4; dc++) {
      const d = Math.max(Math.abs(dr), Math.abs(dc));
      put(r + dr, c + dc, Number(d !== 2 && d !== 4), "finder");
    }
  }
  const centers = version <= 6 ? [6, size - 7] : [6, (size - 1) / 2, size - 7];
  for (const r of centers) for (const c of centers) {
    if ((r === 6 && (c === 6 || c === size - 7)) || (r === size - 7 && c === 6)) continue;
    const kind = r === size - 7 && c === size - 7 ? "align-hidden" : "align";
    for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) {
      put(r + dr, c + dc, Number(Math.max(Math.abs(dr), Math.abs(dc)) !== 1), kind);
    }
  }
  // BCH format word for L / mask 0.
  for (let i = 0; i < 15; i++) {
    const bit = (0x77c4 >>> i) & 1;
    if (i < 6) put(i, 8, bit, "format-a");
    else if (i < 8) put(i + 1, 8, bit, "format-a");
    else put(size - 15 + i, 8, bit, "format-b");
    if (i < 8) put(8, size - 1 - i, bit, "format-b");
    else if (i === 8) put(8, 7, bit, "format-a");
    else put(8, 14 - i, bit, "format-a");
  }
  put(size - 8, 8, 1, "dark");
  if (version >= 7) {
    let remainder: number = version;
    for (let i = 0; i < 12; i++) remainder = (remainder << 1) ^ ((remainder >>> 11) * 0x1f25);
    const bits = (version << 12) | remainder;
    for (let i = 0; i < 18; i++) {
      const r = Math.floor(i / 3), c = size - 11 + i % 3;
      put(r, c, (bits >>> i) & 1, "version-a");
      put(c, r, (bits >>> i) & 1, "version-b");
    }
  }
  return cells;
}

function dataOrder(size: number, reserved: Map<number, Cell>): number[] {
  const cells: number[] = [];
  let up = true;
  for (let right = size - 1; right > 0; right -= 2) {
    if (right === 6) right--;
    for (let offset = 0; offset < size; offset++) {
      const r = up ? size - 1 - offset : offset;
      for (const c of [right, right - 1]) {
        const index = r * size + c;
        if (!reserved.has(index)) cells.push(index);
      }
    }
    up = !up;
  }
  return cells;
}

interface Word { block: number; parity: boolean }
interface Layout {
  size: number; words: Word[]; blocks: number[][]; messageWords: number[];
  cells: number[]; fixed: Int8Array; ecc: number;
}
function layout(version: Version): Layout {
  const size = 17 + 4 * version;
  const [total, ecc, count] = PARAMETERS[version];
  const data = total - ecc * count;
  const lengths = Array.from({ length: count }, (_, b) => Math.floor(data / count) + Number(b >= count - data % count));
  const words: Word[] = [];
  const blocks = Array.from({ length: count }, () => [] as number[]);
  for (let i = 0; i < Math.max(...lengths); i++) for (let b = 0; b < count; b++) if (i < lengths[b]) {
    blocks[b].push(words.length); words.push({ block: b, parity: false });
  }
  const messageWords = blocks.flat();
  for (let i = 0; i < ecc; i++) for (let b = 0; b < count; b++) {
    blocks[b].push(words.length); words.push({ block: b, parity: true });
  }
  const reserved = standardFunctions(version);
  const cells = dataOrder(size, reserved).slice(0, total * 8);
  if (cells.length !== total * 8) throw new Error("QR layout mismatch");
  const fixed = new Int8Array(size * size).fill(-1);
  const ranks = new Uint8Array(size * size).fill(255);
  for (let k = 0; k < 4; k++) for (const [i, item] of reserved) {
    if (item.kind === "align-hidden") continue;
    const p = physicalIndex(size, k as Corner, Math.floor(i / size), i % size);
    if (PRIORITY[item.kind] < ranks[p]) { ranks[p] = PRIORITY[item.kind]; fixed[p] = item.value; }
  }
  // Version info has two BCH-protected copies. Prefer correcting the closer one.
  if (version >= 7) for (let k = 0; k < 4; k++) {
    const copies = (["version-a", "version-b"] as const).map(kind =>
      [...reserved].filter(([, cell]) => cell.kind === kind).map(([i, cell]) => ({
        index: physicalIndex(size, k as Corner, Math.floor(i / size), i % size), value: cell.value,
      })).filter(({ index, value }) => fixed[index] !== value));
    const better = copies[0].length <= copies[1].length ? copies[0] : copies[1];
    for (const item of better.slice(0, Math.max(0, better.length - 2))) fixed[item.index] = item.value;
  }
  return { size, words, blocks, messageWords, cells, fixed, ecc };
}

const alphabet = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:";
export function encodeMessage(text: string, version: Version): number[] {
  const result: number[] = [];
  const append = (value: number, count: number) => {
    for (let i = count - 1; i >= 0; i--) result.push((value >>> i) & 1);
  };
  const bytes = new TextEncoder().encode(text);
  if (new TextDecoder("utf-8", { ignoreBOM: true }).decode(bytes) !== text) throw new Error("不正なUnicode文字列です。");
  if (/^[0-9]+$/.test(text)) {
    append(1, 4); append(text.length, version < 10 ? 10 : 12);
    for (let i = 0; i < text.length; i += 3) {
      const part = text.slice(i, i + 3); append(Number(part), part.length === 3 ? 10 : part.length === 2 ? 7 : 4);
    }
  } else if (text.length && [...text].every(ch => alphabet.includes(ch))) {
    append(2, 4); append(text.length, version < 10 ? 9 : 11);
    for (let i = 0; i < text.length; i += 2) {
      if (i + 1 === text.length) append(alphabet.indexOf(text[i]), 6);
      else append(45 * alphabet.indexOf(text[i]) + alphabet.indexOf(text[i + 1]), 11);
    }
  } else {
    append(4, 4); append(bytes.length, version < 10 ? 8 : 16);
    for (const byte of bytes) append(byte, 8);
  }
  append(0, 4); // Free padding after the terminator does not change the payload.
  return result;
}

interface Bit { variable: number; constant: number }
function bitAt(l: Layout, corner: Corner, index: number): Bit {
  const cell = l.cells[index];
  const row = Math.floor(cell / l.size), col = cell % l.size;
  const mask = Number((row + col) % 2 === 0);
  if (row >= l.size - COVER && col >= l.size - COVER) return { variable: -1, constant: mask };
  const p = physicalIndex(l.size, corner, row, col);
  return l.fixed[p] < 0 ? { variable: p, constant: mask } : { variable: -1, constant: l.fixed[p] ^ mask };
}
function messagePosition(l: Layout, index: number): number {
  return l.messageWords[Math.floor(index / 8)] * 8 + index % 8;
}
interface Claim { corner: number; word: number; value: number }
function plan(l: Layout, messages: number[][], budget: number, seed: number): Set<number>[] | null {
  const errors = Array.from({ length: 4 }, () => new Set<number>());
  const counts = Array.from({ length: 4 }, () => new Uint8Array(l.blocks.length));
  const mark = (k: number, word: number): boolean => {
    if (errors[k].has(word)) return true;
    const b = l.words[word].block;
    if (counts[k][b] >= budget) return false;
    errors[k].add(word); counts[k][b]++; return true;
  };
  const claims = new Map<number, Claim[]>();
  for (let k = 0; k < 4; k++) for (let i = 0; i < messages[k].length; i++) {
    const p = messagePosition(l, i), word = p >>> 3;
    const bit = bitAt(l, k as Corner, p), value = messages[k][i] ^ bit.constant;
    if (bit.variable < 0) {
      if (value && !mark(k, word)) return null;
    } else {
      const list = claims.get(bit.variable) ?? [];
      list.push({ corner: k, word, value }); claims.set(bit.variable, list);
    }
  }
  const conflicts = [...claims.values()].filter(group => group.some(c => c.value !== group[0].value));
  for (;;) {
    const active = conflicts.map(group => group.filter(c => !errors[c.corner].has(c.word)))
      .filter(group => group.length > 1 && group.some(c => c.value !== group[0].value));
    if (!active.length) break;
    const hits = new Map<string, number>();
    for (const group of active) for (const c of group) {
      const key = c.corner + ":" + c.word; hits.set(key, (hits.get(key) ?? 0) + 1);
    }
    const options = active[0].filter(c => counts[c.corner][l.words[c.word].block] < budget);
    options.sort((a, b) => counts[a.corner][l.words[a.word].block] - counts[b.corner][l.words[b.word].block]
      || (hits.get(b.corner + ":" + b.word) ?? 0) - (hits.get(a.corner + ":" + a.word) ?? 0)
      || ((a.corner + seed) % 4) - ((b.corner + seed) % 4));
    if (!options.length || !mark(options[0].corner, options[0].word)) return null;
  }
  // Allocate remaining budget to parity words; corrected values will be
  // independent variables, while physical modules remain shared.
  for (let k = 0; k < 4; k++) for (let b = 0; b < l.blocks.length; b++) {
    for (const w of l.blocks[b].filter(w => l.words[w].parity).reverse()) {
      if (counts[k][b] >= budget) break;
      mark(k, w);
    }
  }
  return errors;
}

const EXP = new Uint8Array(512), LOG = new Uint8Array(256);
for (let i = 0, x = 1; i < 255; i++) {
  EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 0x100) x ^= 0x11d;
}
for (let i = 255; i < EXP.length; i++) EXP[i] = EXP[i - 255];
function multiply(a: number, b: number): number { return a && b ? EXP[LOG[a] + LOG[b]] : 0; }

// Binary Gaussian elimination using packed rows. RHS is the final bit.
class BinarySystem {
  private readonly rows = new Map<number, Uint32Array>();
  readonly width: number;
  readonly variables: number;
  constructor(variables: number) { this.variables = variables; this.width = Math.ceil((variables + 1) / 32); }
  row(): Uint32Array { return new Uint32Array(this.width); }
  toggle(row: Uint32Array, index: number) { row[index >>> 5] ^= 1 << (index & 31); }
  add(row: Uint32Array): boolean {
    for (let w = 0; w < this.width; w++) while (row[w]) {
      const low = (row[w] & -row[w]) >>> 0;
      const p = w * 32 + 31 - Math.clz32(low);
      if (p >= this.variables) return false;
      const pivot = this.rows.get(p);
      if (!pivot) { this.rows.set(p, row); return true; }
      for (let j = w; j < this.width; j++) row[j] ^= pivot[j];
    }
    return true;
  }
  solution(seed: number): Uint8Array {
    const packed = this.row();
    let state = (seed + 1) * 0x9e3779b1 | 0;
    for (let i = 0; i < packed.length; i++) {
      state ^= state << 13; state ^= state >>> 17; state ^= state << 5; packed[i] = state >>> 0;
    }
    packed[this.variables >>> 5] &= (1 << (this.variables & 31)) - 1;
    for (const [p, row] of [...this.rows].sort((a, b) => b[0] - a[0])) {
      packed[p >>> 5] &= ~(1 << (p & 31));
      let value = (row[this.variables >>> 5] >>> (this.variables & 31)) & 1;
      for (let w = p >>> 5; w < this.width; w++) {
        let bits = row[w] & packed[w];
        bits ^= bits >>> 16; bits ^= bits >>> 8; bits ^= bits >>> 4; bits ^= bits >>> 2; bits ^= bits >>> 1;
        value ^= bits & 1;
      }
      if (value) this.toggle(packed, p);
    }
    return Uint8Array.from({ length: this.variables }, (_, i) => (packed[i >>> 5] >>> (i & 31)) & 1);
  }
}
function build(l: Layout, messages: number[][], errors: Set<number>[]) {
  let count = l.size * l.size;
  const streams = errors.map((err, k) => Array.from({ length: l.cells.length }, (_, i) =>
    err.has(i >>> 3) ? { variable: count++, constant: 0 } : bitAt(l, k as Corner, i)));
  const known = new Map<number, number>();
  for (let k = 0; k < 4; k++) for (let i = 0; i < messages[k].length; i++) {
    const bit = streams[k][messagePosition(l, i)], value = messages[k][i] ^ bit.constant;
    if (bit.variable < 0) { if (value) return null; }
    else if (known.has(bit.variable) && known.get(bit.variable) !== value) return null;
    else known.set(bit.variable, value);
  }
  const free = new Int32Array(count).fill(-1);
  let n = 0;
  for (let i = 0; i < count; i++) if (!known.has(i) && (i >= l.fixed.length || l.fixed[i] < 0)) free[i] = n++;
  const system = new BinarySystem(n);
  // Every corrected RS block must vanish at alpha^0 ... alpha^(ecc-1).
  for (let k = 0; k < 4; k++) for (const block of l.blocks) for (let root = 0; root < l.ecc; root++) {
    const equations = Array.from({ length: 8 }, () => system.row());
    for (let j = 0; j < block.length; j++) {
      const coefficient = EXP[(root * (block.length - 1 - j)) % 255];
      for (let b = 0; b < 8; b++) {
        const bit = streams[k][block[j] * 8 + b];
        const contribution = multiply(coefficient, 1 << (7 - b));
        const constant = bit.constant ^ (known.get(bit.variable) ?? 0);
        for (let q = 0; q < 8; q++) if (contribution & (1 << q)) {
          if (bit.variable >= 0 && free[bit.variable] >= 0) system.toggle(equations[q], free[bit.variable]);
          if (constant) system.toggle(equations[q], n);
        }
      }
    }
    for (const equation of equations) if (!system.add(equation)) return null;
  }
  return { system, known, free };
}

export function* candidates(texts: Texts, version: Version): Generator<SymbolMatrix> {
  const l = layout(version);
  const messages = texts.map(t => encodeMessage(t, version));
  if (messages.some(bits => bits.length > l.messageWords.length * 8)) return;
  const limit = Math.floor(l.ecc / 2);
  for (const budget of [...new Set([Math.max(1, limit - 4), limit - 2, limit - 1, limit])]) {
    for (let attempt = 0; attempt < 2; attempt++) {
      const errors = plan(l, messages, budget, attempt);
      if (!errors) continue;
      const solved = build(l, messages, errors);
      if (!solved) continue;
      for (let seed = 0; seed < 6; seed++) {
        const solution = solved.system.solution(seed + attempt * 6);
        const modules = Uint8Array.from(l.fixed, (value, i) => value >= 0 ? value : solved.known.get(i) ?? solution[solved.free[i]]);
        yield { version, size: l.size, modules, budget, correctionLimit: limit };
      }
    }
  }
}
