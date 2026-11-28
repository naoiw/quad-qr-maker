import test from "node:test";
import assert from "node:assert/strict";
import { covered, physicalIndex, encodeMessage } from "../src/lib/quad.ts";
import { generateQuad, decodeCorner } from "../src/lib/verify.ts";

test("four distinct cover regions and rotation mapping", () => {
  const size = 37;
  for (let k = 0; k < 4; k++) {
    const i = physicalIndex(size, k, size - 1, size - 1);
    assert.ok(covered(size, Math.floor(i / size), i % size, k));
    assert.equal(covered(size, 18, 18, k), false);
  }
});
test("numeric and UTF-8 inputs use explicit termination", () => {
  assert.deepEqual(encodeMessage("123", 5).slice(0, 4), [0, 0, 0, 1]);
  assert.deepEqual(encodeMessage("あ", 5).slice(0, 4), [0, 1, 0, 0]);
  assert.deepEqual(encodeMessage("あ", 5).slice(-4), [0, 0, 0, 0]);
});
test("invalid input is not silently truncated", () => {
  assert.equal(generateQuad(["", "B", "C", "D"]).status, "error");
  assert.equal(generateQuad(["a".repeat(121), "B", "C", "D"]).status, "error");
});
test("four short inputs actually decode from a single shared matrix", { timeout: 120000 }, () => {
  const inputs = ["A", "B", "C", "D"];
  const result = generateQuad(inputs);
  assert.equal(result.status, "success", result.message);
  assert.deepEqual(result.decoded, inputs);
  for (let k = 0; k < 4; k++) assert.equal(decodeCorner(result.matrix, k), inputs[k]);
});
