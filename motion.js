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
  function printItem(parent,item) {
    parent.style.setProperty('--fx-item-scale',item.scale);
    const image=document.createElement('img');
    image.className='fx-item-print';
    image.alt='';
    image.src=item.image;
    parent.append(image);
  }
  function pose(offset,point,angle=0,scale=1,opacity=1) {
    return {offset,opacity,transform:`translate(${point.x}px,${point.y}px) translate(-50%,-50%) rotate(${angle}deg) scale(${scale})`};
  }
  function move(node,frames,duration,delay=0) {
    return node.animate(frames,{duration:duration*pace,delay:delay*pace,easing:'linear',fill:'both'});
  }
  // All attacks meet the guard or health readout on this beat. The guard,
  // broken blade and result labels belong to the same exchange as the fighter.
  const strikeBeat = 660;
  function attackEnemy({actor,scene,card,enemy,origin,target,inside}) {
    const style = enemy?.style || 'blade';
    const weapon = (enemy?.weapon || '').toLowerCase();
    const weight = (card.rank - 2) / 13;
    const direction = target.x < origin.x ? -1 : 1;
    const contact = inside(at(target,-direction*18,10));
    const stance = inside(at(origin,0,-22));
    const back = inside(at(stance,-direction*(15+weight*14),8));
    const approach = between(stance,contact,.63);
    const high = inside(at(approach,0,-40-weight*16));
    const dash = inside(at(contact,-direction*48,9));
    const size = .94 + weight*.18;
    const emergence = pose(0,origin,0,.68,0);
    const ready = pose(.14,stance,-direction*5,size);
    const recoil = pose(1,inside(at(contact,-direction*22,12)),direction*-12,.86,0);
    const ranged = style==='bow' || style==='magic' || weapon.includes('throwing');
    scene.dataset.attackStyle = style;
    scene.dataset.suit = card.suit;

    let poses;
    if (ranged) {
      const firing = inside(at(stance,direction*5,-4));
      const brace = inside(at(back,-direction*4,style==='magic'?-14:5));
      const angle = Math.atan2(target.y-stance.y,Math.abs(target.x-stance.x))*180/Math.PI;
      const aim = direction*clamp(angle,-28,22);
      poses=[emergence,ready,pose(.34,brace,aim-direction*6,1.05*size),
        pose(.44,brace,aim-direction*8,1.07*size),pose(.50,firing,aim,1.12*size),
        pose(.58,inside(at(firing,-direction*10,3)),aim-direction*9,.98*size),
        pose(.77,firing,aim,size),pose(1,stance,0,.86,0)];
    } else if (style==='axe' || style==='impact') {
      const crouch = inside(at(back,0,14));
      const apex = inside(at(contact,-direction*(38+weight*15),-57-weight*15));
      const tilt = style==='axe' ? 35 : 15;
      poses=[emergence,ready,pose(.25,crouch,-direction*tilt,1.10*size),
        pose(.43,high,-direction*tilt,1.13*size),pose(.56,apex,-direction*(tilt+6),1.15*size),
        pose(.60,apex,-direction*(tilt+6),1.15*size),pose(.66,contact,direction*tilt,1.14*size),
        pose(.73,contact,direction*tilt,1.14*size),recoil];
    } else if (style==='dagger') {
      const sideStep = inside(at(dash, direction*12,-28));
      poses=[emergence,ready,pose(.33,back,-direction*20,.93*size),
        pose(.41,back,-direction*23,.93*size),pose(.51,contact,direction*18,size),
        pose(.57,sideStep,-direction*14,1.05*size),pose(.66,contact,direction*24,1.10*size),
        pose(.70,contact,direction*22,1.10*size),recoil];
    } else if (style==='polearm') {
      const lowered = inside(at(back,-direction*10,9));
      poses=[emergence,ready,pose(.34,lowered,-direction*19,1.08*size),
        pose(.48,lowered,-direction*21,1.10*size),pose(.58,approach,direction*8,1.07*size),
        pose(.66,contact,direction*18,1.12*size),pose(.75,contact,direction*16,1.11*size),recoil];
    } else {
      const slashStart = inside(at(approach,-direction*15,-32));
      poses=[emergence,ready,pose(.31,back,-direction*20,1.06*size),
        pose(.47,slashStart,-direction*31,1.16*size),pose(.56,slashStart,-direction*34,1.16*size),
        pose(.66,contact,direction*30,1.14*size),pose(.73,contact,direction*27,1.12*size),recoil];
    }
    move(actor,poses,1000);
    const figure = actor.querySelector('.fx-fighter-print');
    if (figure) {
      // The deck's fighters are illustrated facing left. Reflect only the art
      // when the target is on the right; the rank seal stays readable.
      if (direction>0) figure.style.scale='-1 1';
      // Keeping the feet planted inside the moving figure makes the draw,
      // crouch or thrust visible even if the stat sits close to the card.
      const heavy = style==='impact' || style==='axe';
      const load = ranged ? 'scale(.90,1.05)' : heavy ? 'scale(1.14,.81)' : 'scale(1.08,.91)';
      const spring = ranged ? 'scale(1.11,.96)' : heavy ? 'scale(.89,1.15)' : 'scale(1.14,.92)';
      figure.animate([
        {offset:0,transform:'none'}, {offset:.19,transform:'none'},
        {offset:.39,transform:load}, {offset:.44,transform:load},
        {offset:ranged ? .5 : .56,transform:spring},
        {offset:.67,transform:heavy ? 'scale(1.16,.83)' : 'none'},
        {offset:.79,transform:'none'}, {offset:1,transform:'none'}
      ],{duration:1000*pace,fill:'both',easing:'linear'});
    }

    function pathMark(className,from,to,width,delay,duration) {
      const mark = create(className,scene);
      mark.style.width = width+'px';
      const angle = Math.atan2(to.y-from.y,to.x-from.x)*180/Math.PI;
      move(mark,[pose(0,from,angle,.55,0),pose(.14,between(from,to,.11),angle,.87),
        pose(.78,between(from,to,.86),angle,1.07),pose(.93,to,angle,1.02),
        pose(1,to,angle,.88,0)],duration,delay);
    }
    function sweep(point,angle,width,delay,short=false) {
      const stroke = create('fx-sweep'+(short?' fx-short-sweep':''),scene);
      stroke.style.width = width+'px';
      move(stroke,[pose(0,point,angle-direction*48,.48,0),
        pose(.22,point,angle-direction*23,.82,.9),pose(.55,point,angle,1.08),
        pose(1,at(point,direction*7,4),angle+direction*13,1.16,0)],235,delay);
    }
    const swingWidth = clamp(90+weight*35,84,125);
    if (ranged) {
      const launch = inside(at(stance,direction*actor.offsetWidth*.3,-actor.offsetHeight*.13));
      let projectile = 'arrow';
      if (weapon.includes('sling')) projectile='stone';
      else if (weapon.includes('crossbow')) projectile='bolt';
      else if (style==='magic') projectile='spell';
      else if (style==='dagger') projectile='knife';
      const length = {arrow:78,bolt:59,stone:23,spell:51,knife:49}[projectile];
      pathMark('fx-missile fx-'+projectile,launch,target,length,470,193);
      if (projectile==='knife') {
        pathMark('fx-missile fx-knife',inside(at(launch,0,10)),inside(at(target,4,5)),40,538,176);
      }
      if (projectile==='spell') {
        const spell = create('fx-sigil',scene);
        move(spell,[pose(0,launch,-50,.24,0),pose(.4,launch,-20,.8,.85),
          pose(.82,launch,35,1.12),pose(1,launch,50,1.29,0)],360,140);
      }
    } else if (style==='blade' || style==='axe') {
      sweep(target,direction*(style==='axe' ? -62 : -26),swingWidth,strikeBeat-100);
      if (weapon.includes('twin')) sweep(at(target,0,-7),direction*143,swingWidth*.83,strikeBeat+24,true);
      if (weapon.includes('rapier')) pathMark('fx-thrust',dash,target,70,strikeBeat-125,145);
    } else if (style==='dagger') {
      sweep(target,direction*-43,65,465,true);
      sweep(at(target,direction*8,-3),direction*132,82,strikeBeat-45,true);
    } else if (style==='polearm') {
      pathMark('fx-thrust',dash,target,91+weight*22,strikeBeat-150,178);
      if (weapon.includes('glaive')) sweep(target,direction*32,swingWidth*.90,strikeBeat+18,true);
    } else {
      if (weapon.includes('flail')) {
        const chain=create('fx-flail-chain',scene);
        move(chain,[pose(0,high,-direction*95,.7,0),pose(.15,high,-direction*80,.86),
          pose(.48,high,direction*62,1.05),pose(.74,target,direction*119,1.12),
          pose(1,target,direction*128,.8,0)],420,strikeBeat-310);
      }
      const shock = create('fx-ground-wave',scene);
      move(shock,[pose(0,target,0,.2,0),pose(.19,target,0,.58,.95),pose(.61,target,0,1.04),
        pose(1,at(target,0,4),0,1.45,0)],310,strikeBeat-6);
    }
    // Ink splinters fly away from the contact. Their angles are deterministic
    // for a card, so testing the same move feels like the ensuing real fight.
    const sparks = style==='impact' || style==='axe' ? 8 : 5;
    for (let i=0;i<sparks;i++) {
      const spark = create('fx-spark',scene);
      const angle = (360*i/sparks + card.rank*9 + (card.suit==='club'?20:0))*Math.PI/180;
      const radius = 29 + weight*15 + (i%3)*5;
      const end = at(target,Math.cos(angle)*radius,Math.sin(angle)*radius);
      const rotation = angle*180/Math.PI;
      move(spark,[pose(0,target,rotation,.16,0),pose(.17,between(target,end,.31),rotation,.86),
        pose(.57,between(target,end,.8),rotation,1.06),pose(1,end,rotation,.4,0)],255,strikeBeat);
    }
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
    if (card.kind==='Enemy' && source) {
      hold.attackSlot=source.dataset.slot;
      hold.slotReadyAt=performance.now()+1000*pace;
    }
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
    const enemy = card.kind==='Enemy' && typeof EnemyArt!=='undefined' ? EnemyArt.get(card) : null;
    const item = typeof ItemArt!=='undefined' ? ItemArt.get(card) : null;
    const actor=create('fx-actor',scene);
    if (enemy?.image) {
      actor.classList.add('fx-fighter');
      const figure=document.createElement('img');
      figure.className='fx-fighter-print';
      figure.alt='';
      figure.src=enemy.image;
      actor.append(figure);
    } else if (item) {
      actor.classList.add('fx-item');
      printItem(actor,item);
    } else {
      print(actor,card.suit,mark);
    }
    create('fx-seal',actor,strengthStamp);
    const effect = (cls) => create(cls,scene);
    function steel(cls,weapon) {
      const token=effect('fx-steel '+cls);
      if (weapon) {
        token.classList.add('fx-equipped-weapon');
        printItem(token,weapon);
      } else print(token,'diamond');
      return token;
    }
    function trace(place,angle,width,delay) {
      const line=effect('fx-trace');line.style.width=width+'px';
      move(line,[pose(0,place,angle,.18,0),pose(.22,place,angle,.86,.85),pose(1,at(place,4,2),angle,1.1,0)],160,delay);
    }
    function impact(place,kind,delay,size=1) {
      const ring = effect('fx-impact '+kind);
      move(ring,[pose(0,place,0,.34*size,0),pose(.17,place,0,.68*size,.98),pose(.48,place,0,1.05*size,.92),pose(1,place,0,1.48*size,0)],335,delay);
    }
    if (card.kind==='Enemy') {
      const guard = Boolean(result.breaks || result.blocked>0);
      const meet = guard ? gear : hp;
      attackEnemy({actor,scene,card,enemy,origin,target:meet,inside});
      impact(meet,guard && !result.breaks ? 'fx-parry' : 'fx-hit',strikeBeat);
      if (guard && hpLost) impact(hp,'fx-hit',strikeBeat+220);
      if (guard) {
        const weapon=typeof ItemArt!=='undefined' ? ItemArt.weapon(before.power) : null;
        const blade=steel('',weapon);
        const parry = result.breaks
          ? [pose(0,at(gear,8,15),-47,.68,0),pose(.38,at(gear,5,2),-28,.94),pose(.72,gear,24,1.04),pose(1,at(gear,2,2),12,.99,0)]
          : [pose(0,at(gear,8,15),-47,.68,0),pose(.28,at(gear,5,2),-28,.94),pose(.52,gear,24,1.04),pose(.71,at(gear,2,2),12,.99,.76),pose(1,at(gear,7,9),-11,.72,0)];
        move(blade,parry,result.breaks?320:470,strikeBeat-215);
        // The parrying blade is replaced by two complementary pieces at impact.
        if (result.breaks) {
          for (const [cls,dx,dy,angle] of [['fx-cut-a',-20,-13,-42],['fx-cut-b',22,17,49]]) {
            const shard=steel(cls,weapon);
            move(shard,[pose(0,gear,15,1,0),pose(.02,gear,15),pose(.58,inside(at(gear,dx,dy)),angle,.88),pose(1,inside(at(gear,dx*1.45,dy+19)),angle*1.4,.73,0)],340,strikeBeat+28);
          }
          note('Weapon broke',gear,strikeBeat+32,'fx-loss');
        } else {
          note(`Blocked ${result.blocked}`,gear,strikeBeat+32);
        }
        trace(at(gear,2,-6),-25,48,strikeBeat-12);
      }
      if (result.damage>0 && guard) {
        const path=bounds.width < 500 && Math.abs(hp.x-gear.x)<30 ? -7 : 1;
        const span=effect('fx-trace');span.style.width='24px';
        const mid=inside(at(between(gear,hp,.52),path*3,-12));
        const angle=Math.atan2(hp.y-gear.y,hp.x-gear.x)*180/Math.PI;
        move(span,[pose(0,gear,angle,.35,0),pose(.18,between(gear,mid,.35),angle,.77),pose(.55,mid,angle,1),pose(.88,hp,angle,.62),pose(1,hp,angle,.25,0)],240,strikeBeat+34);
      }
      if (result.damage>0) note(damageNote,hp,strikeBeat+(guard?238:38),'fx-loss');
      else if (!guard) note('No damage',hp,strikeBeat+38);
    } else if (card.kind==='Potion') {
      if (!result.healed) {
        actor.classList.add('fx-dry');
        const stop=inside(at(between(raised,hp,.70),0,-8));
        move(actor,[pose(0,origin,0,.58,0),pose(.22,raised,3,.98),pose(.54,stop,-12),
          pose(.74,stop,-6,.93,.66),pose(1,at(stop,0,6),0,.80,0)],620,25);
        note('No healing',hp,360);
        return;
      }
      const life=result.healed/11;
      let healingBeat;
      if (card.rank===2) {
        const crest=inside(at(between(raised,hp,.61),0,-35));
        move(actor,[pose(0,origin,0,.6,0),pose(.2,raised,0,1),pose(.54,crest,4,.94),
          pose(.77,hp,0,.82),pose(.84,hp,0,1.08,.76),pose(1,hp,0,.35,0)],575,28);
        healingBeat=465;
      } else {
        const duration=720+(card.rank-3)*23;
        const size=actor.offsetHeight;
        const pour=inside(at(hp,size*.43+8,-30));
        const crest=inside(at(between(raised,pour,.56),0,-22));
        move(actor,[pose(0,origin,0,.55,0),pose(.16,raised,8,.99),pose(.40,crest,-6,1.01),
          pose(.53,pour,-16),pose(.64,pour,-74,1.02),pose(.84,pour,-72,1.02),pose(1,at(pour,3,-4),-17,.8,0)],duration,28);
        const spout=inside(at(pour,-size*.38,-size*.11),6,6);
        const drops=Math.ceil(result.healed/2);
        for (let i=0;i<drops;i++) {
          const drop=effect('fx-drop');
          const curve=between(spout,hp,.47);
          const dropSize=.66+life*.48;
          move(drop,[pose(0,spout,-26,.3,0),pose(.22,between(spout,curve,.6),-18,.8*dropSize),
            pose(.64,curve,-8,dropSize),pose(1,hp,0,.5,0)],155,28+duration*.61+i*31);
        }
        healingBeat=28+duration*.61+145;
      }
      impact(hp,'fx-mend',healingBeat,.52+life*.83);
      note(`+${result.healed} HP`,hp,healingBeat+16,'fx-gain');
    } else {
      const weight=(card.rank-2)/12;
      const duration=550+weight*375;
      const lift=inside(at(raised,0,-weight*20));
      const arc=inside(at(between(lift,gear,.58),12+weight*25,-14-weight*23));
      const socket=inside(at(gear,0,4+weight*6));
      move(actor,[pose(0,origin,-18-42*weight,.6,0),pose(.19,lift,-12-27*weight,.97),
        pose(.34,lift,-6-35*weight,1.04),pose(.57,arc,13+weight*22,1.08),
        pose(.74,socket,2+weight*7,1.03),pose(.84,gear,-4*weight,1),pose(.90,gear,0,.98),
        pose(1,gear,0,.85,0)],duration,25);
      const equipBeat=25+duration*.74;
      for(const tilt of [-18,18]) {
        const band=effect('fx-bind');
        band.style.width=(28+weight*43)+'px';
        move(band,[pose(0,at(gear,0,5),tilt,1.28,0),pose(.35,at(gear,0,4),tilt,.95,.92),pose(.65,at(gear,0,2),tilt,.78,.8),pose(1,gear,tilt,.58,0)],252,equipBeat-44);
      }
      impact(gear,'fx-parry',equipBeat,.47+weight*.93);
      note(`Power ${power}`,gear,equipBeat+32);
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
    const previousAttack = active.get(root);
    let i=0;
    for (const face of faces) {
      if (!face || !face.animate || !root.contains(face)) continue;
      const box=face.getBoundingClientRect();
      const end={x:box.left+box.width/2-bounds.left,y:box.top+box.height/2-bounds.top};
      const slot=face.parentElement;
      const waiting=previousAttack?.attackSlot===face.dataset.slot;
      const delay=waiting ? Math.max(0,previousAttack.slotReadyAt-performance.now()) : i++*65;
      let revealTimer;
      function uncoverSlot() {
        if (!waiting) return;
        clearTimeout(revealTimer);
        slot.inert=false;
        slot.classList.remove('fx-awaiting-strike');
      }
      if (waiting) {
        // An archer can still be firing from this slot during the refill.
        // Keep its replacement out of both the scene and the tab order.
        if (document.activeElement===face) {
          const next=[...root.querySelectorAll('.room-cards .playing-face:enabled')].find(other=>other!==face);
          next?.focus({preventScroll:true});
        }
        slot.inert=true;
        slot.classList.add('fx-awaiting-strike');
        revealTimer=setTimeout(uncoverSlot,delay);
      }
      // The other choices stay legible at their destinations during the deal.
      const shell=create('fx-deal-shell',layer);
      shell.style.width=box.width+'px';
      shell.style.height=box.height+'px';
      const copy=cardCopy(face);
      copy.removeAttribute('data-threat');
      shell.append(copy);
      const options={duration:520,delay,easing:ease,fill:'both'};
      const motion=shell.animate([
        pose(0,start,-13,.12,0),pose(.25,between(start,end,.33),-9,.4),
        pose(.82,at(end,0,2),1.5,1.015),pose(1,end)
      ],options);
      const reveal=face.animate([{opacity:.60},{offset:.82,opacity:.64},{opacity:1}],options);
      const finish=()=>{
        uncoverSlot();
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
