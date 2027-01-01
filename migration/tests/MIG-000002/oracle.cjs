// Test-only loader. Compile the original module graph, including assert and errors.
// Preserve binary64 inputs and outputs across the test boundary, including signed zero.
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { strict: assert } = require('node:assert');
const ts = require('typescript');
const vm = require('node:vm');
const root = join(__dirname, '../../../src/vs/base');
const options = { target: ts.ScriptTarget.ES2024, module: ts.ModuleKind.CommonJS };
function load(name) {
  const code = readFileSync(join(root, 'common', name + '.ts'), 'utf8');
  const scope = { exports: {}, require: path => load(path.slice(2, -3)) };
  vm.runInNewContext(ts.transpileModule(code, {compilerOptions: options}).outputText, scope);
  return scope.exports;
}
const {rot} = load('numbers');
const grid = ts.createSourceFile('gridview.ts', readFileSync(join(root, 'browser/ui/grid/gridview.ts'), 'utf8'), options.target);
const declaration = grid.statements.find(s => ts.isFunctionDeclaration(s) && s.name?.text === 'validateIndex');
const validator = ts.transpileModule(declaration.getText(grid), {compilerOptions: options}).outputText;
const validateIndex = vm.runInNewContext(validator + '\nvalidateIndex', {rot});
assert.equal(validateIndex(-1, 3), 3);
assert.equal(validateIndex(3, 3), 3);
assert.throws(() => validateIndex(4, 3), /Invalid index/);
assert.throws(() => validateIndex(-4, 3), /Invalid index/);
if (process.argv.includes('--grid')) {
  for (let n = 0; n <= 64; n++) {
    for (let i = -n; i <= n; i++) console.log(i, n, validateIndex(i, n));
  }
} else {
  const buf = Buffer.alloc(8);
  const bits = v => { buf.writeDoubleBE(v); return buf.toString('hex'); };
  const emit = (x, m) => console.log(bits(x), bits(m), bits(rot(x, m)));
  const edge = [-Infinity, -Number.MAX_VALUE, -7, -2.5, -1, -Number.MIN_VALUE,
    -0, 0, Number.MIN_VALUE, 1, 2.5, 7, Number.MAX_SAFE_INTEGER, Number.MAX_VALUE, Infinity, NaN];
  for (const x of edge) for (const m of edge) emit(x, m);
  if (process.argv.includes('--sample')) {
    let seed = 1973;
    const next = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0);
    for (let i = 0; i < 4096; i++) emit((next() | 0) / 31, (next() | 0) / 137);
  }
}
