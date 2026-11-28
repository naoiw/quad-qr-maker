import { readBarcodes } from "zxing-wasm/reader";
import { candidates, covered, QUIET, VERSIONS, type Corner, type SymbolMatrix, type Texts, type Version } from "./quad.ts";

export function imageData(matrix: SymbolMatrix, corner: Corner | null, scale = 8) {
  const width = (matrix.size + 2 * QUIET) * scale;
  const data = new Uint8ClampedArray(width * width * 4).fill(255);
  for (let row = 0; row < matrix.size; row++) for (let col = 0; col < matrix.size; col++) {
    if (!matrix.modules[row * matrix.size + col] || (corner !== null && covered(matrix.size, row, col, corner))) continue;
    for (let y = 0; y < scale; y++) {
      let offset = (((row + QUIET) * scale + y) * width + (col + QUIET) * scale) * 4;
      for (let x = 0; x < scale; x++, offset += 4) data[offset] = data[offset + 1] = data[offset + 2] = 0;
    }
  }
  return { data, width, height: width, colorSpace: "srgb" as const };
}
export async function decodeCorner(matrix: SymbolMatrix, corner: Corner, scale = 8): Promise<string | null> {
  const results = (await readBarcodes(imageData(matrix, corner, scale), {
    formats: ["QRCode"],
    tryHarder: true,
    maxNumberOfSymbols: 4,
    textMode: "Plain",
  })).filter(result => result.isValid);
  return results.length === 1 ? results[0].text : null;
}
export type GenerationResult =
  | { status: "success"; matrix: SymbolMatrix; decoded: Texts }
  | { status: "error"; message: string };

export async function generateQuad(texts: Texts, version?: Version, progress?: (version: Version) => void): Promise<GenerationResult> {
  if (texts.some(text => text === "")) return { status: "error", message: "4つすべてのテキストを入力してください。" };
  if (texts.some(text => new TextEncoder().encode(text).length > 120)) return { status: "error", message: "入力が長すぎます（各120 UTF-8バイトまで。実際の容量はさらに小さくなります）。" };
  try {
    for (const v of version ? [version] : VERSIONS) {
      progress?.(v);
      for (const matrix of candidates(texts, v)) {
        const decoded = await Promise.all([0, 1, 2, 3].map(k => decodeCorner(matrix, k as Corner)));
        if (decoded.some((value, k) => value !== texts[k])) continue;
        const second = await Promise.all([0, 1, 2, 3].map(k => decodeCorner(matrix, k as Corner, 5)));
        if (second.some((value, k) => value !== texts[k])) continue;
        return { status: "success", matrix, decoded: decoded as unknown as Texts };
      }
    }
    return { status: "error", message: "4方向すべて一致するQRを探索範囲内で生成できませんでした。テキストを短くするか、自動サイズで試してください。" };
  } catch (error) {
    return { status: "error", message: error instanceof Error ? error.message : "生成に失敗しました。" };
  }
}
