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

  function play({root,source,card,before,result,status,large,duel,read}) {
    const enemy = EnemyArt.get(card);
    const item = ItemArt.get(card);
    const lost = status === 'lost', won = status === 'won';
    const board = large ? root.querySelector('.encounter-board') : null;
    const host = board?.querySelector('.encounter-cast') || root.querySelector('.stat[data-stat="power"]');
    const caption = board?.querySelector('.encounter-caption');
    if (board) {
      const name = (enemy || item).name;
      board.querySelector('.encounter-name').textContent = card.face + ' ' + card.symbol + '   ' + name;
      board.dataset.playing = card.suit;
    }
    const stage = host.querySelector('.guardian-stage');
    const surface = root.querySelector(lost || won ? '.table-content' : '.room-cards');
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
    if (board) read(before);
    if (board) Guardian.update(host,enemy ? result.next.power : before.power);
    const fight = enemy ? duel(host,source,card,enemy,before,result,strike) : null;
    const lead = stage.querySelector('.guardian-lead-leg');
    const rear = stage.querySelector('.guardian-rear-leg');
    const cloak = stage.querySelector('.guardian-cloak');
    const offhand = stage.querySelector('.guardian-offhand');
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
    function arm(poses,length,delay) {
      animations.push(...Guardian.arm(host,poses,length,delay,start));
    }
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
        const armed=result.next.power>0;
        const ready=Guardian.ready;
        arm(armed ? [[0,...ready],[.25,12,2,-142],[.42,13,-2,-151],
          [.56,23,-2,-107],[.69,26,4,-74],[.83,23,11,-68],[1,...ready]] :
          [[0,...ready],[.22,10,9,-106],[.38,10,8,-107],[.54,26,3,-86],
          [.64,26.5,3,-80],[.78,17,6,-98],[1,...ready]],640,strike);
        motion(torso,[{transform:'none'},{offset:.32,transform:'translate(-1px,1px) rotate(-7deg)'},
          {offset:.63,transform:'translate(2px,1px) rotate(10deg)'},{transform:'none'}],650,strike);
        motion(lead,[{transform:'none'},{offset:.32,transform:'scaleY(.97)'},
          {offset:.62,transform:'translateX(3px) rotate(-3deg)'},{transform:'none'}],680,strike);
        motion(rear,[{transform:'none'},{offset:.54,transform:'skewX(-5deg) scaleY(.97)'},{transform:'none'}],600,strike);
        rotate(cloak,[0,-2,-1,5,2,-1,0],760,strike);
        rotate(offhand,[0,-9,-7,6,2,0],660,strike);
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
          rotate(offhand,[0,-5,-17,-12,0],800,560);
          arm([[0,...Guardian.ready],[.28,18,15,-79],[.56,13,10,-100],[.8,14,8,-104],[1,...Guardian.ready]],1150,440);
          motion(torso,[{transform:'none'},{offset:.38,transform:'translateY(1px) rotate(3deg)'},
            {offset:.69,transform:'translateY(-.6px) rotate(-4deg)'},{transform:'none'}],1050,490);
          for (let i=0;i<5;i++) {
            const drop = element(field,'encounter-drop');
            motion(drop,[{opacity:0,left:'63%',top:'38%'},{offset:.2,opacity:1},
              {offset:.6,left:'50%',top:'32%'},{opacity:0,left:'34%',top:'51%'}],460,contact-400+i*58);
          }
          burst(34,53,'mint',contact);
        }
      } else {
        reading = item.name + ' equipped';
        arm([[0,...Guardian.ready],[.3,21,9,-90],[.58,20,4,-113],[.78,15,4,-126],[1,...Guardian.ready]],990,390);
        motion(print,[{transform:'none'},{offset:.56,transform:'rotate(-18deg) scale(1.05)'},
          {transform:'rotate(8deg) scale(.66)',opacity:0}],600,360);
        burst(49,51,'brass',contact);
      }
      motion(relic,[{opacity:1},{opacity:0,transform:'translateY(8%)'}],280,1240);
    }

    cue(contact,() => {
      stage.dataset.phase = 'impact';
      if (board || !enemy) Guardian.update(host,result.next.power);
      if (board) {
        read(result.next);
        for (const key of ['health','power','limit']) {
          if (result.next[key]===before[key]) continue;
          const el=root.querySelector('[data-stat="'+key+'"] .stat-value');
          const gain=key==='limit' ? result.next.power && result.next.limit===null : result.next[key]>before[key];
          motion(el,[{color:gain ? '#b5f0b6' : '#ffab9c'},{offset:.7,color:gain ? '#b5f0b6' : '#ffab9c'},
            {color:getComputedStyle(el).color}],620,contact);
        }
      }
      if (caption) caption.textContent = reading;
    });
    if (lost) {
      stage.setAttribute('data-falling','');
      arm([[0,...Guardian.ready],[.24,11,8,-112],[.54,17,17,-65],[.77,22,12,-67],[1,15,12,-79]],860,strike);
      rotate(torso,[0,-6,5,13,15],840,strike);
      rotate(offhand,[0,-12,-14,-6],770,strike);
      rotate(cloak,[0,3,-8,-5,1],920,strike);
      rotate(lead,[0,6,17,24,26],820,strike);
      rotate(rear,[0,-4,-10,-20,-23],860,strike);
      motion(figure,[{transform:'none'},{offset:.22,transform:'translate(-1px,4px) rotate(-7deg)'},
        {offset:.49,transform:'translate(1px,11px) rotate(23deg) scale(1,.94)'},
        {offset:.82,transform:'translate(4px,23px) rotate(80deg) scale(1,.88)'},
        {offset:.89,transform:'translate(4px,21px) rotate(75deg) scale(1,.91)'},
        {transform:'translate(5px,23px) rotate(78deg) scale(1,.88)'}],920,strike);
      burst(39,91,'dust',1990);
    } else if (won) {
      arm([[0,...Guardian.ready],[.32,18,4,-108],[.76,18,-7,-114],[1,18,-5,-106]],650,1840);
      rotate(torso,[0,-2,-4],600,1840);
      burst(36,24,'brass',2190);
    }
    if (lost || won) cue(2010,() => {
      stage.dataset.phase = status;
      if (caption) caption.textContent = lost ? 'Defeated' : 'Dungeon cleared';
    });
    const end = motion(field,[{opacity:1},{offset:1-155/duration,opacity:1},{opacity:0}],duration,0,'linear');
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
      if (board) {
        delete board.dataset.playing;
        board.querySelector('.encounter-name').textContent = '';
        caption.textContent = '';
        read(result.next);
      }
      delete stage.dataset.encounter;
      delete stage.dataset.phase;
      stage.removeAttribute('data-falling');
      if (lock) {
        surface.inert = false;
        RunLedger.pause('encounter',false);
      }
    }
    return {finished,cancel};
  }
  return {play};
})();
