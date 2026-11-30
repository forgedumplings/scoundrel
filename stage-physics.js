// All distances use the gallery height as 100 units. The miniature and the
// main gallery therefore share gravity, contact times and material behaviour.
const StagePhysics = (() => {
  const step=1/240, floor=92, rad=Math.PI/180;
  const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
  const svgNS='http://www.w3.org/2000/svg';

  // Monotone cubic interpolation carries velocity through intermediate poses
  // and comes to rest where a limb actually reverses direction.
  function curve(keys,t,col=1) {
    if(t<=keys[0][0]) return keys[0][col];
    let i=1;
    while(i<keys.length && t>keys[i][0]) i++;
    if(i===keys.length) return keys[i-1][col];
    const a=keys[i-1],b=keys[i],span=b[0]-a[0],s=(t-a[0])/span;
    const slope=(l,r)=>(r[col]-l[col])/(r[0]-l[0]);
    const tangent=(left,right)=>left*right>0 ? 2*left*right/(left+right) : 0;
    const v=slope(a,b);
    const m=i>1 ? tangent(slope(keys[i-2],a),v)*span : 0;
    const n=i+1<keys.length ? tangent(v,slope(b,keys[i+1]))*span : 0;
    return a[col]+s*(m+s*(3*(b[col]-a[col])-2*m-n+s*(m+n-2*(b[col]-a[col]))));
  }
  function sample(ms,draw) {
    const count=Math.max(2,Math.ceil(ms*.12));
    return Array.from({length:count+1},(_,i)=>({offset:i/count,...draw(i/count)}));
  }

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

  // Two fixed-length bones reach a planted ankle. Adjust ankle height for
  // the engraved sole as the foot rolls from heel to toe.
  function groundedLeg(leg,hip,x,floorY,bendSide,load) {
    let footX=x,footY=leg.ankle.y,kx,ky;
    const mix=(a,b,t)=>a+(b-a)*t;
    for(let i=0;i<3;i++) {
      const vx=footX-hip.x,vy=footY-hip.y,len=Math.max(.001,Math.hypot(vx,vy));
      const d=clamp(len,Math.abs(leg.thigh-leg.shin)+.001,leg.thigh+leg.shin-.001);
      const along=(d*d+leg.thigh**2-leg.shin**2)/(2*d);
      const bend=bendSide*Math.sqrt(Math.max(0,leg.thigh**2-along**2));
      const nx=vx/len,ny=vy/len;
      kx=hip.x+nx*along+ny*bend;ky=hip.y+ny*along-nx*bend;
      footX=hip.x+nx*d;footY=hip.y+ny*d;
      if(i<2) {
        const rot=Math.atan2(footY-ky,footX-kx)-Math.atan2(leg.ankle.y-leg.knee.y,leg.ankle.x-leg.knee.x);
        let below=0;
        for(const p of leg.sole) below=Math.max(below,p.x*Math.sin(rot)+p.y*Math.cos(rot));
        footX=x;footY=floorY-below;
      }
    }
    kx=mix(leg.knee.x,kx,load);ky=mix(leg.knee.y,ky,load);
    footX=mix(leg.ankle.x,footX,load);footY=mix(leg.ankle.y,footY,load);
    let shin=Math.atan2(footY-ky,footX-kx)-Math.atan2(leg.ankle.y-leg.knee.y,leg.ankle.x-leg.knee.x);
    if(leg.kneeClearance && (leg.kneeSupport || ky>floorY-leg.kneeClearance)) {
      // Once the knee lands it bears weight through the rest of the fall.
      // Carry the contact pose forward as the boot rolls onto its sole.
      leg.kneeSupport ??= {side:Math.sign(kx-hip.x) || bendSide,shin};
      ky=floorY-leg.kneeClearance;
      kx=hip.x+leg.kneeSupport.side*Math.sqrt(Math.max(0,leg.thigh**2-(ky-hip.y)**2));
      shin=leg.kneeSupport.shin;
      for(let i=0;i<3;i++) {
        const sn=Math.sin(shin),cs=Math.cos(shin);
        let bottom=-Infinity,lever=0;
        for(const p of leg.sole) {
          const dx=leg.ankle.x-leg.knee.x+p.x,dy=leg.ankle.y-leg.knee.y+p.y;
          const y=ky+dx*sn+dy*cs;
          if(y>bottom) {bottom=y;lever=dx*cs-dy*sn;}
        }
        if(Math.abs(lever)<1 || Math.abs(floorY-bottom)<.02) break;
        shin+=clamp((floorY-bottom)/lever,-.22,.22);
      }
      leg.kneeSupport.shin=shin;
    }
    return {thigh:Math.atan2(ky-hip.y,kx-hip.x)-Math.atan2(leg.knee.y-leg.hip.y,leg.knee.x-leg.hip.x),shin};
  }

  function fallingPlayer(stage,start,onLanding) {
    const player=stage.querySelector('.guardian-player'), figure=stage.querySelector('.guardian-figure');
    const grab=name=>stage.querySelector('.guardian-'+name);
    function leg(name,points,sole) {
      const [hip,knee,ankle]=points.map(([x,y])=>({x,y}));
      return {upper:grab(name+'-leg'),lower:grab(name+'-shin'),hip,knee,ankle,kneeClearance:3,
        thigh:Math.hypot(knee.x-hip.x,knee.y-hip.y),shin:Math.hypot(ankle.x-knee.x,ankle.y-knee.y),
        sole:sole.map(([x,y])=>({x:x-ankle.x,y:y-ankle.y}))};
    }
    const legs=[leg('rear',[[35,40],[22,52],[13,72]],[[9.6,78],[16,79],[17,75]]),
      leg('lead',[[42,40],[52.5,52.5],[56.8,71]],[[54,76],[61,77],[66.5,76.6]])];
    const contacts=[
      ['torso',[[47.8,5.4],[49.8,12.1],[46,22],[44,39],[37,42]]],
      ['wrist',[[-2,4],[2.1,5.6]]],['forearm',[[3.1,10]]],['offhand',[[56,26],[55,31]]]
    ].map(([name,points])=>[grab(name),points]);
    const tumble=[[0,0],[.10,-4],[.23,6],[.35,14],[.48,31],[.64,67],[.75,89],[.82,86],[1,92]];
    let frame,landed=false;
    function draw(now) {
      const t=clamp((now-start)/1000,0,1.15),a=curve(tumble,t)*rad,sn=Math.sin(a),cs=Math.cos(a);
      const dx=8*(1-Math.exp(-4*t));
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
      const free=7*t+127*t*t,drop=Math.min(free,floorY-lowest);
      figure.style.transform='translate('+dx+'px,'+drop+'px) rotate('+a+'rad)';
      for(const [i,l] of legs.entries()) {
        const hip={x:37+dx+(l.hip.x-37)*cs-(l.hip.y-42)*sn,y:42+drop+(l.hip.x-37)*sn+(l.hip.y-42)*cs};
        // The trailing boot slides out as the pelvis drops. The forward knee
        // folds first, then its boot follows. Keep each knee on its drawn side.
        const slide=curve([[0,0],[i ? .15 : .10,0],[i ? .72 : .80,1],[1,1]],t);
        const footX=l.ankle.x+(37+dx-(i ? 29 : 38)-l.ankle.x)*slide;
        const pose=groundedLeg(l,hip,footX,floorY,i ? 1 : -1,Math.min(1,t/.12));
        l.upper.style.transform='rotate('+(pose.thigh-a)+'rad)';
        l.lower.style.transform='rotate('+(pose.shin-pose.thigh)+'rad)';
      }
      if(!landed && free>=floorY-lowest) {
        landed=true;onLanding((new DOMPoint(strikeX+dx,floorY).matrixTransform(base).x-rect.left)/rect.width*100);
      }
      if(t<1.15) frame=requestAnimationFrame(draw);
    }
    frame=requestAnimationFrame(draw);
    return ()=>{
      cancelAnimationFrame(frame);figure.style.removeProperty('transform');
      for(const l of legs) {l.upper.style.removeProperty('transform');l.lower.style.removeProperty('transform');}
    };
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
      const steps=Math.max(1,Math.ceil(dt*480)),tick=dt/steps;
      // The fabric can hinge at the clasp before its free edge settles.
      const bend=depth=>angle+(.32-.68*depth-angle)*fall*clamp(depth*3,0,1);
      for(let s=0;s<steps;s++) {
        const rest=-angle*.40-fall*.95;
        featherSpeed+=((rest-featherAngle)*95-13*featherSpeed)*tick;
        featherAngle+=featherSpeed*tick;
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
          else for(let s=0;s<steps;s++) {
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
  return {curve,sample,groundedLeg,outline,trackGrip,looseWeapon,prepareWeapon,fallingPlayer,followCloak};
})();
