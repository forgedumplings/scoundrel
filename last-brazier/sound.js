/* A shared D motif changes instrumentation as the Lamplighter descends. */
window.BrazierSound = (() => {
  'use strict';
  const tracks = [
    {file:'ossuary-gate', seconds:32},
    {file:'drowned-cistern', seconds:26.66665625},
    {file:'cinder-foundry', seconds:22.32559375},
    {file:'chapel-of-embers', seconds:30.96775}
  ];
  const musicLevel = .53;
  const transition = .82;
  const enemyHits = {
    rattle:'rattle', hook:'hook-catch', reaper:'reaper-cut', guard:'guard-strike',
    warden:'warden', bell:'bell-impact', pyre:'pyre', censer:'censer-chain'
  };
  const weapons = {
    knife:{draw:'knife-draw', hit:'knife-cut', break:'blade-snap'},
    pike:{draw:'equip', hit:'counter', break:'splinter'},
    maul:{draw:'maul-lift', hit:'maul-blow', break:'splinter'},
    glaive:{draw:'glaive-draw', hit:'glaive-sweep', break:'splinter'}
  };
  const elixirs = {cordial:'cordial-fizz', ironroot:'ironroot-seal', elixir:'elixir-bloom'};
  const roomCues = ['gate-latch','sluice-water','foundry-ratchet','chapel-response'];
  const gains = Float32Array.from({length:256}, (_,i) => {
    const signed = i<128 ? i : i-256;
    return Math.sign(signed)*Math.expm1(Math.abs(signed)/127*Math.log(256))/255;
  });
  let enabled = false, chapter = 0, context;
  let desired = -1, change = 0;
  let music = null, previous = null, pendingMedia = null, fadeTimer;
  let sequence = 0;
  const positions = Array(tracks.length).fill(0);
  const decoded = new Map(), clips = new Map(), voices = new Set();
  const clipURLs = new Map(), timers = new Set(), oneShots = new Set();
  const awake = () => enabled && !document.hidden;
  const url = i => './assets/music/'+tracks[i].file+'.mp3';

  function cancel() {
    sequence++;
    for (const timer of timers) clearTimeout(timer);
    for (const media of oneShots) dispose({media});
    timers.clear(); oneShots.clear();
    if (!context) return;
    for (const {source, gain} of voices) {
      const now = context.currentTime;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setTargetAtTime(0,now,.006);
      source.stop(now+.025);
    }
    voices.clear();
  }
  function bufferFor(name) {
    if (clips.has(name)) return clips.get(name);
    const pcm = atob(window.BrazierFoley.clips[name]);
    const buffer = context.createBuffer(1,pcm.length,window.BrazierFoley.rate);
    const samples = buffer.getChannelData(0);
    for (let i=0;i<pcm.length;i++) samples[i] = gains[pcm.charCodeAt(i)];
    clips.set(name,buffer);
    return buffer;
  }
  // Browsers without Web Audio can play the same foley from local PCM WAVs.
  // Create each short blob once, on demand. No fetch is needed on file URLs.
  function clipURL(name) {
    if (clipURLs.has(name)) return clipURLs.get(name);
    const raw=atob(window.BrazierFoley.clips[name]), rate=window.BrazierFoley.rate;
    const data=new ArrayBuffer(44+raw.length*2), view=new DataView(data);
    function tag(at,s) {for(let i=0;i<s.length;i++) view.setUint8(at+i,s.charCodeAt(i));}
    tag(0,'RIFF'); view.setUint32(4,data.byteLength-8,true); tag(8,'WAVE'); tag(12,'fmt ');
    view.setUint32(16,16,true); view.setUint16(20,1,true); view.setUint16(22,1,true);
    view.setUint32(24,rate,true); view.setUint32(28,rate*2,true); view.setUint16(32,2,true);
    view.setUint16(34,16,true); tag(36,'data'); view.setUint32(40,raw.length*2,true);
    for(let i=0;i<raw.length;i++) view.setInt16(44+i*2,Math.round(gains[raw.charCodeAt(i)]*32767),true);
    const src=URL.createObjectURL(new Blob([data],{type:'audio/wav'}));
    clipURLs.set(name,src); return src;
  }
  function streamCue(name,delay,level) {
    const src=clipURL(name);
    const timer=setTimeout(()=>{
      timers.delete(timer);
      if (!awake()) return;
      const media=new Audio(src);
      media.volume=level;
      oneShots.add(media);
      const finished=()=>{
        if (oneShots.delete(media)) dispose({media});
      };
      media.addEventListener('ended',finished,{once:true});
      media.addEventListener('error',finished,{once:true});
      media.play().catch(finished);
    },Math.max(0,delay)*1000);
    timers.add(timer);
  }
  function cue(name,delay,level,elapsed) {
    const buffer = bufferFor(name), offset = Math.max(0,elapsed-delay);
    if (offset>=buffer.duration) return;
    const source = context.createBufferSource(), gain = context.createGain();
    source.buffer = buffer;
    gain.gain.value = level;
    source.connect(gain).connect(context.destination);
    const item = {source,gain};
    voices.add(item);
    source.onended = () => {voices.delete(item); source.disconnect(); gain.disconnect();};
    source.start(context.currentTime+Math.max(0,delay-elapsed),offset);
  }
  function play(event) {
    if (!awake()) return;
    cancel();
    unlock();
    const mine = sequence, begun = performance.now();
    function schedule() {
      if (!awake() || mine!==sequence || (context && context.state!=='running')) return;
      const elapsed = (performance.now()-begun)/1000;
      const send = (name,at,level) => context ? cue(name,at,level,elapsed) : streamCue(name,at-elapsed,level);
      const {hit,burn,counter,duration} = window.BrazierCombat.cues(event);
      const weapon = weapons[event.weaponVariant] || weapons.pike;
      const prior = weapons[event.previousWeaponVariant] || weapons.pike;
      if (burn!==null) {
        send('flare',burn-.295,.66);
        if (event.strength===0) send('ash',burn,.66);
      }
      if (hit!==null) {
        send('swish',hit-.16,.43);
        send(enemyHits[event.enemyVariant] || enemyHits[event.enemy] || 'rattle',hit,.60);
        if (event.blocked) send('brace',hit,.44);
        if (event.breaks) send(prior.break,hit,.72);
        if (event.damage) send('wound',hit+.016,.46);
        if (counter!==null) {
          send(event.power ? weapon.hit : 'fist',counter,.70);
          send(event.enemy==='warden'?'armour-down':'bones-down',counter+.46,.52);
        }
      }
      if (event.kind==='heal') {
        send('glass',.04,.68);
        if (event.potionUsed ?? event.healed>0) {
          send('drink',.43,.70);
          const infusion=elixirs[event.potionVariant];
          if (infusion) send(infusion,.53,.56);
        }
      } else if (event.kind==='equip') send(weapon.draw,.10,.75);
      else if (event.kind==='skip') send('passage',.035,.71);
      if (event.terminal==='lost') {
        send('armour-down',(hit ?? 0)+.48,.46);
        send('extinguish',(hit ?? 0)+.70,.70);
      } else if (event.terminal==='won') send('dawn',Math.max(.88,(counter ?? 0)+.55),.69);
      else if (event.roomAdvance && roomCues[event.arrivalChapter]) {
        send(roomCues[event.arrivalChapter],duration,.48);
        if (event.chapterAdvance) send('threshold',duration+.10,.42);
      }
    }
    if (!context || context.state==='running') schedule();
    else context.resume().then(schedule).catch(()=>{});
  }

  function position(player) {
    if (player.media) return player.media.currentTime || 0;
    return (player.offset + context.currentTime-player.began) % tracks[player.index].seconds;
  }
  function dispose(player) {
    if (!player) return;
    if (player.media) {
      player.media.pause();
      player.media.removeAttribute('src');
      player.media.load();
    } else {
      player.source.stop();
      player.source.disconnect();
      player.gain.disconnect();
    }
  }
  function stopMusic() {
    change++; desired=-1;
    clearInterval(fadeTimer);
    if (music) positions[music.index]=position(music);
    if (pendingMedia) dispose({media:pendingMedia});
    dispose(previous); dispose(music);
    previous=null; music=null; pendingMedia=null;
  }
  function blend(t) {
    // Complementary curves avoid a volume hole between uncorrelated tracks.
    if (music?.media) music.media.volume=musicLevel*Math.sin(t*Math.PI/2);
    if (previous?.media) previous.media.volume=musicLevel*Math.cos(t*Math.PI/2);
  }
  function startMusic(player) {
    clearInterval(fadeTimer);
    dispose(previous);
    previous=music; music=player;
    if (previous) positions[previous.index]=position(previous);
    const length=previous ? transition : .25;
    if (previous?.gain) {
      previous.gain.gain.cancelScheduledValues(context.currentTime);
      previous.gain.gain.setValueAtTime(previous.gain.gain.value,context.currentTime);
      previous.gain.gain.linearRampToValueAtTime(0,context.currentTime+length);
    }
    if (player.gain) {
      player.gain.gain.setValueAtTime(0,context.currentTime);
      player.gain.gain.linearRampToValueAtTime(musicLevel,context.currentTime+length);
    }
    const start=performance.now();
    blend(0);
    fadeTimer=setInterval(()=>{
      const t=Math.min(1,(performance.now()-start)/1000/length);
      blend(t);
      if (t===1) {clearInterval(fadeTimer); dispose(previous); previous=null;}
    },35);
  }
  async function trackBuffer(index) {
    if (!decoded.has(index)) {
      const promise=fetch(url(index)).then(response=>{
        if (!response.ok) throw Error('Music unavailable');
        return response.arrayBuffer();
      }).then(bytes=>context.decodeAudioData(bytes));
      decoded.set(index,promise);
      // The active source retains its own buffer while the next score loads.
      for (const key of decoded.keys()) if(key!==index) decoded.delete(key);
      promise.catch(()=>{if (decoded.get(index)===promise) decoded.delete(index);});
    }
    return decoded.get(index);
  }
  function stream(index,ticket) {
    const media=new Audio();
    pendingMedia=media;
    media.preload='auto'; media.src=url(index); media.loop=true; media.volume=0;
    const player={index,media};
    media.addEventListener('loadedmetadata',()=>{
      if (ticket===change && positions[index]>0) media.currentTime=positions[index]%tracks[index].seconds;
    },{once:true});
    // Call during the gesture on file: URLs; browsers restrict fetch(file:).
    const playing=media.play();
    Promise.resolve(playing).then(()=>{
      if (pendingMedia===media) pendingMedia=null;
      if (!awake() || ticket!==change) {dispose(player);return;}
      startMusic(player);
    }).catch(()=>{
      if (pendingMedia===media) pendingMedia=null;
      dispose(player);
      if (ticket===change) desired=-1;
    });
  }
  async function switchMusic() {
    if (!awake() || chapter===desired) return;
    const index=chapter, ticket=++change;
    desired=index;
    if (pendingMedia) {dispose({media:pendingMedia}); pendingMedia=null;}
    if (!context || location.protocol==='file:') {
      stream(index,ticket);
      return;
    }
    try {
      const buffer=await trackBuffer(index);
      if (!awake() || ticket!==change) return;
      const source=context.createBufferSource(), gain=context.createGain();
      source.buffer=buffer;
      // Raw LAME streams include 1105 leading encoder/decoder samples.
      const start=Math.min(1105/32000,Math.max(0,buffer.duration-tracks[index].seconds));
      source.loop=true; source.loopStart=start;
      source.loopEnd=Math.min(buffer.duration,start+tracks[index].seconds);
      source.connect(gain).connect(context.destination);
      const offset=positions[index] % tracks[index].seconds;
      const player={index,source,gain,offset,began:context.currentTime};
      startMusic(player);
      source.start(context.currentTime,start+offset);
    } catch {
      if (ticket===change && awake()) stream(index,ticket);
    }
  }
  function unlock() {
    if (!awake()) return;
    const Context=window.AudioContext || window.webkitAudioContext;
    if (!context && Context) {
      try {context=new Context();} catch { /* Streamed music can still play. */ }
    }
    if (context && context.state!=='running') context.resume().catch(()=>{});
    switchMusic();
  }
  function sleep() {
    cancel(); stopMusic();
    if (context && context.state!=='closed') context.suspend().catch(()=>{});
  }
  function set(value, fromGesture=true) {
    enabled=value;
    if (!enabled) sleep();
    else if(fromGesture) unlock();
  }
  function setChapter(index) {
    if (!Number.isInteger(index) || index<0 || index>=tracks.length || chapter===index) return;
    chapter=index;
    if (awake() && (context || desired>=0)) switchMusic();
  }
  document.addEventListener('pointerdown',unlock,{passive:true});
  document.addEventListener('keydown',unlock);
  document.addEventListener('visibilitychange',()=>{if(document.hidden) sleep();else unlock();});
  return Object.freeze({set,setChapter,play,cancel});
})();
