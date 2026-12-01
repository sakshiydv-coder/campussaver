// Run with: node tests/test_analytics.js
const { monthTotals, baseline, analyse, parseCSV } = require('../app.js');

let passed = 0, failed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log('PASS ' + name); }
  catch (e) { failed++; console.log('FAIL ' + name + ' -> ' + e.message); }
}
function eq(a, b) { if (a !== b) throw new Error('expected ' + b + ', got ' + a); }

const rows = [
  { block: 'Block A', month: '2026-01', kwh: 100, water: 1000 },
  { block: 'Block B', month: '2026-01', kwh: 50, water: 500 }
];

test('T1 monthly totals sum all blocks', () => eq(monthTotals(rows, 'All').kwh[0], 150));
test('T2 block filter returns one block', () => eq(monthTotals(rows, 'Block A').kwh[0], 100));
test('T3 baseline equals mean of first three months', () => eq(baseline([100, 100, 100, 130]), 100));
test('T4 percentage change versus baseline', () => eq(Math.round(analyse([100, 100, 100, 130], 15).change), 30));
test('T5 alert raised above threshold', () => eq(analyse([100, 100, 100, 130], 15).alert, true));
test('T6 savings when below baseline', () => eq(analyse([100, 100, 100, 98], 15).saved, 2));
test('T7 no alert when below baseline', () => eq(analyse([100, 100, 100, 98], 15).alert, false));
test('T8 no alert with three or fewer months', () => eq(analyse([100, 100, 130], 15).alert, false));
test('T9 CSV parsing keeps only valid rows', () => {
  const r = parseCSV('block,month,kwh,water\nBlock A,2026-01,100,50\n,bad,x,y');
  eq(r.length, 1);
});
test('T10 CSV with wrong header is rejected', () => {
  let threw = false;
  try { parseCSV('a,b,c\n1,2,3'); } catch (e) { threw = true; }
  eq(threw, true);
});

console.log('\n' + passed + ' passed, ' + failed + ' failed');
process.exit(failed ? 1 : 0);
