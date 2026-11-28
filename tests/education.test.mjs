import test from "node:test";
import assert from "node:assert/strict";
import { complexity, VERSION_COSTS } from "../src/education/complexity.ts";
import { PARAMETERS, VERSIONS } from "../src/lib/quad.ts";

test("education table covers all forty versions and identifies supported ones", () => {
  assert.equal(VERSION_COSTS.length, 40);
  assert.deepEqual(VERSION_COSTS.filter(row => row.supported).map(row => row.version), [...VERSIONS]);
  for (const row of VERSION_COSTS) {
    assert.equal(row.equations, 32 * row.blocks * row.ecc);
    assert.equal(row.variables, row.cells + 32 * row.blocks * row.correction);
    assert.equal(row.width, Math.ceil((row.variables + 1) / 32));
    assert.equal(row.xor, row.equations * Math.min(row.equations, row.variables) * row.width);
    assert.equal(row.bytes, row.rank * row.width * 4);
  }
  for (const v of VERSIONS) {
    assert.equal(complexity(v).ecc, PARAMETERS[v][1]);
    assert.equal(complexity(v).blocks, PARAMETERS[v][2]);
  }
  for (const v of [0, 41, 5.5, NaN]) assert.throws(() => complexity(v), RangeError);
});
test("independent worked examples of packed elimination upper bound", () => {
  const fields = v => {
    const r = complexity(v);
    return [r.side,r.equations,r.variables,r.width,r.xor,r.bytes];
  };
  assert.deepEqual(fields(5), [37,832,1785,56,38764544,186368]);
  assert.deepEqual(fields(10), [57,2304,4401,138,732561408,1271808]);
  assert.deepEqual(fields(20), [97,7168,12993,407,20911751168,11669504]);
  assert.deepEqual(fields(40), [177,24000,43329,1355,780480000000,130080000]);
});
