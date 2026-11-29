// The enlarged illustration and the table miniature share a cast and a timeline.
const Encounter = (() => {
  function element(parent, name, content) {
    const el = document.createElement('span');
    el.className = name;
    if (content !== undefined) el.textContent = content;
    parent.append(el);
    return el;
  }

  // Land the engraving on the floor. A long pike and a compact dagger fighter
  // have different print bounds even when they share the same opponent slot.
  function fallenPose(stage, slot, angle) {
    const img = slot.querySelector('img');
    const w = slot.offsetWidth, h = slot.offsetHeight;
    const fit = img.naturalWidth ? Math.min(w/img.naturalWidth,h/img.naturalHeight) : 1;
    const inkW = (img.naturalWidth || w) * fit * .88;
    const inkH = (img.naturalHeight || h) * fit * .84;
    const radians = angle * Math.PI / 180;
    const extentX = (inkW*Math.cos(radians) + inkH*Math.sin(radians))/2;
    const extentY = (inkW*Math.sin(radians) + inkH*Math.cos(radians))/2;
    const centreX = Math.min(stage.clientWidth*.73,stage.clientWidth*.97-extentX);
    const centreY = stage.clientHeight*.93-extentY;
    const x = (centreX-slot.offsetLeft-w/2) * 100/w;
    const y = (centreY-slot.offsetTop-h/2) * 100/h;
    return 'translate(' + x + '%,' + y + '%) rotate(' + angle + 'deg) scale(.88,.84)';
  }

  function panel(scene, card, art) {
    scene.classList.add('encounter-scrim');
    const paper = element(scene,'encounter-paper');
    const header = element(paper,'encounter-head');
    element(header,'encounter-index',(card.suit === 'joker' ? 'Jk' : card.face) + card.symbol);
    const title = element(header,'encounter-title');
    element(title,'encounter-name',art.name);
    element(title,'encounter-kind',art.weapon || (card.kind === 'Potion' ? 'Healing' : 'Weapon'));
    const host = element(paper,'encounter-cast');
    Guardian.mount(host);
    const caption = element(paper,'encounter-caption');
    const stats = element(paper,'encounter-stats');
    const values = {};
    for (const [key,label] of [['health','Health'],['power','Power'],['limit','Limit']]) {
      const cell = element(stats,'encounter-stat');
      element(cell,'encounter-stat-name',label);
      values[key] = element(cell,'encounter-value');
      values[key].dataset.reading = key;
      if (key === 'health') {
        element(cell,'encounter-max',' / 20');
        element(cell,'encounter-health-bar');
      }
    }
    function read(player, previous) {
      const readings = {health:player.health,power:player.power,limit:player.power ? player.limit ?? 'Any' : '—'};
      for (const [key, value] of Object.entries(readings)) {
        const el = values[key];
        if (previous && el.textContent !== String(value)) {
          const gain = key === 'limit' ? value === 'Any' : player[key] > previous[key];
          el.parentElement.dataset.change = gain ? 'gain' : 'loss';
        }
        el.textContent = value;
      }
      stats.style.setProperty('--life',player.health * 5 + '%');
    }
    return {host,caption,read};
  }

  function play({root,scene,source,card,before,result,status,large,duel}) {
    const enemy = EnemyArt.get(card);
    const item = ItemArt.get(card);
    const lost = status === 'lost', won = status === 'won';
    const display = large ? panel(scene,card,enemy || item) : null;
    const host = display?.host || root.querySelector('.stat[data-stat="power"]');
    const stage = host.querySelector('.guardian-stage');
    const surface = root.querySelector('.table-content');
    const lock = large || lost || won;
    if (lock) {
      surface.inert = true;
      RunLedger.pause('encounter',true);
    }
    const strike = 1240;
    const contact = enemy ? Math.round(strike * .62) : 920;
    const duration = lost || won ? 3220 : enemy ? 2440 : 2140;
    const animations = [];
    const timers = [];
    const field = element(stage,'encounter-effects');
    stage.dataset.encounter = card.kind;
    display?.read(before);
    if (display) Guardian.update(host,enemy ? result.next.power : before.power);
    const fight = enemy ? duel(host,source,card,enemy,before,result,strike) : null;
    const front = stage.querySelector('.guardian-upper-arm');
    const forearm = stage.querySelector('.guardian-forearm');
    const figure = stage.querySelector('.guardian-figure');
    const torso = stage.querySelector('.guardian-torso');
    const opponent = stage.querySelector('.guardian-opponent');
    const start = document.timeline.currentTime;

    function motion(node, frames, length, delay = 0, easing = 'ease-in-out') {
      const track = node.animate(frames,{duration:length,delay,easing,fill:'forwards'});
      if (start !== null) track.startTime = start;
      animations.push(track);
      return track;
    }
    function rotate(node, angles, length, delay) {
      return motion(node,angles.map(angle => ({transform:'rotate(' + angle + 'deg)'})),length,delay);
    }
    function cue(time, fn) { timers.push(setTimeout(fn,time)); }
    // Draw the ink and dust in stage-relative units so miniature and focus match.
    function burst(x,y,kind,delay) {
      const cloud = element(field,'encounter-burst ' + kind);
      cloud.style.left = x + '%';
      cloud.style.top = y + '%';
      for (let i=0;i<7;i++) {
        const fleck = element(cloud,'encounter-fleck');
        const direction = -154 + i*27;
        const distance = 2.5 + (i%3)*1.25;
        const from = 'rotate(' + direction + 'deg) translateX(.2em)';
        const to = 'rotate(' + direction + 'deg) translateX(' + distance + 'em)';
        motion(fleck,[{opacity:0,transform:from},{offset:.16,opacity:1},
          {opacity:0,transform:to}],390+i*19,delay,'ease-out');
      }
    }
    let reading;
    if (enemy) {
      reading = result.breaks ? 'Weapon broken · −' + result.damage + ' HP' :
        result.damage ? '−' + result.damage + ' HP' + (result.blocked ? ' · ' + result.blocked + ' blocked' : '') :
        result.blocked + ' blocked';
      burst(49,47,result.damage ? 'ember' : 'brass',contact);
      if (!lost) {
        // After the first exchange the defender steps in and finishes the duel.
        rotate(front,[0,-39,-50,23,16,0],570,strike);
        rotate(forearm,[0,-26,-19,12,5,0],570,strike);
        motion(figure,[{transform:'none'},{offset:.35,transform:'translateX(-2px) rotate(-5deg)'},
          {offset:.62,transform:'translateX(7px) rotate(9deg)'},{transform:'none'}],620,strike);
        const cut = element(field,'encounter-cut');
        motion(cut,[{opacity:0,transform:'rotate(-56deg) scale(.55)'},
          {offset:.35,opacity:.95},{opacity:0,transform:'rotate(28deg) scale(1.15)'}],260,1490);
        burst(66,47,'brass',1540);
        motion(opponent,[{transform:'none'},{offset:.16,transform:'translate(4%,-3%) rotate(9deg)'},
          {offset:.38,transform:'translate(9%,3%) rotate(2deg)'},
          {offset:.75,transform:fallenPose(stage,opponent,82)},
          {offset:.84,transform:fallenPose(stage,opponent,77)},
          {transform:fallenPose(stage,opponent,80)}],500,1540);
        burst(79,91,'dust',1895);
        cue(1960,() => {stage.dataset.phase = 'fallen';});
      }
    } else {
      const relic = element(opponent,'encounter-relic');
      const print = document.createElement('img');
      print.src = item.image;
      print.alt = '';
      relic.style.setProperty('--relic-size',(.48 + item.scale*.43) * 100 + '%');
      relic.append(print);
      motion(relic,[{opacity:0,transform:'translateY(12%) scale(.84)'},{offset:.35,opacity:1},
        {opacity:1,transform:'none'}],380);
      if (card.kind === 'Potion') {
        reading = result.healed ? '+' + result.healed + ' HP' : before.health === 20 ? 'Health full' : 'Healing blocked';
        motion(print,[{transform:'none'},{offset:.55,transform:'rotate(-63deg)'},{transform:'rotate(-49deg)'}],750,230);
        if (result.healed) {
          for (let i=0;i<5;i++) {
            const drop = element(field,'encounter-drop');
            motion(drop,[{opacity:0,left:'63%',top:'38%'},{offset:.2,opacity:1},
              {offset:.6,left:'50%',top:'32%'},{opacity:0,left:'34%',top:'51%'}],460,contact-400+i*58);
          }
          burst(34,53,'mint',contact);
        }
      } else {
        reading = item.name + ' equipped';
        rotate(front,[0,-27,-12,0],990,390);
        motion(print,[{transform:'none'},{offset:.56,transform:'rotate(-18deg) scale(1.05)'},
          {transform:'rotate(8deg) scale(.66)',opacity:0}],600,360);
        burst(49,51,'brass',contact);
      }
      motion(relic,[{opacity:1},{opacity:0,transform:'translateY(8%)'}],280,1240);
    }

    cue(contact,() => {
      stage.dataset.phase = 'impact';
      if (display || !enemy) Guardian.update(host,result.next.power);
      display?.read(result.next,before);
      if (display) display.caption.textContent = reading;
    });
    if (lost) {
      rotate(front,[0,16,34,39],780,strike);
      rotate(forearm,[0,9,18,28],780,strike);
      rotate(torso,[0,-11,-19,-24],680,strike);
      motion(figure,[{transform:'none'},{offset:.23,transform:'translate(1px,5px) rotate(-11deg)'},
        {offset:.48,transform:'translate(3px,10px) rotate(-17deg) scale(1,.88)'},
        {offset:.82,transform:'translate(12px,-2px) rotate(-66deg) scale(1,.87)'},
        {transform:'translate(11px,-1px) rotate(-61deg) scale(1,.87)'}],920,strike);
      burst(22,90,'dust',1990);
    } else if (won) {
      rotate(front,[0,-19,-56,-50],650,1840);
      rotate(forearm,[0,26,65,59],650,1840);
      rotate(torso,[0,-2,-4],600,1840);
      burst(36,24,'brass',2190);
    }
    if (lost || won) cue(2010,() => {
      stage.dataset.phase = status;
      if (display) display.caption.textContent = lost ? 'Defeated' : 'Dungeon cleared';
    });
    const end = motion(display ? scene : field,[{opacity:1},{offset:1-155/duration,opacity:1},{opacity:0}],duration,0,'linear');
    const finished = end.finished.then(cancel,cancel);
    let stopped = false;
    function cancel() {
      if (stopped) return;
      stopped = true;
      for (const timer of timers) clearTimeout(timer);
      fight?.cancel();
      for (const animation of animations) animation.cancel();
      opponent.querySelector('.encounter-relic')?.remove();
      field.remove();
      delete stage.dataset.encounter;
      delete stage.dataset.phase;
      if (lock) {
        surface.inert = false;
        RunLedger.pause('encounter',false);
      }
    }
    return {finished,cancel};
  }
  return {play};
})();
