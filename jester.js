// The hand and the airborne knife share the same release pose in print coordinates.
const BellJester = (() => {
  const shoulder=[45.6,40], printedElbow=[34.2,49], printedWrist=[23.5,39.9];
  const dist=(p,q)=>Math.hypot(q[0]-p[0],q[1]-p[1]);
  const upper=dist(shoulder,printedElbow), lower=dist(printedElbow,printedWrist);
  const releases=[.245,.501,.757], flight=.119;
  const home=[18.5,38.4], rad=Math.PI/180;
  const strokes=[[0,...home,0,0,0]];
  for (const [i,r] of releases.entries()) {
    const x=44.8+2.15*i,y=55.4+.1*i;
    // Reach down empty, draw the blade up from the leather, cock, snap, open.
    strokes.push([r-.14,x,y,-133,90,.78],[r-.121,x,y,-133,90,1],
      [r-.084,x-6.6,y-10.4,-105,84,1],[r-.054,30+i,35-i,-34,77,1],
      [r-.025,23.5,32+i,9,147,1],[r,12.8+i*.6,34+i,7,184+i*3,1],
      [r+.018,12.1+i*.6,34.9+i,2,193,0]);
  }
  strokes.push([.88,19.5,40,-7,190,0],[1,...home,0,190,0]);
  function pose(t) {
    const v=col=>StagePhysics.curve(strokes,t,col);
    const tilt=v(3)*rad,cs=Math.cos(tilt),sn=Math.sin(tilt);
    const offset=[-5*cs+1.5*sn,-5*sn-1.5*cs];
    const desired=[v(1)-offset[0],v(2)-offset[1]];
    const x=desired[0]-shoulder[0],y=desired[1]-shoulder[1];
    // At the belt the hand comes towards the viewer. Solving in depth lets
    // the elbow fold beside the ribs even when the wrist passes the shoulder.
    const z=Math.min(11,Math.max(0,(desired[0]-24)*.68));
    const reach=Math.hypot(x,y,z),dx=x/reach,dy=y/reach,dz=z/reach;
    const r=Math.max(Math.abs(upper-lower)+.02,Math.min(upper+lower-.02,reach));
    const along=(upper*upper-lower*lower+r*r)/(2*r);
    const across=Math.sqrt(Math.max(0,upper*upper-along*along));
    const poleX=printedElbow[0]-shoulder[0],poleY=printedElbow[1]-shoulder[1];
    const dot=poleX*dx+poleY*dy,px=poleX-dot*dx,py=poleY-dot*dy,pz=-dot*dz;
    const projected=Math.hypot(px,py,pz);
    const elbow=[shoulder[0]+dx*along+across*px/projected,shoulder[1]+dy*along+across*py/projected];
    const wrist=[shoulder[0]+dx*r,shoulder[1]+dy*r];
    const grip=[wrist[0]+offset[0],wrist[1]+offset[1]];
    const held=releases.findIndex(r=>t>=r-.121 && t<r);
    const exposed=held<0 ? 0 : Math.min(1,(t-releases[held]+.121)/.037);
    return {elbow,wrist,grip,tilt,bearing:v(4)*rad,closed:v(5),held,exposed};
  }
  function prepare(main,source,canvas) {
    function cut(image,outline) {
      const bit=canvas(image.width,image.height),c=bit.getContext('2d');
      c.scale(bit.width/100,bit.height/100);c.clip(new Path2D(outline));c.drawImage(image,0,0,100,100);
      return bit;
    }
    return {
      upper:cut(main,'M31.4 45.3L35 44L37 39L50 33V50L34.8 53L31.4 51Z'),
      lower:cut(main,'M23.7 38.4L25 36L30 39L34 43L35.8 48.1L34 53H16V42.4L21.8 41.6Z'),
      open:cut(main,'M4 32H24.2L25.4 37.3L24.3 40.6L22.7 42.5L5 42Z'),
      rearUpper:cut(source,'M67.4 40.7L70.4 39.6L73.4 43L74 47.2L77.2 50.1L79.9 50.1L80.6 54.9L78.4 57.1Q74.1 58.6 71.7 55.8Q68.6 52.5 67.7 48.1L65.9 45.4Z'),
      rearLower:cut(source,'M73.7 52.7L77.8 50.6L82.4 49.4L84.4 48.1L85.2 51.9L85.1 54.2L88.5 57.3L87.9 59.6L84.4 58.3L82.2 56.8L77.2 58Q75.4 56.4 73.7 52.7Z'),
      cuffBell:cut(source,'M83.7 60.1H89.3V65.3H83.7Z'),
      closed:cut(source,'M82.3 51.7Q82.1 48.3 85.1 47.1L86.8 46.2L88.6 47.1L90.4 47.7L90.6 49.1L90 50.2L89.7 51.5L88.8 52.6L88.1 54L86 54.4L83.1 53.2Z')
    };
  }
  function knife(c) {
    c.lineJoin='round';c.lineWidth=.38;c.strokeStyle='#332a22';
    function shape(d,color) {const path=new Path2D(d);c.fillStyle=color;c.fill(path);c.stroke(path);}
    shape('M1.8 -.85Q7 -1.95 13 -.2Q7.2 2.25 1.8 1.05Z','#c8bca2');
    c.strokeStyle='#685f50';c.lineWidth=.28;c.stroke(new Path2D('M2.4 .6L11.8 -.16L4.5 -.35'));
    c.strokeStyle='#34291e';shape('M-3.2 -.7L2 -.65V.72L-3.2 .9Q-4.1 .15 -3.2 -.7Z','#93683d');
    c.strokeStyle='#d9b971';c.lineWidth=.22;c.stroke(new Path2D('M-2.5 -.5L-2 .65M-1.3 -.55L-.8 .6M0 -.55L.5 .55'));
    c.strokeStyle='#403222';c.lineWidth=.35;shape('M1.3 -1.4Q2 -1.9 2.6 -1.2L2.45 1.4Q1.9 1.8 1.3 1.3Z','#b99656');
  }
  function sleeve(c,image,from,to,printedA,printedB) {
    const bearing=(a,b)=>Math.atan2(b[1]-a[1],b[0]-a[0]);
    c.save();c.translate(...from);c.rotate(bearing(from,to));
    c.scale(dist(from,to)/dist(printedA,printedB),1);c.rotate(-bearing(printedA,printedB));
    c.drawImage(image,-printedA[0],-printedA[1],100,100);c.restore();
  }
  function raisedSleeve(c,parts,pose) {
    const norm=([x,y])=>[100*x/parts.w,100*y/parts.h];
    const root=norm(pose.root),elbow=norm(pose.elbow),wrist=norm(pose.wrist);
    c.save();c.scale(parts.w/100,parts.h/100);
    sleeve(c,parts.throwing.rearUpper,root,elbow,[69,42],[77,54.6]);
    sleeve(c,parts.throwing.rearLower,elbow,wrist,[77,54.6],[84,51.6]);
    const reach=dist(elbow,wrist),nx=(elbow[1]-wrist[1])/reach,ny=(wrist[0]-elbow[0])/reach;
    const x=wrist[0]+nx*3.1,y=wrist[1]+ny*3.1;
    const sway=Math.sin(pose.turn)*1.4;
    c.strokeStyle='#59432b';c.lineWidth=.42;c.beginPath();c.moveTo(x,y);
    c.quadraticCurveTo(x+sway*.28,y+2.4,x+sway,y+5.3);c.stroke();
    c.drawImage(parts.throwing.cuffBell,x+sway-86.4,y+6.4-62.4,100,100);
    c.restore();
  }
  function arm(c,parts,t) {
    const {elbow,wrist,grip,tilt,bearing,closed,held,exposed}=pose(t);
    const {throwing,w,h}=parts;
    c.save();c.scale(w/100,h/100);
    sleeve(c,throwing.upper,shoulder,elbow,shoulder,printedElbow);
    sleeve(c,throwing.lower,elbow,wrist,printedElbow,printedWrist);
    if (held>=0 && exposed>0) {
      c.save();c.translate(...grip);c.rotate(bearing);
      c.beginPath();c.rect(-4,-3,5+12*exposed,6);c.clip();knife(c);c.restore();
    }
    c.translate(...wrist);c.rotate(tilt);
    if (closed<1) {c.globalAlpha=1-closed;c.drawImage(throwing.open,-printedWrist[0],-printedWrist[1],100,100);}
    if (closed>0) {c.globalAlpha=closed;c.scale(-1,1);c.drawImage(throwing.closed,-83.6,-51.6,100,100);}
    c.restore();
  }
  function volley(field,mount,print,duration,start,guarded) {
    const stage=field.parentElement,surface=document.createElement('canvas');
    surface.className='duel-volley';field.append(surface);
    const ctx=surface.getContext('2d'), launches=releases.map(pose);
    let frame;
    function draw(now) {
      const t=(now-start)/duration;
      const rect=stage.getBoundingClientRect(),box=mount.getBoundingClientRect();
      const dpr=Math.min(2,window.devicePixelRatio || 1);
      const width=Math.round(rect.width*dpr),height=Math.round(rect.height*dpr);
      if (surface.width!==width || surface.height!==height) {surface.width=width;surface.height=height;}
      ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,rect.width,rect.height);
      if (print.naturalWidth && print.naturalHeight) {
        const fit=Math.min(box.width/print.naturalWidth,box.height/print.naturalHeight);
        const w=fit*print.naturalWidth,h=fit*print.naturalHeight;
        for (const [i,r] of releases.entries()) {
          const u=(t-r)/flight;if (u<0 || u>=1) continue;
          const {grip,bearing}=launches[i];
          const x=box.left-rect.left+(box.width-w)/2+w*grip[0]/100,y=box.bottom-rect.top-h+h*grip[1]/100;
          const targetX=rect.width*(guarded ? .425 : .33), targetY=rect.height*(.49+(i-1)*.045);
          ctx.save();ctx.translate(x+(targetX-x)*u,y+(targetY-y)*u-rect.height*.115*u*(1-u));
          ctx.scale(w/100,h/100);ctx.rotate(bearing+u*2*Math.PI);knife(ctx);ctx.restore();
        }
      }
      if (t<releases.at(-1)+flight) frame=requestAnimationFrame(draw);
      else surface.remove();
    }
    draw(performance.now());
    return ()=>{cancelAnimationFrame(frame);surface.remove();};
  }
  return {prepare,arm,raisedSleeve,pose,releases,flight,volley};
})();
