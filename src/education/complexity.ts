import { PARAMETERS, VERSIONS } from "../lib/quad.ts";

// QR Model 2 level L block counts and parity words per block, Version 1–40.
// Standard parameters cross-checked against Nayuki QR Code generator:
// https://github.com/nayuki/QR-Code-generator/blob/master/typescript-javascript/qrcodegen.ts
const ECC = [7,10,15,20,26,18,20,24,30,18,20,24,26,30,22,24,28,30,28,28,28,28,30,30,26,28,30,30,30,30,30,30,30,30,30,30,30,30,30,30] as const;
const BLOCKS = [1,1,1,1,1,2,2,2,2,4,4,4,4,4,6,6,6,6,7,8,8,9,9,10,12,12,12,13,14,15,16,17,18,19,19,20,21,22,24,25] as const;

export function complexity(version: number) {
  if (!Number.isInteger(version) || version < 1 || version > 40) throw new RangeError("Version must be 1–40");
  const implemented = VERSIONS.find(v => v === version);
  const params = implemented === undefined ? null : PARAMETERS[implemented];
  const ecc = params?.[1] ?? ECC[version - 1];
  const blocks = params?.[2] ?? BLOCKS[version - 1];
  const side = 17 + 4 * version;
  const cells = side * side;
  const correction = Math.floor(ecc / 2);
  const equations = 4 * 8 * blocks * ecc;
  const variables = cells + 4 * 8 * blocks * correction;
  const width = Math.ceil((variables + 1) / 32);
  const rank = Math.min(equations, variables);
  // Upper bound for the inner row-XOR operations, one elimination attempt.
  const xor = equations * rank * width;
  // Stored pivot row payload only: excludes maps, arrays, workspaces and decoder.
  const bytes = rank * width * 4;
  return { version, supported: implemented !== undefined, side, cells, ecc, blocks, correction, equations, variables, width, rank, xor, bytes };
}
export const VERSION_COSTS = Array.from({ length: 40 }, (_, i) => complexity(i + 1));
