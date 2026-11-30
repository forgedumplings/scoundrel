const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = file => fs.readFileSync(path.join(__dirname, '..', file));
const table = {addEventListener() {}, hasAttribute:() => false};
const sandbox = {
  Audio: class { addEventListener() {} },
  GameMenu:{soundEffectsEnabled:() => false},
  window:table,
  document:{...table, querySelector:() => table}
};
const rules = vm.runInNewContext(read('engine.js') + '\nDeckGame');
const contact = vm.runInNewContext(read('audio.js') + '\ncontactSounds', sandbox);
const samples = JSON.parse(read('assets/sound/table.json'));

test('every enemy, defence and weapon break selects a distinct combination of recorded layers', () => {
  const cards = Object.values(rules.cards);
  const weapons = cards.filter(card => card.kind === 'Weapon');
  const fighters = cards.filter(card => card.kind === 'Enemy');
  const combinations = new Set();
  for (const fighter of fighters) {
    assert.ok(samples['draw-' + fighter.id]);
    const defences = [{power:0, limit:null}];
    for (const {rank:power} of weapons) defences.push({power,limit:null}, {power,limit:0});
    for (const defence of defences) {
      const before = {health:20, potion:true, ...defence};
      const result = rules.project(before, fighter);
      const cues = contact(fighter, before, result);
      for (const [key] of cues) assert.ok(samples[key], key);
      const keys = cues.map(([key]) => key);
      assert.ok(keys.includes('hit-' + fighter.id));
      assert.equal(keys.includes('steel-' + before.power), Boolean(before.power));
      assert.equal(keys.includes('break'), result.breaks);
      assert.equal(keys.includes('leather'), result.damage > 0);
      combinations.add(JSON.stringify(cues));
    }
  }
  assert.equal(combinations.size, 28 * (1 + 2 * 10));
});

test('each equipped diamond and each healing heart uses its own sound', () => {
  const items = Object.values(rules.cards).filter(card => card.kind !== 'Enemy');
  const before = {health:6, power:0, limit:null, potion:true};
  const signatures = new Set();
  for (const card of items) {
    const [[key]] = contact(card, before, rules.project(before, card));
    assert.ok(samples[key], key);
    signatures.add(key);
    if (card.kind === 'Potion') {
      const blocked = {...before, potion:false};
      assert.equal(contact(card, blocked, rules.project(blocked, card))[0][0], 'cork');
    }
  }
  assert.equal(signatures.size, 20);
});

test('each enemy suit has two short vocal samples for its victory chant', () => {
  const suits = new Set(Object.values(rules.cards).filter(card => card.kind === 'Enemy').map(card => card.suit));
  for (const suit of suits) {
    for (const beat of [0, 1]) {
      const key = 'chant-' + suit + '-' + beat;
      assert.ok(samples[key], key);
      assert.ok(samples[key][1] > .25 && samples[key][1] < .5, key);
    }
  }
});

test('sample slices are audible, unique, separated and inside the PCM bank', () => {
  const wav = read('assets/sound/table.wav');
  const rate = wav.readUInt32LE(24);
  const pcm = wav.subarray(wav.indexOf(Buffer.from('data')) + 8);
  const hashes = new Set();
  let end = 0;
  for (const [key, [offset, duration]] of Object.entries(samples)) {
    const start = Math.round(offset * rate);
    assert.ok(start >= end, key);
    end = start + Math.round(duration * rate);
    assert.ok(end * 2 <= pcm.length, key);
    const clip = pcm.subarray(start * 2, end * 2);
    let peak = 0;
    for (let i = 0; i < clip.length; i += 2) peak = Math.max(peak, Math.abs(clip.readInt16LE(i)));
    assert.ok(peak > 3000 && peak < 23000, key);
    hashes.add(require('node:crypto').createHash('sha256').update(clip).digest('hex'));
  }
  assert.equal(hashes.size, Object.keys(samples).length);
});
