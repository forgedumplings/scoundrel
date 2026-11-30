// The torso, thighs and shins share the original engraving. Pose them in
// stage space so a planted foot stays put while the hips descend above it.
const FallRig=(()=>{
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const mix=(a,b,t)=>a+(b-a)*t;
  const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
  const point=(x,y)=>({x,y});
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const lean=[[0,0],[.09,4],[.21,8],[.34,17],[.47,41],[.63,78],[.70,85],[.78,82],[1,86]];
  function bone(origin,target,turn) {
    const c=Math.cos(turn),s=Math.sin(turn);
    return {c,s,x:target.x-c*origin.x+s*origin.y,y:target.y-s*origin.x-c*origin.y};
  }
  function transform(m,p) {return point(m.x+p.x*m.c-p.y*m.s,m.y+p.x*m.s+p.y*m.c);}
  function blend(a,b,t) {return point(mix(a.x,b.x,t),mix(a.y,b.y,t));}

  function prepare(parts) {
    if(parts.fall) return parts.fall;
    const {w,h,body}=parts, ink=body.getContext('2d').getImageData(0,0,w,h).data;
    function row(y,lo,hi,fallback) {
      let count=0,sum=0;
      for(let x=Math.max(0,Math.floor(lo));x<Math.min(w,hi);x++) {
        if(ink[(Math.floor(y)*w+x)*4+3]>100) {sum+=x;count++;}
      }
      return count ? sum/count : fallback;
    }
    const waist=point(row(h*.58,w*.12,w*.97,w*.54),h*.59);
    const legs=[-1,1].map(side=>{
      const lo=side<0 ? 0 : waist.x,hi=side<0 ? waist.x : w;
      const hip=point(waist.x+side*w*.065,waist.y);
      const knee=point(row(h*.77,lo,hi,hip.x),h*.77);
      const ankle=point(row(h*.94,lo,hi,knee.x),h*.94);
      const sole=[];
      for(let y=Math.floor(h*.89);y<h;y+=2) {
        let l=w,r=-1;
        for(let x=Math.max(0,Math.ceil(lo));x<hi;x++) if(ink[(y*w+x)*4+3]>100) {l=Math.min(l,x);r=x;}
        if(r>=0) sole.push(point(l-ankle.x,y-ankle.y),point(r-ankle.x,y+1-ankle.y));
      }
      return {hip,knee,ankle,sole,thigh:dist(hip,knee),shin:dist(knee,ankle)};
    });
    const vertices=[],triangles=[],cols=8;
    const bands=[.49,.54,.60,.66,.72,.77,.82,.88,.94,1];
    for(const v of bands) for(let i=0;i<=cols;i++) vertices.push(point(w*i/cols,h*v));
    for(let j=0;j<bands.length-1;j++) for(let i=0;i<cols;i++) {
      const a=j*(cols+1)+i,b=a+1,d=a+cols+1,c=d+1;
      const x=vertices[a].x,y=vertices[a].y,width=w/cols,height=vertices[c].y-y;
      let visible=false;
      for(let yy=Math.floor(y);yy<y+height && !visible;yy+=3)
        for(let xx=Math.floor(x);xx<x+width;xx+=3) if(ink[(yy*w+xx)*4+3]>20) {visible=true;break;}
      if(visible) triangles.push({a,b,c,d,x,y,width,height});
    }
    // Only the upper body can arrest the torso's descent. The lower body
    // has its own floor contacts.
    const upper=document.createElement('canvas');upper.width=w;upper.height=h;
    upper.getContext('2d').drawImage(body,0,0,w,h*.66,0,0,w,h*.66);
    const hull=StagePhysics.outline(upper).map(([x,y])=>point(x*w,y*h));
    return parts.fall={waist,legs,vertices,triangles,hull};
  }

  function legPose(leg,body,t,h,side) {
    const hip=transform(body,leg.hip),slide=smooth((t-.21)/.48);
    const x=mix(leg.ankle.x,hip.x-h*(side ? .30 : .39),slide);
    const {thigh,shin}=StagePhysics.groundedLeg(leg,hip,x,h,-1,smooth(t/.11));
    const knee=transform(bone(leg.hip,hip,thigh),leg.knee);
    return [bone(leg.hip,hip,thigh),bone(leg.knee,knee,shin)];
  }

  function drawPanel(ctx,img,cell,posed,lower) {
    const {a,b,c,d,x,y,width,height}=cell;
    const A=posed[a],B=posed[b],C=posed[c],D=posed[d];
    const p=lower ? D : B;
    const u=lower ? (C.x-D.x)/width : (B.x-A.x)/width,v=lower ? (C.y-D.y)/width : (B.y-A.y)/width;
    const s=lower ? (D.x-A.x)/height : (C.x-B.x)/height,r=lower ? (D.y-A.y)/height : (C.y-B.y)/height;
    ctx.save();
    // A subpixel overlap prevents a bright seam where two inked panels meet.
    const mx=(A.x+C.x+p.x)/3,my=(A.y+C.y+p.y)/3;
    ctx.beginPath();
    for(const [i,q] of [A,C,p].entries()) {
      const dx=q.x-mx,dy=q.y-my,den=Math.max(1,Math.hypot(dx,dy));
      const xx=q.x+.62*dx/den,yy=q.y+.62*dy/den;
      if(i) ctx.lineTo(xx,yy);else ctx.moveTo(xx,yy);
    }
    ctx.closePath();ctx.clip();ctx.transform(u,v,s,r,A.x-u*x-s*y,A.y-v*x-r*y);
    const l=Math.max(0,x-1),top=Math.max(0,y-1),w=Math.min(img.width,x+width+1)-l,h=Math.min(img.height,y+height+1)-top;
    ctx.drawImage(img,l,top,w,h,l,top,w,h);ctx.restore();
  }

  function play(stage,slot,parts,drawArms,start,onImpact) {
    const {w,h,body}=parts,data=prepare(parts),{waist,hull,legs,vertices,triangles}=data;
    const surface=document.createElement('canvas');surface.className='encounter-fall';
    surface.setAttribute('aria-hidden','true');stage.append(surface);
    const ctx=surface.getContext('2d');
    const endTurn=lean.at(-1)[1]*Math.PI/180;
    const heightAtRest=Math.max(...hull.map(p=>(p.x-waist.x)*Math.sin(endTurn)+(p.y-waist.y)*Math.cos(endTurn)));
    const endDepth=heightAtRest-(w/2-waist.x)*Math.sin(endTurn)-(h/2-waist.y)*Math.cos(endTurn);
    const angles={};
    let frame,landed=false;
    function draw(now) {
      const t=clamp((now-start)/1000,0,1),turn=StagePhysics.curve(lean,t)*Math.PI/180;
      const sw=stage.clientWidth,sh=stage.clientHeight,fit=Math.min(slot.clientWidth/w,slot.clientHeight/h);
      const ratio=Math.min(2,window.devicePixelRatio||1);
      if(surface.width!==Math.round(sw*ratio)||surface.height!==Math.round(sh*ratio)) {
        surface.width=Math.round(sw*ratio);surface.height=Math.round(sh*ratio);
      }
      ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,surface.width,surface.height);
      const left=slot.offsetLeft+(slot.clientWidth-w*fit)/2,top=sh*.92-h*fit;
      ctx.setTransform(ratio*fit,0,0,ratio*fit,ratio*left,ratio*top);
      // The far shoulder rolls back onto the floor after the hips land.
      // Foreshorten around the ground line to keep the planted boots there.
      const depth=Math.cos(.87*smooth((t-.43)/.45));
      ctx.translate(0,h*(1-depth));ctx.scale(1,depth);
      const sn=Math.sin(turn),cs=Math.cos(turn);
      let support=-Infinity,right=-Infinity,contactX=0;
      for(const p of hull) {
        const dx=p.x-waist.x,dy=p.y-waist.y,rx=dx*cs-dy*sn,ry=dx*sn+dy*cs;
        right=Math.max(right,rx);
        if(ry>support) {support=ry;contactX=rx;}
      }
      const dx=w*.13*(1-Math.exp(-4*t));
      const margin=w*(.018+(parts.rig.rear ? .10 : .055)*smooth(t/.6));
      const x=Math.min(waist.x+dx,(sw-left)/fit-right-margin);
      const free=waist.y+h*(.08*t+1.72*t*t);
      const y=Math.min(free,h-support);
      const torso=bone(waist,point(x,y),turn);
      const joints=legs.map((leg,i)=>legPose(leg,torso,t,h,i));
      const posed=vertices.map(p=>{
        const waistWeight=smooth((p.y/h-.49)/.15),kneeWeight=smooth((p.y/h-.72)/.10);
        const side=smooth((p.x-waist.x)/(w*.23)+.5);
        const limbs=joints.map(([thigh,shin])=>blend(transform(thigh,p),transform(shin,p),kneeWeight));
        const pos=blend(transform(torso,p),blend(limbs[0],limbs[1],side),waistWeight);
        return point(pos.x,Math.min(h+.5,pos.y));
      });
      for(const cell of triangles) {
        drawPanel(ctx,body,cell,posed,false);drawPanel(ctx,body,cell,posed,true);
      }
      ctx.save();ctx.transform(torso.c,torso.s,-torso.s,torso.c,torso.x,torso.y);
      const upper=h*.49+.7;ctx.drawImage(body,0,0,w,upper,0,0,w,upper);
      const centre=transform(torso,point(w/2,h/2));
      const gutter=Math.max(2,slot.clientHeight*.035);
      drawArms(ctx,t,{time:t,rotation:turn,depth:h-centre.y,
        left:(gutter-left)/fit-centre.x,right:(sw-left-gutter)/fit-centre.x,
        endTurn,endDepth,angles,limp:smooth((t-.18)/.70)});
      ctx.restore();
      if(!landed && free>=h-support) {
        landed=true;onImpact((left+(x+contactX)*fit)/sw*100);
      }
      if(t<1) frame=requestAnimationFrame(draw);
    }
    draw(performance.now());slot.style.visibility='hidden';
    return ()=>{cancelAnimationFrame(frame);slot.style.removeProperty('visibility');surface.remove();};
  }
  return {play,prepare};
})();
