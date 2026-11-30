// Each contact combines the attacker's instrument with the defence actually used.
function contactSounds(card, before, result) {
  if (card.kind === 'Weapon') return [['equip-' + card.rank, .43]];
  if (card.kind === 'Potion') return result.healed ? [['drink-' + card.rank, .42]] : [['cork', .24]];

  const weight = card.rank / 15;
  const defended = before.power > 0;
  const blade = 'steel-' + before.power;
  const cues = [['hit-' + card.id, defended ? .32 : .41]];
  if (result.breaks) {
    cues.push([blade, .19, .87, .008], ['break', .35, 1.09 - before.power * .014, .034]);
  } else if (result.blocked) {
    cues.push([blade, result.damage ? .31 : .45, 1.055 - weight * .09, .006 + weight * .011]);
  }
  if (result.damage) {
    cues.push(['leather', .21 + .13 * Math.min(result.damage / 12, 1), 1.08 - weight * .21,
      result.breaks ? .083 : defended ? .051 : .014]);
    if (result.next.health === 0) cues.push(['felt', .22, .73, .15]);
  }
  return cues;
}

const ScoundrelAudio = (() => {
  const tracks = ['the-first-deal', 'the-briar-gate', 'under-the-iron-court', 'a-lantern-of-glass',
    'the-raven-stair', 'ashes-on-the-felt', 'the-last-door'];
  const table = document.querySelector('#scoundrel-card-table');
  const music = new Audio();
  music.preload = 'none';
  let track = 0, failedTracks = 0, wantsMusic = false, playAttempt;
  let context, musicGain, effectsGain, bankRequest, decodedBank;
  let away = false;
  const hidden = () => away || document.hidden;
  const action = {generation:0, voices:new Set()};
  const paper = {generation:0, voices:new Set()};

  function musicLevel() {
    const volume = table.hasAttribute('data-menu-open') ? .27 : .54;
    if (musicGain) musicGain.gain.setTargetAtTime(volume, context.currentTime, .09);
    else music.volume = volume;
  }
  function prepareContext() {
    const AudioSystem = window.AudioContext || window.webkitAudioContext;
    if (!AudioSystem) return;
    if (!context) {
      try {
        context = new AudioSystem();
        effectsGain = context.createGain();
        effectsGain.gain.value = .54;
        effectsGain.connect(context.destination);
        const gain = context.createGain();
        context.createMediaElementSource(music).connect(gain);
        gain.connect(context.destination);
        musicGain = gain;
        music.volume = 1;
        musicLevel();
      } catch { /* The media element can also play directly. */ }
    }
    if (context && context.state !== 'running') context.resume().catch(() => {});
  }
  function updateMusic() {
    if (!wantsMusic || !GameMenu.musicEnabled() || hidden()) {
      music.pause();
      playAttempt = null;
      return;
    }
    if (!music.paused || playAttempt || failedTracks >= tracks.length) return;
    if (!music.getAttribute('src')) music.src = './assets/music/' + tracks[track] + '.mp3';
    const attempt = music.play();
    playAttempt = attempt;
    attempt?.catch(() => {}).finally(() => {
      if (playAttempt === attempt) playAttempt = null;
    });
  }
  function advance() {
    music.pause();
    playAttempt = null;
    track = (track + 1) % tracks.length;
    music.removeAttribute('src');
    updateMusic();
  }
  music.addEventListener('ended', advance);
  music.addEventListener('playing', () => { failedTracks = 0; });
  music.addEventListener('error', () => {
    if (!music.getAttribute('src')) return;
    failedTracks++;
    advance();
  });

  // Share one short PCM bank between all the voices. Fetch ahead of the first deal.
  function loadBank() {
    if (!bankRequest) {
      const read = async (url, method) => {
        const response = await fetch('./assets/sound/' + url + '?v=2');
        if (!response.ok) throw new Error(String(response.status));
        return response[method]();
      };
      bankRequest = Promise.all([read('table.json', 'json'), read('table.wav', 'arrayBuffer')])
        .catch(() => { bankRequest = null; return null; });
    }
    return bankRequest;
  }
  function decode() {
    if (!context) return;
    if (!decodedBank) {
      decodedBank = loadBank().then(async data => data && {
        samples:data[0], buffer:await context.decodeAudioData(data[1].slice(0))
      }).catch(() => null).then(bank => {
        if (!bank) decodedBank = null;
        return bank;
      });
    }
    return decodedBank;
  }
  function unlock() {
    if (hidden() || (!GameMenu.musicEnabled() && !GameMenu.soundEffectsEnabled())) return;
    prepareContext();
    if (GameMenu.soundEffectsEnabled()) decode();
    updateMusic();
  }
  function enterTable() {
    wantsMusic = true;
    unlock();
  }
  function silence(group) {
    group.generation++;
    for (const {source, gain} of group.voices) {
      gain.gain.setTargetAtTime(0, context.currentTime, .004);
      source.stop(context.currentTime + .024);
    }
    group.voices.clear();
  }
  function mix(cues, group = action, delay = 0) {
    if (!effectsGain || !GameMenu.soundEffectsEnabled() || hidden()) return;
    const generation = group.generation;
    const requested = performance.now();
    decode().then(bank => {
      if (!bank || generation !== group.generation || context.state !== 'running' ||
          hidden() || !GameMenu.soundEffectsEnabled()) return;
      const elapsed = (performance.now() - requested) / 1000;
      for (const [key, level, rate = 1, offset = 0] of cues) {
        const sample = bank.samples[key];
        if (!sample || elapsed - delay - offset > .16) continue;
        const source = context.createBufferSource();
        const gain = context.createGain();
        source.buffer = bank.buffer;
        source.playbackRate.value = rate;
        gain.gain.value = level;
        source.connect(gain).connect(effectsGain);
        const voice = {source, gain};
        group.voices.add(voice);
        source.onended = () => {
          source.disconnect();
          gain.disconnect();
          group.voices.delete(voice);
        };
        source.start(context.currentTime + Math.max(0, delay + offset - elapsed), sample[0], sample[1]);
      }
    });
  }
  function draw(card,level=.33) { mix([['draw-' + card.id, level]]); }
  function contact(card, before, result, delay) { mix(contactSounds(card, before, result), action, delay); }
  function chant(card, beat, delay = 0, speed = 1) {
    const pitch = 1.065 - card.rank * .008 + (card.id === 'jk2' ? .10 : 0);
    mix([['chant-' + card.suit + '-' + beat, beat ? .35 : .32, pitch * speed]], action, delay);
  }
  function quickPlay(card, before, result) {
    if (card.kind === 'Enemy') draw(card);
    contact(card, before, result, card.kind === 'Enemy' ? .085 : 0);
    if (card.kind === 'Enemy' && result.next.health === 0) {
      chant(card, 0, .19, 1.13);
      chant(card, 1, .53, 1.13);
    }
  }
  function counter(card, player) {
    const surface = card.suit === 'joker' ? 'hit-' + card.id : card.suit === 'spade' ? 'plate' : 'leather';
    mix([[player.power ? 'steel-' + player.power : 'felt', .28, .96],
      [surface, .24, 1.11 - card.rank * .015, .023]]);
  }
  function deal(count) {
    silence(paper);
    const slips = Array.from({length:Math.min(4, count)}, (_, i) => ['deal', .20 - i * .017, 1 + i * .056, i * .058]);
    mix(slips, paper);
  }
  function stop() { silence(action); silence(paper); }
  function visibility() {
    if (hidden()) stop();
    else if (wantsMusic || context) unlock();
    updateMusic();
  }
  for (const event of ['pointerup', 'keydown', 'click']) {
    document.addEventListener(event, () => { if (wantsMusic) unlock(); }, true);
  }
  document.addEventListener('visibilitychange', visibility);
  window.addEventListener('pagehide', () => { away = true; visibility(); });
  window.addEventListener('pageshow', () => { away = false; visibility(); });
  window.addEventListener('online', () => { failedTracks = 0; updateMusic(); });
  table.addEventListener('scoundrel:music', event => {
    if (event.detail) enterTable();
    else updateMusic();
  });
  table.addEventListener('scoundrel:sound-effects', event => {
    if (event.detail) unlock();
    else stop();
  });
  table.addEventListener('scoundrel:menu', event => {
    if (event.detail) stop();
    musicLevel();
  });
  musicLevel();
  if (GameMenu.soundEffectsEnabled()) loadBank();
  return {enterTable, draw, contact, quickPlay, counter, chant, deal, stopAction:() => silence(action)};
})();
