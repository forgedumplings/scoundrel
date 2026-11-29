const TableMotion = (() => {
  const active = new WeakMap();
  const deals = new WeakMap();
  const symbols = {club:'♣',spade:'♠',diamond:'♦',heart:'♥',joker:'★'};
  const ease = 'cubic-bezier(.22,.63,.3,1)';
  const pace = 1.35;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const highContrast = window.matchMedia('(forced-colors: active)');
  const motionKey = 'scoundrel-web.full-motion.v1';
  const systemLimitsMotion = () => reduced.matches || highContrast.matches;
  let fullMotionOptIn = false;
  try { fullMotionOptIn = localStorage.getItem(motionKey) === 'on'; } catch { /* Storage is optional. */ }
  const compactMotion = () => systemLimitsMotion() && !fullMotionOptIn;
  const clamp = (n,min,max) => Math.max(min,Math.min(max,n));
  const at = (p,dx=0,dy=0) => ({x:p.x+dx,y:p.y+dy});
  const between = (a,b,t) => ({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
  function create(cls,parent,content) {
    const node = document.createElement('span');
    node.className = cls;
    if (content !== undefined) node.textContent = content;
    parent.append(node);
    return node;
  }
  function print(parent,suit,mark) {
    const ink = create('fx-print',parent,suit === 'joker' ? mark || symbols.joker : '');
    ink.dataset.suit = suit;
  }
  function pose(offset,point,angle=0,scale=1,opacity=1) {
    return {offset,opacity,transform:`translate(${point.x}px,${point.y}px) translate(-50%,-50%) rotate(${angle}deg) scale(${scale})`};
  }
  function move(node,frames,duration,delay=0) {
    return node.animate(frames,{duration:duration*pace,delay:delay*pace,easing:'linear',fill:'both'});
  }
  function cardCopy(source) {
    const copy = source.cloneNode(true);
    copy.removeAttribute('data-card');
    copy.removeAttribute('data-ambient-enter');
    copy.removeAttribute('aria-describedby');
    copy.removeAttribute('data-slot');
    copy.disabled = true;
    copy.tabIndex = -1;
    copy.classList.remove('is-inspected');
    return copy;
  }
  function clearDeals(root) {
    const pending = deals.get(root);
    if (!pending) return;
    for (const cancel of pending) cancel();
    deals.delete(root);
  }
  function clear(root) {
    const current = active.get(root);
    if (current) {
      clearTimeout(current.timer);
      for (const motion of current.scene.getAnimations?.({subtree:true}) || []) motion.cancel();
      current.scene.remove();
      active.delete(root);
    }
    clearDeals(root);
  }
  function prepare(root) {
    const host = root.querySelector('[data-motion-option]');
    if (!host || host.firstElementChild) return;
    const control = document.createElement('button');
    control.type = 'button';
    control.className = 'motion-choice';
    control.setAttribute('aria-label','Full motion');
    const setPreference = () => {
      const on = !compactMotion();
      root.dataset.cardMotion = on ? 'full' : 'reduced';
      host.hidden = !systemLimitsMotion();
      control.setAttribute('aria-pressed',String(on));
      control.textContent = on ? 'Full motion on' : 'Full motion off';
      control.title = on ? 'Use gentler card feedback' : 'Animate card battles, healing and deals';
    };
    host.append(control);
    control.addEventListener('click',() => {
      fullMotionOptIn = !fullMotionOptIn;
      try { localStorage.setItem(motionKey,fullMotionOptIn ? 'on' : 'off'); } catch { /* Still works for this visit. */ }
      clear(root);
      setPreference();
      if (fullMotionOptIn) deal({root,faces:root.querySelectorAll('.room-cards .playing-face:enabled')});
    });
    function systemChanged() { clear(root); setPreference(); }
    reduced.addEventListener('change',systemChanged);
    highContrast.addEventListener('change',systemChanged);
    setPreference();
  }
  function play({root,source,sourceRect,card,before,result}) {
    const layer = root && root.querySelector('.fx-layer');
    if (!layer || !sourceRect || !card || !result) return;
    clear(root);
    const bounds = layer.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const scene = create('table-fx',layer);
    scene.setAttribute('aria-hidden','true');
    const hold = {scene,timer:null};
    active.set(root,hold);
    hold.timer = setTimeout(()=>{scene.remove();if(active.get(root)===hold) active.delete(root);},2300);
    const inside = (p,padX=27,padY=27) => ({x:clamp(p.x,padX,bounds.width-padX),y:clamp(p.y,padY,bounds.height-padY)});
    const anchor = (name,fallback) => {
      const node = root.querySelector(`[data-stat="${name}"] .stat-value`);
      if (!node) return fallback;
      const box = node.getBoundingClientRect();
      return inside({x:box.left-bounds.left+box.width/2,y:box.top-bounds.top+box.height/2});
    };
    const origin = inside({x:sourceRect.left-bounds.left+sourceRect.width/2,y:sourceRect.top-bounds.top+sourceRect.height*.47});
    const hp = anchor('health',inside(at(origin,-52,-70)));
    const gear = anchor('power',inside(at(origin,50,-70)));
    const raised = inside(at(origin,0,-32));
    const label = card.suit==='joker' ? (card.face && card.face!=='JOKER' ? card.face : 'Jkr') : String(card.face ?? card.rank);
    const mark = card.symbol || symbols[card.suit] || '★';
    const stamp = label + mark;
    const strengthStamp = label === String(card.rank) ? stamp : `${stamp} · ${card.rank}`;
    function note(text,p,delay,kind='') {
      const node=create('fx-note '+kind,scene,text);
      const xpad=Math.min(node.offsetWidth/2+3,bounds.width/2);
      const target=inside(at(p,0,27),xpad,16);
      if (compactMotion() || !node.animate) {
        node.style.opacity = '1';
        node.style.transform = pose(0,target).transform;
        return;
      }
      move(node,[pose(0,at(target,0,6),0,.95,0),pose(.12,target),pose(.86,target),pose(1,at(target,0,-6),0,.98,0)],775,delay);
    }
    const power = result.next?.power ?? card.rank;
    const hpLost = before && result.next ? Math.max(0,before.health - result.next.health) : result.damage || 0;
    const damageNote = hpLost ? `−${hpLost} HP` : 'No damage';
    if (compactMotion() || !scene.animate) {
      if (card.kind==='Enemy') {
        const summary=(result.breaks ? 'Break · ' : result.blocked ? `Blocked ${result.blocked} · ` : '')+damageNote;
        note(`${strengthStamp} · ${summary}`,hp,0,result.damage?'fx-loss':'');
      } else if (card.kind==='Potion') note(result.healed ? `+${result.healed} HP` : 'No healing',hp,0,'fx-gain');
      else note(`Power ${power}`,gear,0);
      return;
    }
    const red = card.suit==='heart'||card.suit==='diamond';
    const paper = create(source ? 'fx-card-shell' : 'fx-paper'+(red?' is-red':''),scene);
    if (source) {
      // The rules can now remove/refill the slot. The selected card keeps its
      // original artwork and dimensions for the entire lift-off animation.
      paper.style.width = sourceRect.width+'px';
      paper.style.height = sourceRect.height+'px';
      paper.append(cardCopy(source));
    } else {
      create('fx-corner',paper,stamp);print(paper,card.suit,mark);create('fx-corner flip',paper,stamp);
    }
    const center = {x:sourceRect.left-bounds.left+sourceRect.width/2,y:sourceRect.top-bounds.top+sourceRect.height/2};
    move(paper,[pose(0,center),pose(.22,at(center,-2,-11),-4,1.045),pose(.53,at(center,-4,-15),-7,.93,.9),pose(1,at(center,0,-21),-11,.68,0)],520);
    const actor=create('fx-actor',scene);print(actor,card.suit,mark);create('fx-seal',actor,strengthStamp);
    const effect = (cls) => create(cls,scene);
    function steel(cls) {const token=effect('fx-steel '+cls);print(token,'diamond');return token;}
    function trace(place,angle,width,delay) {
      const line=effect('fx-trace');line.style.width=width+'px';
      move(line,[pose(0,place,angle,.18,0),pose(.22,place,angle,.86,.85),pose(1,at(place,4,2),angle,1.1,0)],160,delay);
    }
    function impact(place,kind,delay) {
      const ring = effect('fx-impact '+kind);
      move(ring,[pose(0,place,0,.34,0),pose(.17,place,0,.68,.98),pose(.48,place,0,1.05,.92),pose(1,place,0,1.48,0)],335,delay);
    }
    if (card.kind==='Enemy') {
      const guard = Boolean(result.breaks || result.blocked>0);
      const meet = guard ? gear : hp;
      const direction = meet.x < raised.x ? -1 : 1;
      const weight = clamp((card.rank-2)/13,0,1);
      const reach = 1 + .29*weight;
      const start = pose(0,origin,0,.52,0);
      const recoil = pose(1,inside(at(meet,-direction*(15+weight*11),12)),-direction*18,.65,0);
      // Each pose reaches the same collision beat so the weapon and health cues stay in sync.
      let attack;
      if (card.suit==='club') {
        const dodge=inside(at(raised,-direction*(18+18*weight),6));
        const spring=inside(at(dodge,-direction*5,6));
        const thrust=inside(at(between(dodge,meet,.69),direction*12,2));
        attack=[start,pose(.13,raised,-direction*9,.94),pose(.25,dodge,-direction*21,reach),pose(.43,spring,-direction*25,reach),pose(.57,thrust,direction*12,.98*reach),pose(.70,at(meet,-direction*5,2),direction*23,.9*reach),pose(.73,meet,direction*24,.92*reach),recoil];
      } else if (card.suit==='spade') {
        const shoulder=inside(at(between(raised,meet,.31),-direction*(7+15*weight),-23));
        const crest=inside(at(meet,-direction*(18+18*weight),-30-17*weight));
        attack=[start,pose(.18,raised,-direction*5,1.01),pose(.37,shoulder,-direction*23,reach),pose(.53,crest,-direction*37,1.05*reach),pose(.60,at(crest,0,-2),-direction*40,1.05*reach),pose(.73,meet,direction*29,.98*reach),pose(.8,inside(at(meet,4,5)),direction*34,.92*reach),recoil];
      } else {
        const fold=inside(at(raised,-direction*34,4));
        const apex=inside(at(between(raised,meet,.57),direction*39,-48));
        attack=[start,pose(.17,fold,-direction*30,1.16),pose(.34,at(fold,0,-5),-direction*43,1.33),pose(.53,apex,direction*24,1.42),pose(.63,at(apex,0,-3),direction*35,1.36),pose(.73,meet,-direction*15,1.24),recoil];
      }
      move(actor,attack,685,42);
      impact(meet,guard && !result.breaks ? 'fx-parry' : 'fx-hit',500);
      if (guard && hpLost) impact(hp,'fx-hit',765);
      if (guard) {
        const blade=steel('');
        const parry = result.breaks
          ? [pose(0,at(gear,8,15),-47,.68,0),pose(.38,at(gear,5,2),-28,.94),pose(.72,gear,24,1.04),pose(1,at(gear,2,2),12,.99,0)]
          : [pose(0,at(gear,8,15),-47,.68,0),pose(.28,at(gear,5,2),-28,.94),pose(.52,gear,24,1.04),pose(.71,at(gear,2,2),12,.99,.76),pose(1,at(gear,7,9),-11,.72,0)];
        move(blade,parry,result.breaks?320:470,278);
        // The parrying blade is replaced by two complementary pieces at impact.
        if (result.breaks) {
          for (const [cls,dx,dy,angle] of [['fx-cut-a',-20,-13,-42],['fx-cut-b',22,17,49]]) {
            const shard=steel(cls);
            move(shard,[pose(0,gear,15,1),pose(.58,inside(at(gear,dx,dy)),angle,.88),pose(1,inside(at(gear,dx*1.45,dy+19)),angle*1.4,.73,0)],340,548);
          }
          note('Weapon broke',gear,480,'fx-loss');
        } else {
          note(`Blocked ${result.blocked}`,gear,480);
        }
        trace(at(gear,2,-6),-25,34,485);
      }
      if (result.damage>0 && guard) {
        const path=bounds.width < 500 && Math.abs(hp.x-gear.x)<30 ? -7 : 1;
        const span=effect('fx-trace');span.style.width='24px';
        const mid=inside(at(between(gear,hp,.52),path*3,-12));
        const angle=Math.atan2(hp.y-gear.y,hp.x-gear.x)*180/Math.PI;
        move(span,[pose(0,gear,angle,.35,0),pose(.18,between(gear,mid,.35),angle,.77),pose(.55,mid,angle,1),pose(.88,hp,angle,.62),pose(1,hp,angle,.25,0)],252,553);
      }
      if (result.damage>0) note(damageNote,hp,guard?770:508,'fx-loss');
      else if (!guard) note('No damage',hp,508);
    } else if (card.kind==='Potion') {
      const pour=inside(at(hp,38,-20)), middle=inside(at(between(raised,pour,.57),0,-18));
      move(actor,[pose(0,origin,0,.52,0),pose(.16,raised,8,.99),pose(.41,middle,-6,1.01),pose(.55,pour,-20,1),pose(.69,pour,-68,1.02),pose(.84,pour,-64,1.02),pose(1,at(pour,3,-4),-17,.75,0)],827,35);
      if (result.healed>0) {
        const spout=inside(at(pour,-15,-3),6,6);
        for(let i=0;i<3;i++) {
          const drop=effect('fx-drop'),middle=between(spout,hp,.53);
          move(drop,[pose(0,spout,-35,.4,0),pose(.2,between(spout,middle,.5),-28,.8),pose(.62,middle,-10,1),pose(1,hp,0,.55,0)],200,554+49*i);
        }
        impact(hp,'fx-mend',705);
      }
      note(result.healed>0 ? `+${result.healed} HP` : 'No healing',hp,705,'fx-gain');
    } else {
      const arc=inside(at(between(raised,gear,.6),16,-21));
      move(actor,[pose(0,origin,-40,.5,0),pose(.19,raised,-29,.98),pose(.38,at(raised,3,-4),-12,1.07),pose(.59,arc,17,1.05),pose(.76,gear,0,1.02),pose(.9,gear,0,.96),pose(1,gear,0,.82,0)],790,30);
      for(const tilt of [-18,18]) {
        const band=effect('fx-bind');
        move(band,[pose(0,at(gear,0,5),tilt,1.28,0),pose(.35,at(gear,0,4),tilt,.95,.92),pose(.65,at(gear,0,2),tilt,.78,.8),pose(1,gear,tilt,.58,0)],252,554);
      }
      impact(gear,'fx-parry',612);
      note(`Power ${power}`,gear,650);
    }
  }
  function deal({root,faces,skipped=false}) {
    if (!root || !faces || !Element.prototype.animate || compactMotion()) return;
    if (skipped) clear(root);
    else clearDeals(root);
    const layer = root.querySelector('.fx-layer');
    if (!layer) return;
    const bounds = layer.getBoundingClientRect();
    const deck = root.querySelector('.mini-deck')?.getBoundingClientRect();
    const start = deck ? {x:deck.left+deck.width/2-bounds.left,y:deck.top+deck.height/2-bounds.top} : {x:bounds.width*.25,y:bounds.height*.2};
    const pending = new Set();
    deals.set(root,pending);
    let i=0;
    for (const face of faces) {
      if (!face || !face.animate || !root.contains(face)) continue;
      const box=face.getBoundingClientRect();
      const end={x:box.left+box.width/2-bounds.left,y:box.top+box.height/2-bounds.top};
      // Move a print of the card so fingers and keyboard focus always find
      // the live button at its final position, even halfway through a deal.
      const shell=create('fx-deal-shell',layer);
      shell.style.width=box.width+'px';
      shell.style.height=box.height+'px';
      const copy=cardCopy(face);
      copy.removeAttribute('data-threat');
      shell.append(copy);
      const options={duration:520,delay:i++*65,easing:ease,fill:'both'};
      const motion=shell.animate([
        pose(0,start,-13,.12,0),pose(.25,between(start,end,.33),-9,.4),
        pose(.82,at(end,0,2),1.5,1.015),pose(1,end)
      ],options);
      const reveal=face.animate([{opacity:0},{offset:.9,opacity:0},{opacity:1}],options);
      const finish=()=>{
        motion.onfinish=null;
        motion.cancel();
        reveal.cancel();
        shell.remove();
        pending.delete(finish);
      };
      pending.add(finish);
      motion.onfinish=finish;
    }
  }
  return {play,deal,clear,prepare};
})();
