(() => {
  'use strict';
  const combat = window.BrazierCombat;
  const rig = window.BrazierRig;
  const {ease,pulse} = combat;
  const tau = Math.PI*2;
  const directory = new URL('assets/arena/',document.currentScript.src);
  function load(name) {
    const image = new Image();
    image.src = new URL(name,directory).href;
    return image;
  }
  const gear = load('relics.webp'), accents = load('accents.webp');
  const artReady = Promise.all([rig.ready,gear.decode(),accents.decode()]);
  const defaults = {enemy:'rattle',weapon:0,embers:0,room:1,chapter:0};
  const audience = [
    [-.27,.48,.50,1],[.23,.43,.47,2],[.34,.52,.55,1],[-.45,.53,.56,1],
    [.08,.52,.55,1],[.47,.44,.46,2],[-.30,.64,.64,1],[.33,.69,.67,1],
    [-.08,.44,.46,2],[.46,.68,.65,1],[-.49,.56,.55,3],[.32,.42,.43,1],
    [-.21,.57,.60,1],[.46,.55,.56,2]
  ];
  function cell(ctx,image,n,x,y,w,h) {
    ctx.drawImage(image,(n%2)*224+2,Math.floor(n/2)*224+2,220,220,x,y,w,h);
  }
  function glowTexture(center,edge) {
    const tile = document.createElement('canvas');
    tile.width = tile.height = 80;
    const paint = tile.getContext('2d');
    const gradient = paint.createRadialGradient(40,40,0,40,40,40);
    gradient.addColorStop(0,center);
    gradient.addColorStop(1,edge);
    paint.fillStyle = gradient;
    paint.fillRect(0,0,80,80);
    return tile;
  }
  const shadow = glowTexture('rgba(3,8,8,.82)','rgba(3,8,8,0)');
  const light = glowTexture('rgba(255,132,34,.52)','rgba(255,105,20,0)');
  function spill(ctx,texture,x,y,rx,ry) {
    ctx.drawImage(texture,x-rx,y-ry,rx*2,ry*2);
  }
  function brazier(ctx,x,y,size,clock,charge) {
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(size,size);
    spill(ctx,shadow,0,0,24,6);
    spill(ctx,light,1,2,46+charge*3,12+charge*2);
    cell(ctx,gear,0,-18,-34,36,35);
    const sway = Math.sin(clock*4.3);
    const height = (24+2.4*Math.sin(clock*7.3)+1.8*Math.cos(clock*4.9))*(1+charge*.15);
    spill(ctx,light,0,-34,22,25);
    ctx.translate(0,-26);
    ctx.transform(1,0,.08*sway,1,0,0);
    cell(ctx,accents,0,-12,-height+2,24,height);
    ctx.globalAlpha = .40+.19*Math.sin(clock*5.2);
    cell(ctx,accents,1,-9,-height*.79,21,height*.79);
    for (let i=0;i<5;i++) {
      const age = (clock*.56+i*.20)%1;
      ctx.globalAlpha = (1-age)*.88;
      ctx.fillStyle = i%2 ? '#ff9e46' : '#ffda86';
      ctx.fillRect(Math.sin(clock*1.4+i)*4+(i-2)*2,-10-age*33,1,1.6);
    }
    ctx.restore();
  }
  function chamberAir(ctx,index,w,h,clock) {
    // Keep water in the side drains, coals at the furnace, and dust in the
    // shaft of morning light. All three leave the fighting lane readable.
    ctx.save();
    if (index===1) {
      ctx.strokeStyle='#9bbcb6';
      for (let i=0;i<4;i++) {
        const q=(clock*.56+i*.27)%1;
        const x=w*(i%2 ? .95-i*.01 : .04+i*.012), y=h*(.51+(i%3)*.045);
        ctx.globalAlpha=.36*(1-q);
        ctx.beginPath();ctx.ellipse(x,y,1+q*w*.013,.48+q*1.1,0,0,tau);ctx.stroke();
      }
    } else if (index===2 || index===3) {
      ctx.fillStyle=index===2 ? '#ffb15e' : '#e4d7ab';
      for (let i=0;i<9;i++) {
        const q=(clock*(index===2 ? .31 : .095)+i*.37)%1;
        const x=w*(.45+(i%5)*.023+Math.sin(i*3.2+q*4)*.016);
        const y=h*(index===2 ? .38-q*.19 : .10+q*.34);
        ctx.globalAlpha=Math.sin(q*Math.PI)*.56;
        ctx.fillRect(x,y,Math.max(.8,w*.0015),index===2 ? 1.8 : 1.1);
      }
    }
    ctx.restore();
  }
  function fireWave(ctx,t,reach) {
    if (t<.07 || t> .55) return;
    // The wave meets the actual enemy position on the same beat as the burn.
    const q = (t-.07)/.48;
    const radius = 4+(reach-4)*(t-.07)/(.36-.07);
    ctx.save();
    ctx.translate(-54,0);
    ctx.globalAlpha = Math.min(1,q*8,(1-q)*3);
    ctx.strokeStyle = '#de7738';
    ctx.lineWidth = 2.2*(1-q)+.5;
    ctx.beginPath();
    ctx.ellipse(0,0,radius,radius*.31,0,0,tau);
    ctx.stroke();
    for (let i=0;i<26;i++) {
      const a = tau*i/26;
      const size = (3+4*(.5+.5*Math.sin(i*13.7)))*(1-q*.52);
      const rx = radius+Math.sin(i*4.81)*1.6;
      const x = rx*Math.cos(a), y = rx*.31*Math.sin(a);
      cell(ctx,accents,i%2,x-size*.60,y-size*.97,size*1.2,size);
    }
    ctx.restore();
  }
  function spark(ctx,at,age,iron) {
    if (!at || age<0 || age>.29) return;
    const q = age/.29;
    ctx.save();
    ctx.globalAlpha = 1-q;
    spill(ctx,light,at.x,at.y,6*(1-q)+2,5*(1-q)+1);
    for (let i=0;i<8;i++) {
      const a = -Math.PI+(i+.5)*Math.PI/8;
      const distance = q*(8+(i*7)%12);
      const x = at.x+Math.cos(a)*distance, y = at.y+Math.sin(a)*distance+8*q*q;
      ctx.strokeStyle = iron && i%2 ? '#fff5cd' : '#eaa36b';
      ctx.lineWidth = i%3===0 ? 1.15 : .7;
      ctx.beginPath(); ctx.moveTo(x,y);
      ctx.lineTo(x+Math.cos(a)*2*(1-q),y+Math.sin(a)*2*(1-q));
      ctx.stroke();
    }
    ctx.restore();
  }
  function weaponImpact(ctx,at,age,variant) {
    if (!at || age<0 || age>.38) return;
    const q=age/.38;
    ctx.save();ctx.translate(at.x,at.y);ctx.globalAlpha=(1-q)**1.5;
    if (variant==='bell' || variant==='maul') {
      ctx.strokeStyle=variant==='bell'?'#f3cd83':'#e49660';
      for (let i=0;i<2;i++) {
        const r=Math.max(.3,.8+q*(17-i*6));
        ctx.lineWidth=1.0-.5*q;
        ctx.beginPath();ctx.ellipse(0,0,r,r*.62,-.32,0,tau);ctx.stroke();
      }
    } else if (variant==='censer') {
      for (let i=0;i<6;i++) {
        const a=tau*i/6+q*.8;
        const x=Math.cos(a)*q*12, y=Math.sin(a)*q*7-q*4;
        ctx.fillStyle=i%2?'#d7b4e2':'#9c93c2';
        ctx.beginPath();ctx.moveTo(x,y-2.5*(1-q));ctx.lineTo(x+1.3,y);
        ctx.lineTo(x,y+2.5*(1-q));ctx.lineTo(x-1.3,y);ctx.fill();
      }
    } else if (variant==='hook' || variant==='reaper' || variant==='glaive' || variant==='knife') {
      const short=variant==='knife'||variant==='hook', reach=short?9:17;
      ctx.lineWidth=.75+1.0*(1-q);ctx.strokeStyle=variant==='glaive'?'#ffe1a2':variant==='hook'?'#b0c9bb':'#d6c9af';
      ctx.beginPath();ctx.moveTo(-reach*(1-q)*.5,-reach*(1-q)*.45);
      ctx.quadraticCurveTo(0,0,reach*q,-reach*q*.72);ctx.stroke();
    } else if (variant==='guard') {
      ctx.strokeStyle='#bdccae';ctx.lineWidth=.85;
      for (const offset of [-2.2,2.2]) {
        ctx.beginPath();ctx.moveTo(0,offset);ctx.lineTo(10*q,offset-2.5*q);ctx.stroke();
      }
    }
    ctx.restore();
  }
  function drinkEffect(ctx,hero,event,t) {
    if (event?.potionUsed===false || (!event?.healed && !event?.potionVariant)) return;
    if (t<.37 || t>1.10) return;
    const p=hero.pose.joints.nearHand,q=(t-.37)/.73;
    const palette={cordial:'#f4a75b',ironroot:'#a6c28c',elixir:'#c4dfe3',tonic:'#da8069'};
    ctx.save();ctx.translate(hero.root.x+p.x,hero.root.y+p.y);
    ctx.fillStyle=palette[event.potionVariant] || palette.tonic;
    ctx.globalAlpha=Math.sin(q*Math.PI)*.87;
    for (let i=0;i<(event.healed?7:3);i++) {
      const a=i*2.4,x=Math.cos(a)*(2+7*q),y=-q*(9+i)-3*Math.sin(a);
      if (event.potionVariant==='ironroot') {
        ctx.beginPath();ctx.ellipse(x,y,1.8,.75,a,0,tau);ctx.fill();
      } else if (event.potionVariant==='elixir') {
        ctx.fillRect(x-1.65,y-.4,3.3,.8);ctx.fillRect(x-.4,y-1.65,.8,3.3);
      } else {
        ctx.fillRect(x,y,1.1,event.potionVariant==='cordial'?2.8:1.25);
      }
    }
    ctx.restore();
  }
  function ash(ctx,at,age) {
    if (age<0) return;
    ctx.save();
    const fade = ease(age,.31,.96);
    ctx.globalAlpha = .60*fade;
    spill(ctx,shadow,at.x,at.y,20,3.4);
    for (let i=0;i<21;i++) {
      const a = i*2.40, r = 3+(i*7)%16;
      const speed = .68+(i%4)*.09;
      const q = Math.min(1,age*speed);
      const x = at.x+Math.cos(a)*r*q, y = at.y+Math.sin(a)*r*.19-Math.sin(q*Math.PI)*(5+i%6);
      ctx.fillStyle = q<.65 && i%3===0 ? '#fbb25e' : i%2 ? '#373231' : '#665445';
      ctx.fillRect(x,y-1.4,1+i%3,1.4);
    }
    ctx.restore();
  }
  function splitPike(ctx,fracture,age) {
    if (!fracture || age<=0) return;
    const dx = fracture.tip.x-fracture.start.x, dy = fracture.tip.y-fracture.start.y;
    const length = Math.hypot(dx,dy);
    if (length<1) return;
    const midX = (fracture.tip.x+fracture.start.x)/2, midY = (fracture.tip.y+fracture.start.y)/2;
    // The front half spins from its actual world-space pose. Gravity brings
    // it down, then it rocks onto its long edge and loses horizontal speed.
    const floor = -1.1;
    const land = (22+Math.sqrt(22*22+2*390*Math.max(0,floor-midY)))/390;
    const air = Math.min(land,age), rest = Math.max(0,age-land);
    let angle = Math.atan2(dy,dx)+1.55*air;
    angle *= 1-ease(rest,0,.28);
    const fragment=fracture.gear;
    const center=(7+fracture.gear.extent.right)/2;
    const bottom = Math.max(...fragment.outline.map(([x,y])=>(x-center)*Math.sin(angle)+y*Math.cos(angle)));
    const y = Math.min(-bottom,midY-22*air+195*air*air)
      - (rest>0 && rest<.15 ? Math.sin(rest/.15*Math.PI)*1.8 : 0);
    ctx.save();
    ctx.translate(midX+air*19+3.2*(1-Math.exp(-rest*7)),y);
    ctx.rotate(angle);
    if (fragment.profile) {
      rig.drawGear(ctx,{...fragment,point:{x:-center,y:0},angle:0});
      ctx.restore();return;
    }
    ctx.fillStyle = '#30251d'; ctx.fillRect(-length/2,-1.12,length,2.24);
    ctx.fillStyle = '#ab8261'; ctx.fillRect(-length/2,-.85,length,.55);
    ctx.fillStyle = '#cb985e'; ctx.fillRect(-length/2,-.7,3,.65);
    ctx.drawImage(gear,225,235,222,200,length/2-14,-3.5,14,7);
    ctx.restore();
  }
  function number(ctx,x,y,text,size,color,alpha) {
    ctx.save(); ctx.globalAlpha = alpha;
    ctx.font = 'bold '+size+'px Georgia, serif'; ctx.textAlign = 'center';
    ctx.strokeStyle = '#231b15'; ctx.lineWidth = 1.9; ctx.lineJoin = 'round';
    ctx.strokeText(text,x,y); ctx.fillStyle = color; ctx.fillText(text,x,y);
    ctx.restore();
  }

  function mount(container) {
    const surface = document.createElement('div');
    surface.className = 'brazier-arena';
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden','true');
    const plates = [0,1].map(()=>{
      const div=document.createElement('div');
      div.className='brazier-backdrop';
      return div;
    });
    surface.append(...plates,canvas);
    container.replaceChildren(surface);
    const ctx = canvas.getContext('2d');
    let width=0, height=0, dpr=1, visible=true, motion=true, ready=false;
    let raf=0, due=0, dirty=true, scene={...defaults}, event=null, sequence, start=0, settled=false;
    const sprites = new Map();
    let currentPlate=0, requestedRoom=null;
    function setBackdrop(index,step) {
      const location=window.BrazierRun.chapters[index] || window.BrazierRun.chapters[0];
      const place=location.id+(step ? '-'+step : '');
      if (place===requestedRoom) return;
      const first=requestedRoom===null;
      requestedRoom=place;
      const url=new URL(place+'.webp',directory).href;
      const reveal=()=>{
        if (requestedRoom!==place) return;
        const next=1-currentPlate;
        plates[next].style.backgroundImage='url("'+url+'")';
        plates[next].style.opacity='1';
        plates[currentPlate].style.opacity='0';
        surface.dataset.chapter=location.id;
        surface.dataset.room=place;
        currentPlate=next;
      };
      if (first) reveal();
      else {
        const image=new Image();
        image.src=url;
        image.decode().then(reveal,()=>{});
      }
    }
    // Distant figures shift their weight slowly. Sample a continuous forward
    // and backward motion so wrapping the shared frame set cannot pop a limb.
    function crowdSprite(col,clock) {
      const frame = Math.round((.5+.5*Math.sin(clock*1.55))*31);
      const key = col*32+frame;
      if (!sprites.has(key)) {
        const tile = document.createElement('canvas');
        tile.width = 168; tile.height = 152;
        const paint = tile.getContext('2d');
        paint.translate(52,145); paint.scale(1.4,1.4);
        rig.paint(paint,rig.pose(col,.36+frame/31*1.5,{power:5,step:0,walk:.32}));
        sprites.set(key,tile);
      }
      return sprites.get(key);
    }
    function fighter(model,col,direction,size,opacity) {
      const {root,pose} = model, ground = pose.ground;
      ctx.save();
      ctx.translate(root.x,root.y); ctx.scale(direction*size,size);
      ctx.globalAlpha = opacity;
      const center = ground?.center ?? 0;
      const radius = ground ? Math.max(14,(ground.right-ground.left)*.60+5) : 18;
      spill(ctx,shadow,center,1,radius,4.3);
      const lamp=pose.gear.far?.kind==='lamp' ? pose.gear.far : pose.gear.belt;
      if (!col && lamp) {
        ctx.globalAlpha=opacity*.34;
        spill(ctx,light,lamp.point.x,1,17,4.6);
        ctx.globalAlpha=opacity;
      }
      rig.paint(ctx,pose);
      ctx.restore();
    }
    function draw(now) {
      const clock = motion ? now/1000 : 2;
      let elapsed = clock;
      if (event && motion) elapsed = Math.max(0,(now-start)/1000);
      if (event && !motion) elapsed = event.kind==='heal' ? .53 : event.kind==='equip' ? .45 : Infinity;
      if (settled || (!motion && event?.terminal)) elapsed = Infinity;
      const model = sequence.sample(elapsed);
      const {hero,foe,times} = model, t = model.elapsed;
      // The Lamplighter falls back towards the left. Reserve his full resting
      // length even in the narrowest portrait arena, without a camera cut.
      const scale = Math.min(width/324,height/214);
      const fy = height*.79;
      ctx.setTransform(dpr,0,0,dpr,0,0);
      ctx.clearRect(0,0,width,height);
      chamberAir(ctx,scene.chapter,width,height,clock);
      ctx.translate(width/2+14*scale,fy);
      ctx.scale(scale,scale);
      if (event?.kind==='skip' && t<.90) {
        const glow = pulse(t,0,.34,.90);
        ctx.globalAlpha = glow*.64;
        spill(ctx,light,0,-.47*height/scale,38,43);
        ctx.globalAlpha = 1;
      }
      if (times.burn!==null) fireWave(ctx,t,model.fireReach);
      const actors = [];
      const count = scene.enemy ? Math.min(audience.length,8+2*scene.chapter) : 5;
      for (let i=0;i<count;i++) {
        const [side,depth,size,baseCol] = audience[i];
        const col=scene.chapter>=2 && i%5===1 ? 3 : baseCol;
        const tick = clock*(.64+i%3*.08)+i*.93;
        const foot = (height*depth-fy)/scale;
        // Leave the foreground heads a clear silhouette against the masonry.
        // Test the home positions so the audience stays put during an attack.
        const across=width*side/scale;
        const headRange=[foot-91*size,foot-40*size];
        const foeHome=scene.enemy==='rattle'?30:scene.enemy==='pyre'?45:54;
        if (headRange[0]<-65 && headRange[1]>-98 &&
          (Math.abs(across+54)<21 || (scene.enemy && Math.abs(across-foeHome)<24))) continue;
        actors.push({y:foot,paint() {
          const dir = side<-.19 ? 1 : -1;
          const sway = times.burn===null ? 0 : pulse(t,.28+i*.021,.51+i*.021,.93+i*.021);
          ctx.save(); ctx.translate(width*side/scale,foot); ctx.scale(size*dir,size);
          spill(ctx,shadow,0,0,16,3);
          ctx.rotate(-sway*.10);
          ctx.globalAlpha = .70+size*.19;
          ctx.drawImage(crowdSprite(col,tick),-52/1.4,-145/1.4,168/1.4,152/1.4);
          ctx.restore();
        }});
      }
      // Both firepots sit upstage of the floor where bodies and gear settle.
      for (const [x,depth,size] of [[-.438,.70,.76],[.436,.60,.67]]) {
        const y = (height*depth-fy)/scale;
        actors.push({y,paint:()=>brazier(ctx,width*x/scale,y,size,clock+x,scene.embers)});
      }
      if (foe) {
        actors.push({y:foe.root.y,paint(){
          const age = t-times.burn;
          const opacity = times.ash ? 1-ease(age,.43,.96) : 1;
          if (opacity>0) fighter(foe,foe.pose.col,-1,combat.foeScale,opacity);
          if (times.burn!==null && age>-.05 && age<.53) {
            ctx.save(); ctx.globalAlpha = pulse(age,-.05,.09,.53)*.92;
            const h = 55-21*ease(age,.12,.53);
            cell(ctx,accents,0,foe.root.x-18,foe.root.y-h,36,h);
            ctx.restore();
          }
          if (times.ash) ash(ctx,foe.root,age);
        }});
      }
      actors.push({y:hero.root.y,paint:()=>fighter(hero,0,1,1,1)});
      actors.sort((a,b)=>a.y-b.y).forEach(actor=>actor.paint());
      if (model.fracture) splitPike(ctx,model.fracture,t-times.hit);
      spark(ctx,model.incoming,t-times.hit,event?.blocked || event?.breaks);
      spark(ctx,model.outgoing,t-times.counter,false);
      weaponImpact(ctx,model.incoming,t-times.hit,event?.enemyVariant);
      weaponImpact(ctx,model.outgoing,t-times.counter,event?.weaponVariant);
      if (event?.kind==='heal') drinkEffect(ctx,hero,event,t);
      if (event?.kind==='enemy') {
        if (times.hit!==null) {
          const age = t-times.hit, opacity = pulse(age,0,.08,.77);
          if (opacity && (event.damage || event.blocked)) number(ctx,hero.root.x,hero.root.y-86-age*9,
            event.damage ? '−'+event.damage : 'BLOCK',event.damage ? 15 : 9,'#ffe5c6',opacity);
        }
        if (foe && times.burn!==null) {
          const age=t-times.burn, opacity=pulse(age,0,.08,.72);
          if (opacity) number(ctx,foe.root.x+5,foe.root.y-86-age*9,'−'+event.fire,15,'#ffb851',opacity);
        }
      }
    }
    function canPaint() {
      return ready && ctx && visible && !document.hidden && width>1 && height>1;
    }
    function loop(now) {
      raf=0;
      if (!canPaint()) return;
      if (dirty || now+1>=due) {
        draw(now); dirty=false;
        // Keep deadlines on the refresh grid even when a callback is late.
        const period = 1000/60;
        due = !due || now-due>period*3 ? now+period : due+Math.max(1,Math.floor((now+1-due)/period)+1)*period;
      }
      if (motion) raf=requestAnimationFrame(loop);
    }
    function wake() {
      dirty=true;
      if (canPaint() && !raf) raf=requestAnimationFrame(loop);
    }
    function reconcile() {
      if (canPaint()) { due=0; wake(); }
      else if (raf) { cancelAnimationFrame(raf); raf=0; }
    }
    function resize() {
      const w=surface.clientWidth, h=surface.clientHeight;
      const density = Math.min(window.devicePixelRatio||1,1.6,1450/Math.max(1,w));
      if (w===width && h===height && dpr===density) return;
      width=w; height=h; dpr=density;
      canvas.width=Math.max(1,Math.round(w*dpr)); canvas.height=Math.max(1,Math.round(h*dpr));
      reconcile();
    }
    function reset(nextEvent,atEnd=false) {
      event=nextEvent; settled=atEnd; start=performance.now();
      sequence=combat.create(scene,event,event ? start/1000 : 0);
      wake();
    }
    new ResizeObserver(resize).observe(surface);
    new IntersectionObserver(([entry])=>{visible=entry.isIntersecting; reconcile();}).observe(surface);
    document.addEventListener('visibilitychange',reconcile);
    artReady.then(()=>{ready=true; reconcile();});
    resize(); reset(null);
    return {
      show(next) {
        scene={...defaults,...next};
        motion=!next.reducedMotion;
        setBackdrop(scene.chapter,scene.roomStep || 0);
        const place=window.BrazierRun.chapters[scene.chapter]?.name || 'Ossuary Gate';
        container.setAttribute('aria-label', 'The Lamplighter in the '+place+(scene.enemy ? ', facing skeletons' : ', beside a burning brazier'));
        reset(null);
      },
      play(next,atEnd=false) {
        if ('enemy' in next) scene.enemy=next.enemy;
        if (Number.isFinite(next.power)) scene.weapon=next.power;
        reset(next,atEnd);
      },
      cancel(){reset(null);},
      setMotion(enabled){motion=!!enabled; reconcile();}
    };
  }
  window.BrazierStage=Object.freeze({mount});
})();
