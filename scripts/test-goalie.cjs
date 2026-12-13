const fs = require('fs'), vm = require('vm'), assert = require('assert/strict');
const html = fs.readFileSync('goalie-pull/index.html', 'utf8');
const d = JSON.parse(html.match(/<script[^>]*id="model-data"[^>]*>([\s\S]*?)<\/script>/)[1]);
const scripts = [...html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)]
  .filter(s => !s[1].includes('application/json')).map(s => s[2]);

assert.deepEqual(d.seasons, [2025, 2026]);
assert(d.data.length > 0 && d.data.every(r => d.seasons.includes(r[0])), 'Rows must belong to an available season');
assert.equal(d.data.length, d.stateGoals.length, 'Goal-state rows must stay aligned');
assert(d.data.every(r => r.length === d.columns.length), 'Every row must match the published schema');
assert(d.allowProvisional);
assert(html.includes('PROVISIONAL'));
for (const script of scripts) new vm.Script(script);

const latest = Math.max(...d.seasons);
assert.equal(d.latestSeason, latest);
assert.equal(d.defaultSeason, latest, 'The published default must be the latest season');
for (const season of d.seasons) assert(d.data.some(r => r[0] === season), `Season ${season} needs real samples`);

// Exercise the actual model: an omitted season must use only current-season rows,
// while the explicit combined and prior-season choices must keep working.
const engine = scripts.find(s => s.includes('class NHLModel'));
assert(engine, 'The model script must be present');
const engineContext = vm.createContext({module: {exports: {}}});
vm.runInContext(engine, engineContext);
const model = new engineContext.module.exports.NHLModel(d);
const sample = d.data.find(r => r[0] === latest);
const query = {remaining: sample[2], deficit: sample[3], out: sample[4], trailing: sample[5], leading: sample[6], home: sample[7], coach: sample[14]};
const matchingRows = d.data.filter(r => r[2] === query.remaining && r[3] === query.deficit && r[4] === query.out);
for (const season of [undefined, 0, ...d.seasons]) {
  const result = model.predict(season === undefined ? query : {...query, season});
  const selected = season === undefined ? latest : season;
  const expected = matchingRows.filter(r => selected === 0 || r[0] === selected);
  assert(expected.length > 0, `The test state needs samples for season ${selected}`);
  assert.equal(result.query.season, selected, 'The model must honor the selected season');
  assert.equal(result.n, expected.length, 'The model sample must match the selected season');
  for (const year of d.seasons) {
    assert.equal(result.seasonCounts[year] || 0, expected.filter(r => r[0] === year).length);
  }
}

// Run the production chooser initializer without a browser or new dependencies.
// Only the select/option/event behavior used by the chooser is represented here.
class Option {
  constructor(text = '', value = text, defaultSelected = false, selected = false) {
    Object.assign(this, {text: String(text), value: String(value), defaultSelected, selected, disabled: false});
  }
}
class Select {
  constructor() { this.options = []; this.listeners = new Map(); }
  add(option) {
    if (option.selected) this.options.forEach(o => { o.selected = false; });
    this.options.push(option);
    if (!this.options.some(o => o.selected)) this.options[0].selected = true;
  }
  replaceChildren(...options) { this.options = []; options.forEach(o => this.add(o)); }
  get lastElementChild() { return this.options.at(-1); }
  get value() { return this.options.find(o => o.selected)?.value || ''; }
  set value(value) { this.options.forEach(o => { o.selected = o.value === String(value); }); }
  addEventListener(type, fn) {
    if (!this.listeners.has(type)) this.listeners.set(type, []);
    this.listeners.get(type).push(fn);
  }
  dispatchEvent(event) { for (const fn of this.listeners.get(event.type) || []) fn(event); }
}
const app = scripts.find(s => s.includes('window.bindStatsSeason'));
assert(app, 'The shared stats-season chooser must be present');
const chooser = app.match(/const seasonField=[\s\S]*?\nsyncStatsSeason\(\);/);
assert(chooser, 'The season chooser initializer must be executable');
const panelIds = ['rankSeason', 'ownSeason', 'scoringSeason', 'adjustedSeason'];
const panelScripts = ['rankings.js', 'own-net.js', 'refinements.js'].map(name => fs.readFileSync(`goalie-pull/${name}`, 'utf8'));
for (const script of panelScripts) new vm.Script(script);
const registeredIds = panelScripts.flatMap(s => [...s.matchAll(/window\.bindStatsSeason\(['"]([^'"]+)['"]/g)].map(m => m[1]));
assert.deepEqual(registeredIds.sort(), [...panelIds].sort(), 'Every stats panel must use the shared chooser');

const elements = new Map(['season', 'coach', 'coachExplorer', ...panelIds].map(id => [id, new Select()]));
elements.set('clockWeightLabel', {hidden: false});
elements.get('coach').add(new Option('Unknown coach', '-1'));
const window = {};
class FixedDate extends Date { constructor(...args) { super(...(args.length ? args : [`${d.asOf}T12:00:00Z`])); } }
vm.runInNewContext(chooser[0], {DATA: d, $: id => elements.get(id), window, Option, Event, Date: FixedDate});
const main = elements.get('season');
assert.equal(main.value, String(latest), 'The calculator must open on the current season');
assert.deepEqual(main.options.filter(o => !o.disabled).map(o => o.value), ['0', ...d.seasons.map(String)]);
assert(main.options.find(o => o.value === String(latest)).defaultSelected, 'Current season must also be the reset default');

const draws = new Map(panelIds.map(id => [id, 0]));
for (const id of panelIds) window.bindStatsSeason(id, () => draws.set(id, draws.get(id) + 1));
function assertSelection(value) {
  assert.equal(main.value, value);
  assert.equal(elements.get('clockWeightLabel').hidden, value !== '0');
  for (const id of panelIds) {
    const select = elements.get(id);
    assert.equal(select.value, value === '0' ? 'combined' : value, `${id} must follow the chosen season`);
    assert.deepEqual(select.options.map(o => o.value), ['combined', ...d.seasons.map(String)], `${id} must retain all available choices`);
  }
}
function change(select, value) { select.value = value; select.dispatchEvent(new Event('change')); }
assertSelection(String(latest));
for (const value of [String(d.seasons[0]), '0', String(latest)]) {
  const before = new Map(draws);
  change(main, value);
  assertSelection(value);
  for (const id of panelIds) assert(draws.get(id) > before.get(id), `${id} must redraw when the main selection changes`);
}
for (const id of panelIds) {
  for (const value of [String(d.seasons[0]), 'combined', String(latest)]) {
    const before = new Map(draws);
    change(elements.get(id), value);
    assertSelection(value === 'combined' ? '0' : value);
    for (const other of panelIds.filter(other => other !== id)) {
      assert(draws.get(other) > before.get(other), `${other} must redraw when ${id} changes`);
    }
  }
}
// A panel whose data arrives after a user selection must inherit that selection.
change(main, '0');
elements.set('latePanel', new Select());
window.bindStatsSeason('latePanel', () => {});
assert.equal(elements.get('latePanel').value, 'combined');
change(main, String(latest));
assert.equal(elements.get('latePanel').value, String(latest));

console.log('PASS: goalie-pull scope, aligned rows, provisional settings, script syntax, current-season samples and synchronized season choices');

