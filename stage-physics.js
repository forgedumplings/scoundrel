// All distances use the gallery height as 100 units. The miniature and the
// main gallery therefore share gravity, contact times and material behaviour.
const StagePhysics = (() => {
  const step=1/120, floor=92, rad=Math.PI/180;
  const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
  const svgNS='http://www.w3.org/2000/svg';

  // Sample the outside of the ink in several directions. A transparent
  // corner of a portrait or an inclined blade cannot support its weight.
  function outline(canvas) {
    const probe=document.createElement('canvas');
    probe.width=80; probe.height=80;
    const ctx=probe.getContext('2d',{willReadFrequently:true});
    ctx.drawImage(canvas,0,0,80,80);
    const pixels=ctx.getImageData(0,0,80,80).data;
    const edge=[];
    for (let y=0;y<80;y++) {
      let first=-1,last=-1;
      for (let x=0;x<80;x++) {
        if (pixels[(y*80+x)*4+3]<105) continue;
        if (first<0) first=x;
        last=x;
      }
      if (first>=0) edge.push([first/80,(y+.5)/80],[(last+1)/80,(y+.5)/80]);
    }
    return Array.from(new Set(Array.from({length:48},(_,i)=>{
      const a=i*Math.PI/24,dx=Math.cos(a),dy=Math.sin(a);
      let best=edge[0],distance=-Infinity;
      for (const point of edge) {
        const d=point[0]*dx+point[1]*dy;
        if (d>distance) {distance=d;best=point;}
      }
      return best;
    }))).filter(Boolean);
  }

  function support(points,angle) {
    const c=Math.cos(angle),s=Math.sin(angle);
    let x=0,y=-Infinity,left=Infinity,right=-Infinity;
    for (const [px,py] of points) {
      const rx=px*c-py*s,ry=px*s+py*c;
      left=Math.min(left,rx);right=Math.max(right,rx);
      if (ry>y) {x=rx;y=ry;}
    }
    return {x,y,left,right};
  }

  // Integrate a rigid object about its centre of mass. The normal impulse
  // at the actual contact point changes both linear and angular velocity.
  function freeBody(points,initial,width,seconds) {
    let {x,y,angle,vx,vy,spin}=initial;
    const inertia=Math.max(.12,Math.max(...points.map(([px,py])=>px*px+py*py))*.34);
    const frames=[];
    const count=Math.ceil(seconds/step);
    for (let i=0;i<=count;i++) {
      if (i%2===0 || i===count) frames.push({offset:i/count,x,y,angle});
      vy+=575*step;
      x+=vx*step; y+=vy*step; angle+=spin*step;
      for (let pass=0;pass<3;pass++) {
        const hit=support(points,angle);
        x=clamp(x,1-hit.left,width-1-hit.right);
        const penetration=y+hit.y-floor;
        if (penetration<-.015) break;
        y-=Math.max(0,penetration);
        const speed=vy+spin*hit.x;
        if (speed<=0) break;
        const normal=-(1+(speed>12 ? .18 : 0))*speed/(1+hit.x*hit.x/inertia);
        vy+=normal;spin+=hit.x*normal/inertia;
        const slip=vx-spin*hit.y;
        const friction=clamp(-slip/(1+hit.y*hit.y/inertia),normal*.55,-normal*.55);
        vx+=friction;spin-=hit.y*friction/inertia;
      }
    }
    return frames;
  }

  // A struck fighter tips over the supporting foot. Once it loses purchase,
  // the centre of mass falls freely until a shoulder or hip takes the load.
  function topple(stage,slot,profile) {
    const unit=100/stage.clientHeight, w=slot.clientWidth, h=slot.clientHeight;
    const fit=Math.min(w/profile.w,h/profile.h), iw=profile.w*fit,ih=profile.h*fit;
    const points=profile.points.map(([x,y])=>[(x-.5)*iw*unit,(y-.5)*ih*unit]);
    const cx=(slot.offsetLeft+w/2)*unit, cy=(slot.offsetTop+h-ih/2)*unit;
    const originY=(h-ih/2)/h*100;
    let angle=0,spin=1.45,dx=0,dy=0,vy=0,landed=false,impact;
    let rest=80*rad;
    for (let a=66;a<=103;a++) {
      if (support(points,a*rad).y<support(points,rest).y) rest=a*rad;
    }
    const frames=[], count=112;
    for (let i=0;i<=count;i++) {
      const hit=support(points,angle);
      dx=clamp(dx,-cx-hit.left+.4,stage.clientWidth*unit-cx-hit.right-.4);
      if(i%2===0) frames.push({offset:i/count,transform:
        `translate(${dx/unit/w*100}%,${dy/unit/h*100}%) rotate(${angle/rad}deg)`});
      if (landed) spin+=((rest-angle)*320-spin*27)*step;
      else spin+=(7+13*Math.sin(angle))*step;
      angle+=spin*step;
      if (!landed && angle>=rest) {
        angle=rest;spin*=-.095;landed=true;impact={time:(i+1)*step*1000,x:cx+dx+support(points,angle).x};
      }
      const sole=support(points,angle);
      if (!landed) dx+=Math.max(0,spin)*Math.max(2,sole.y)*step*(angle<.32 ? .72 : .19);
      vy+=520*step;dy+=vy*step;
      if (cy+dy+sole.y>=floor) {dy=floor-cy-sole.y;vy=0;}
    }
    return {frames,originY,duration:count*step*1000,impact};
  }

  function trackGrip(stage) {
    const grip=stage.querySelector('.guardian-weapon');
    const speed={vx:0,vy:0,spin:0};
    let previous,frame;
    function sample(now) {
      const m=grip.getScreenCTM(),box=stage.getBoundingClientRect();
      const x=(m.e-box.left)*100/box.height,y=(m.f-box.top)*100/box.height,angle=Math.atan2(m.b,m.a);
      const dt=previous ? (now-previous.now)/1000 : 0;
      if(dt>0 && dt<.1) {
        const turn=angle-previous.angle,blend=1-Math.exp(-dt*22);
        speed.vx+=(clamp((x-previous.x)/dt,-65,65)-speed.vx)*blend;
        speed.vy+=(clamp((y-previous.y)/dt,-55,55)-speed.vy)*blend;
        speed.spin+=(Math.atan2(Math.sin(turn),Math.cos(turn))/dt-speed.spin)*blend;
      }
      previous={x,y,angle,now};frame=requestAnimationFrame(sample);
    }
    sample(performance.now());
    return {speed,stop:()=>cancelAnimationFrame(frame)};
  }

  function looseWeapon(stage,field,item,part,remaining,animations,speed) {
    const source=stage.querySelector('.guardian-whole');
    const matrix=source.getScreenCTM(),box=stage.getBoundingClientRect();
    if (!matrix || !box.height) return;
    const unit=100/box.height, width=box.width*unit;
    const scale=Math.hypot(matrix.a,matrix.b)*unit;
    const size=source.width.baseVal.value;
    const [gx,gy]=item.grip;
    const centre=part==='hilt' ? [.23,.77] : part==='blade' ? [.73,.26] : [.43,.57];
    const origin=new DOMPoint((centre[0]-gx)*size,(centre[1]-gy)*size).matrixTransform(matrix);
    const svg=document.createElementNS(svgNS,'svg');
    svg.setAttribute('class','fallen-steel');
    svg.dataset.piece=part;
    svg.setAttribute('viewBox',`0 0 ${width} 100`);
    svg.setAttribute('preserveAspectRatio','none');
    const object=document.createElementNS(svgNS,'g');
    const img=source.cloneNode(false);
    img.removeAttribute('class');
    img.setAttribute('width',size*scale);img.setAttribute('height',size*scale);
    img.setAttribute('x',-centre[0]*size*scale);img.setAttribute('y',-centre[1]*size*scale);
    if (part!=='whole') img.setAttribute('clip-path',stage.querySelector('.guardian-'+part).getAttribute('clip-path'));
    object.append(img);svg.append(object);field.append(svg);
    const base=weaponShapes.get(item)?.[part] || (part==='hilt' ?
      [[.03,.97],[.47,.53],[.52,.57],[.10,.99]] : part==='blade' ?
      [[.47,.53],[.98,.02],[.54,.54]] : [[.03,.97],[.98,.02],[.34,.72],[.1,.99]]);
    const points=base.map(([x,y])=>[(x-centre[0])*size*scale,(y-centre[1])*size*scale]);
    const broken=part!=='whole', tip=part==='blade';
    const initial={x:(origin.x-box.left)*unit,y:(origin.y-box.top)*unit,
      angle:Math.atan2(matrix.b,matrix.a),vx:speed.vx*.65+(tip ? 30 : broken ? -10 : 24),
      vy:speed.vy*.65+(tip ? -38 : broken ? -10 : 0),
      spin:clamp(speed.spin,-3,3)+(tip ? 7 : broken ? -4 : 2.9)/(.65+item.scale*.55)};
    const seconds=Math.min(remaining/1000,1.7);
    const frames=freeBody(points,initial,width,seconds).map(({offset,x,y,angle})=>
      ({offset,transform:`translate(${x}px,${y}px) rotate(${angle/rad}deg)`}));
    animations.push(object.animate(frames,{duration:seconds*1000,fill:'both',easing:'linear'}));
  }

  // Track the boot soles, reaching glove and head as their joints change.
  // The hip can descend under gravity only as far as the lowest contact.
  function fallingPlayer(stage,start,onLanding) {
    const player=stage.querySelector('.guardian-player'), figure=stage.querySelector('.guardian-figure');
    const contacts=[
      ['rear-shin',[[9.6,78],[16,79],[20,54]]],
      ['lead-shin',[[54,76],[66.5,76.6],[54,53]]],
      ['torso',[[47.8,5.4],[49.8,12.1],[46,22],[44,39]]],
      ['wrist',[[-2,4],[2.1,5.6]]],['forearm',[[3.1,10]]],['offhand',[[56,26],[55,31]]]
    ].map(([name,points])=>[stage.querySelector('.guardian-'+name),points]);
    let time=0,drop=0,velocity=0,frame,landed=false;
    function draw(now) {
      const t=Math.max(0,(now-start)/1000);
      const dt=Math.min(.045,Math.max(0,t-time));time=t;
      const impact=.74;
      const after=Math.max(0,t-impact);
      const angle=t<impact ? -5*Math.sin(Math.PI*Math.min(1,t/.35))+88*(t/impact)**2 :
        88+4.5*(1-Math.exp(-8*after))+3*Math.exp(-10*after)*Math.sin(21*after);
      const a=angle*rad, sn=Math.sin(a),cs=Math.cos(a);
      const dx=7*Math.min(1,t/impact)**2;
      const rect=stage.getBoundingClientRect(), base=player.getScreenCTM();
      const floorY=new DOMPoint(rect.left,rect.top+rect.height*floor/100).matrixTransform(base.inverse()).y;
      const inverse=figure.getScreenCTM().inverse();
      let lowest=-Infinity,strikeX=0;
      for (const [node,points] of contacts) {
        const m=inverse.multiply(node.getScreenCTM());
        for (const [x,y] of points) {
          const p=new DOMPoint(x,y).matrixTransform(m);
          const h=42+(p.x-37)*sn+(p.y-42)*cs;
          if (h>lowest) {lowest=h;strikeX=37+(p.x-37)*cs-(p.y-42)*sn;}
        }
      }
      velocity+=495*dt;drop+=velocity*dt;
      if (drop>=floorY-lowest) {drop=floorY-lowest;velocity=0;}
      figure.style.transform='translate('+dx+'px,'+drop+'px) rotate('+angle+'deg)';
      if (!landed && t>=impact && floorY-lowest-drop<.6) {
        landed=true;
        onLanding((new DOMPoint(strikeX+dx,floorY).matrixTransform(base).x-rect.left)/rect.width*100);
      }
      if (t<1.45) frame=requestAnimationFrame(draw);
    }
    frame=requestAnimationFrame(draw);
    return ()=>{cancelAnimationFrame(frame);figure.style.removeProperty('transform');};
  }

  // The upper right clasp is tucked beneath the coat. Sample the cloth in
  // panels sharing their corners so the trailing hem can fold independently.
  let clothID=0;
  function followCloak(stage) {
    const player=stage.querySelector('.guardian-player'),torso=stage.querySelector('.guardian-torso');
    const ink=torso.querySelector('.guardian-cloak'),plume=torso.querySelector('.guardian-plume');
    const make=tag=>document.createElementNS(svgNS,tag);
    const id='cloak-drape-'+(++clothID), defs=make('defs'), mesh=make('g'), copy=ink.cloneNode(false);
    copy.removeAttribute('class');copy.setAttribute('id',id);defs.append(copy);mesh.append(defs);
    ink.before(mesh);ink.style.visibility='hidden';
    const l=ink.x.baseVal.value,y=ink.y.baseVal.value,h=ink.height.baseVal.value;
    const width=ink.width.baseVal.value,r=l+width, rows=[], patches=[], count=7, span=width/count;
    for(let i=0;i<=count;i++) {
      const x=l+i*span;
      rows.push([y,y+h].map(sy=>({x,y:sy,px:x,py:sy,vx:0,vy:0})));
      if(i===count) break;
      for(let half=0;half<2;half++) {
        const clip=make('clipPath'),shape=make('polygon'),use=make('use'),g=make('g');
        const clipID=id+'-'+i+'-'+half;
        clip.id=clipID;
        const bleed=.09;
        shape.setAttribute('points',half ?
          [[x-bleed,y-bleed],[x+span+bleed,y+h+bleed],[x-bleed,y+h+bleed]].join(' ') :
          [[x-bleed,y-bleed],[x+span+bleed,y-bleed],[x+span+bleed,y+h+bleed]].join(' '));
        clip.append(shape);defs.append(clip);use.setAttribute('href','#'+id);
        use.setAttribute('clip-path','url(#'+clipID+')');g.append(use);mesh.append(g);patches.push(g);
      }
    }
    let frame, prior=0, featherAngle=0, featherSpeed=0;
    function draw(now) {
      const base=player.getScreenCTM(), pose=base.inverse().multiply(torso.getScreenCTM()), inv=pose.inverse();
      const rect=stage.getBoundingClientRect(),floorY=new DOMPoint(rect.left,rect.top+rect.height*.92).matrixTransform(base.inverse()).y;
      const angle=Math.atan2(pose.b,pose.a), fall=clamp((angle-.14)/1.05,0,1);
      const seam=y+2;
      const pin=new DOMPoint(r,seam).matrixTransform(pose);
      let cx=pin.x,cy=pin.y;
      const dt=prior ? Math.min(.04,(now-prior)/1000) : 0;
      // The fabric can hinge at the clasp before its free edge settles.
      const bend=depth=>angle*(1-fall)+(.32-.68*depth)*fall;
      for(let s=0;s<4;s++) {
        const rest=-angle*.40-fall*.95;
        featherSpeed+=((rest-featherAngle)*95-13*featherSpeed)*dt/4;
        featherAngle+=featherSpeed*dt/4;
      }
      plume.style.transform='rotate('+featherAngle+'rad)';
      for(let i=count;i>=0;i--) {
        const u=1-i/count,flex=u*u*(3-2*u),k=115+350*(1-flex),drag=1.65*Math.sqrt(k);
        // Lay out an inextensible centre line from the seam to the hem.
        // Gravity bends the unsupported panels toward world-down as the
        // shoulder rolls. The fold narrows along its inside radius.
        if(i<count) {
          const tangent=bend(u-.5/count);
          cx-=span*Math.cos(tangent);cy-=span*Math.sin(tangent);
        }
        const panel=bend(u),thickness=1-.30*fall*Math.sin(Math.PI*u);
        for(const p of rows[i]) {
          const across=(p.y-seam)*thickness;
          const tx=cx-across*Math.sin(panel),ty=cy+across*Math.cos(panel);
          if (!prior || i===count) {p.px=tx;p.py=ty;}
          else for(let s=0;s<4;s++) {
            const tick=dt/4;
            p.vx+=((tx-p.px)*k-p.vx*drag)*tick;
            p.vy+=((ty-p.py)*k-p.vy*drag)*tick;
            p.px+=p.vx*tick;p.py+=p.vy*tick;
            const stretch=Math.hypot(p.px-tx,p.py-ty),slack=.35+4.5*flex;
            if(stretch>slack) {
              p.px=tx+(p.px-tx)*slack/stretch;p.py=ty+(p.py-ty)*slack/stretch;
            }
            if(p.py>floorY-.4) {p.py=floorY-.4;p.vy=Math.min(0,p.vy);}
          }
          p.local=new DOMPoint(p.px,p.py).matrixTransform(inv);
        }
      }
      for(let i=0;i<count;i++) {
        const [a,d]=rows[i].map(p=>p.local),[b,c]=rows[i+1].map(p=>p.local);
        for(let half=0;half<2;half++) {
          const dx=half ? (c.x-d.x)/span : (b.x-a.x)/span, dy=half ? (c.y-d.y)/span : (b.y-a.y)/span;
          const ex=half ? (d.x-a.x)/h : (c.x-b.x)/h,ey=half ? (d.y-a.y)/h : (c.y-b.y)/h;
          const x=l+i*span;
          patches[i*2+half].setAttribute('transform','matrix('+[dx,dy,ex,ey,a.x-dx*x-ex*y,a.y-dy*x-ey*y].join(' ')+')');
        }
      }
      prior=now;frame=requestAnimationFrame(draw);
    }
    draw(performance.now());
    return ()=>{
      cancelAnimationFrame(frame);mesh.remove();
      ink.style.removeProperty('visibility');plume.style.removeProperty('transform');
    };
  }
  const weaponShapes=new WeakMap();
  function prepareWeapon(item) {
    if (weaponShapes.has(item)) return;
    const shapes={};weaponShapes.set(item,shapes);
    const print=new Image();
    print.onload=()=>{
      const cut=[[0,.11],[.45,.52],[.49,.48],[.53,.56],[1,.98]];
      for (const part of ['whole','blade','hilt']) {
        const canvas=document.createElement('canvas');canvas.width=canvas.height=80;
        const c=canvas.getContext('2d');c.scale(80,80);
        if (part!=='whole') {
          const polygon=cut.concat(part==='hilt' ? [[1,1],[0,1]] : [[1,0],[0,0]]);
          c.beginPath();polygon.forEach(([x,y],i)=>i ? c.lineTo(x,y) : c.moveTo(x,y));c.closePath();c.clip();
        }
        const fit=1/Math.max(print.naturalWidth,print.naturalHeight);
        const w=print.naturalWidth*fit,h=print.naturalHeight*fit;
        c.drawImage(print,(1-w)/2,(1-h)/2,w,h);
        shapes[part]=outline(canvas);
      }
    };
    print.src=item.image;
  }
  return {outline,topple,trackGrip,looseWeapon,prepareWeapon,fallingPlayer,followCloak};
})();
