/* CampusSaver - analytics logic + UI. Analytics functions are exported for testing in Node. */
const TIPS = {
  kwh: ['Switch off lights, fans and chargers when leaving the room.','Set air conditioners to 24-26 C and keep doors and windows closed while they run.','Replace old tube lights and bulbs with LED fixtures.','Unplug idle devices; chargers and extension boards draw power on standby.','Ask the warden to check common-area lights and geysers for timers.'],
  water: ['Report dripping taps and running flushes to maintenance the same day.','Check overhead tanks for overflow and fit float valves where missing.','Use buckets instead of open showers where possible.','Turn off taps while brushing teeth or washing utensils.','Look for a night-time meter rise; it usually means a hidden leak.']
};
function monthTotals(rows, block) {
  const m = {};
  rows.filter(r => block === 'All' || r.block === block).forEach(r => {
    const o = m[r.month] || (m[r.month] = { kwh: 0, water: 0 });
    o.kwh += r.kwh; o.water += r.water;
  });
  const months = Object.keys(m).sort();
  return { months, kwh: months.map(x => m[x].kwh), water: months.map(x => m[x].water) };
}
function baseline(arr, n = 3) {
  const s = arr.slice(0, Math.min(n, arr.length));
  return s.length ? s.reduce((a, b) => a + b, 0) / s.length : 0;
}
function analyse(values, thr) {
  const b = baseline(values);
  const last = values.length ? values[values.length - 1] : 0;
  const enough = values.length > 3;
  const change = enough && b ? (last - b) / b * 100 : 0;
  return { baseline: b, last, change, enough, alert: enough && change > thr, saved: enough && last < b ? b - last : 0 };
}
function parseCSV(text) {
  const lines = text.trim().split(/\r?\n/);
  const head = lines.shift().split(',').map(s => s.trim().toLowerCase());
  const ix = k => head.indexOf(k);
  if (['block', 'month', 'kwh', 'water'].some(k => ix(k) < 0)) throw new Error('CSV needs columns: block,month,kwh,water');
  return lines.filter(Boolean).map(l => {
    const c = l.split(',').map(s => s.trim());
    return { block: c[ix('block')], month: c[ix('month')], kwh: Number(c[ix('kwh')]), water: Number(c[ix('water')]) };
  }).filter(r => r.block && /^\d{4}-\d{2}$/.test(r.month) && isFinite(r.kwh) && isFinite(r.water));
}
if (typeof module !== 'undefined') module.exports = { monthTotals, baseline, analyse, parseCSV };

if (typeof document !== 'undefined') {
  const SAMPLE = [];
  [['Block A', 9200, 310000], ['Block B', 8100, 270000], ['Block C', 7400, 240000]].forEach(([b, e, w], i) => {
    ['2026-04', '2026-05', '2026-06', '2026-07', '2026-08', '2026-09'].forEach((mo, j) => {
      const heat = [1, 1.04, 1.1, 1.12, 1.09, 1.05][j];
      const leak = (b === 'Block B' && j === 5) ? 1.28 : 1;
      SAMPLE.push({ block: b, month: mo, kwh: Math.round(e * heat * (1 + i * 0.01)), water: Math.round(w * (j === 0 ? 1 : 1.02) * leak) });
    });
  });
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = n => Math.round(n).toLocaleString('en-IN');
  let st = { rows: SAMPLE.slice(), sample: true, rate: 8, ef: 0.71, thr: 15, block: 'All' };
  try { const s = JSON.parse(localStorage.getItem('campussaver') || 'null'); if (s && s.rows) st = Object.assign(st, s); } catch (e) {}
  const save = () => { try { localStorage.setItem('campussaver', JSON.stringify(st)); } catch (e) {} };

  function chart(months, vals, color, base) {
    if (!vals.length) return '<p>No data yet. Add a reading below.</p>';
    const W = 520, H = 240, L = 50, B = 30, T = 14, max = Math.max(...vals, base) * 1.1, bw = (W - L - 10) / vals.length;
    const y = v => T + (H - T - B) * (1 - v / max);
    let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Bar chart of monthly usage with baseline">`;
    [0, .5, 1].forEach(f => { const v = max * f; s += `<line x1="${L}" x2="${W}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end" font-size="11" fill="var(--mute)">${fmt(v)}</text>`; });
    vals.forEach((v, i) => { const x = L + i * bw + bw * .15; s += `<rect x="${x}" y="${y(v)}" width="${bw * .7}" height="${H - B - y(v)}" fill="${color}" rx="2"><title>${months[i]}: ${fmt(v)}</title></rect><text x="${x + bw * .35}" y="${H - 10}" text-anchor="middle" font-size="11" fill="var(--mute)">${months[i].slice(2)}</text>`; });
    if (vals.length > 3) s += `<line x1="${L}" x2="${W}" y1="${y(base)}" y2="${y(base)}" stroke="var(--ink)" stroke-dasharray="5 4"/><text x="${W}" y="${y(base) - 4}" text-anchor="end" font-size="11" fill="var(--ink)">baseline</text>`;
    return s + '</svg>';
  }
  function render() {
    const blocks = ['All', ...Array.from(new Set(st.rows.map(r => r.block))).sort()];
    if (!blocks.includes(st.block)) st.block = 'All';
    $('block').innerHTML = blocks.map(b => `<option ${b === st.block ? 'selected' : ''}>${esc(b)}</option>`).join('');
    $('rate').value = st.rate; $('ef').value = st.ef; $('thr').value = st.thr;
    $('banner').textContent = st.sample ? 'Sample data is loaded for demonstration. Clear it and add your hostel\'s real readings before reporting any results.' : 'Showing data entered by you.';
    $('banner').style.display = 'block';
    const t = monthTotals(st.rows, st.block), e = analyse(t.kwh, st.thr), w = analyse(t.water, st.thr);
    const cls = c => c > 0 ? 'up' : 'down', sg = c => (c > 0 ? '+' : '') + c.toFixed(1) + '%';
    $('summary').innerHTML = t.months.length ? `
      <div><b class="${cls(e.change)}">${e.enough ? sg(e.change) : 'n/a'}</b><span>Electricity, ${esc(t.months[t.months.length - 1])} vs baseline${e.enough ? '' : ' (needs 4+ months)'}</span></div>
      <div><b class="${cls(w.change)}">${w.enough ? sg(w.change) : 'n/a'}</b><span>Water, latest month vs baseline</span></div>
      <div><b>Rs ${fmt(e.saved * st.rate)} / ${fmt(e.saved * st.ef)} kg</b><span>Cost and CO2 saved last month (electricity)</span></div>` : '<div><span>No data to summarise.</span></div>';
    $('c-kwh').innerHTML = chart(t.months, t.kwh, 'var(--energy)', e.baseline);
    $('c-water').innerHTML = chart(t.months, t.water, 'var(--water)', w.baseline);
    let a = '';
    if (e.alert) a += `<div class="alert"><b>Electricity is ${e.change.toFixed(1)}% above baseline.</b><ul>${TIPS.kwh.map(x => `<li>${x}</li>`).join('')}</ul></div>`;
    if (w.alert) a += `<div class="alert"><b>Water is ${w.change.toFixed(1)}% above baseline.</b><ul>${TIPS.water.map(x => `<li>${x}</li>`).join('')}</ul></div>`;
    if (!a) a = `<div class="alert good">${t.months.length > 3 ? 'No usage is above the alert level. Keep it up.' : 'Add at least four months of readings to enable alerts.'}</div>`;
    $('alerts').innerHTML = a;
    $('table').innerHTML = '<tr><th>Block</th><th>Month</th><th>kWh</th><th>Litres</th><th></th></tr>' + st.rows.map((r, i) => `<tr><td>${esc(r.block)}</td><td>${esc(r.month)}</td><td>${fmt(r.kwh)}</td><td>${fmt(r.water)}</td><td><button class="ghost" data-i="${i}" aria-label="Delete reading">Delete</button></td></tr>`).join('');
    save();
  }
  $('block').onchange = e => { st.block = e.target.value; render(); };
  ['rate', 'ef', 'thr'].forEach(k => $(k).onchange = e => { const v = Number(e.target.value); if (v > 0) st[k] = v; render(); });
  $('add').onclick = () => {
    const r = { block: $('f-block').value.trim(), month: $('f-month').value, kwh: Number($('f-kwh').value), water: Number($('f-water').value) };
    if (!r.block || !r.month || $('f-kwh').value === '' || $('f-water').value === '') { $('msg').textContent = 'Fill in block, month, electricity and water before adding.'; return; }
    if (st.sample) { st.rows = []; st.sample = false; }
    st.rows.push(r); $('msg').textContent = ''; ['f-kwh', 'f-water'].forEach(i => $(i).value = ''); render();
  };
  $('table').onclick = e => { const i = e.target.dataset.i; if (i !== undefined) { st.rows.splice(Number(i), 1); render(); } };
  $('sample').onclick = () => { st.rows = SAMPLE.slice(); st.sample = true; render(); };
  $('clear').onclick = () => { st.rows = []; st.sample = false; render(); };
  $('export').onclick = () => {
    const csv = 'block,month,kwh,water\n' + st.rows.map(r => [r.block, r.month, r.kwh, r.water].join(',')).join('\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'campussaver_data.csv'; a.click();
  };
  $('import').onchange = e => {
    const f = e.target.files[0]; if (!f) return;
    f.text().then(t => { try { st.rows = parseCSV(t); st.sample = false; $('msg').textContent = ''; } catch (err) { $('msg').textContent = err.message; } render(); });
  };
  render();
}
