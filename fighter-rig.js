// Coordinates are percentages of each original print. Masks separate the engraved
// arms from the body, so the same joint can move a few degrees at rest or swing in combat.
const FighterRig = (() => {
  const arm = (pivot, outline, wind, strike) => ({pivot, outline, wind, strike});
  const support = (pivot, grip, outline) => ({pivot, grip, outline});
  const blade = (body, main, other, second) => ({body, main, other, second});
  const leftBody = '40,21 51,14 75,20 85,36 77,59 43,73 34,55 38,40';
  const crownBody = '43,18 68,17 82,31 78,67 43,69 38,52 40,35';
  const rigs = {
    '2c': blade('31,49 47,31 70,36 85,53 69,68 39,62',
      arm([38,51], '0,27 11,34 24,49 29,51 37,47 40,56 34,59 25,59 24,65 14,61 13,55 0,45', 40,-53)),
    '3c': blade(leftBody,
      arm([69,27], '39,0 100,0 100,14 82,13 70,7 74,18 76,25 69,29 63,23 60,16 57,10 47,13 40,10', -32,62)),
    '5c': blade('31,21 69,10 87,29 90,52 50,65 32,48 31,37',
      arm([21,44], '0,0 32,0 32,13 23,28 16,33 22,40 24,45 20,49 12,46 9,39 0,44', 38,-64)),
    '6c': blade('41,12 63,8 80,26 81,52 81,67 44,73 37,56 43,40',
      arm([40,50], '0,22 21,29 23,36 31,38 34,36 40,39 42,45 43,49 40,54 36,53 32,47 31,44 0,36 | 36,40 99,57 100,64 36,45', 16,-17),
      support([87,41],[79,54],'82,38 92,39 90,46 86,50 83,56 81,60 74,59 74,54 79,48')),
    '7c': blade('31,22 48,15 76,23 84,41 78,64 45,65 30,53',
      arm([29,41], '27,37 32,40 27,46 25,50 24,54 14,61 0,68 1,60 16,48 18,46 22,46', 23,-38), null,
      arm([75,38],'70,34 76,33 80,42 79,46 82,50 79,55 72,66 64,74 64,65 70,52 69,49 69,44', -17,42)),
    '8c': blade('37,21 54,15 76,23 81,44 77,67 39,73 36,54',
      arm([42,43],'0,19 31,19 31,38 34,40 37,39 40,40 44,43 44,46 56,50.8 59,49.2 62,49 67,52 68,55 67,57 79,61 81,62 80,66 78,68 65,61.5 63,63.2 58,62.4 54,60.4 54,56 43,51.7 41,53.2 37,52.7 33,51 31,47.8 29,47 26,47 23,51.3 0,53', 27,-30),
      support([75,37],[65,51],'73,34 78,33 82,35 83,38 82,40 80,43 78,45 75,48 72,50 69,52.7 67,54.2 61.2,49.7 63,47 65,44.5 67,43 68,40')),
    tc: blade('38,21 64,13 79,24 81,54 77,72 42,69 34,53',
      arm([41,48],'0,33 23,32 28,40 34,41 37,39 43,41 44,45 99,58 100,63 41,49 37,52 33,49 32,46 0,45', 18,-17),
      support([85,39],[84,56],'82,37 89,36 89,50 89,57 87,61 80,61 79,57 81,51')),
    jc: blade(leftBody,
      arm([47,40],'0,28 13,28 11,37 22,41 28,41 30,37 34,38 35,40 40,39 46,36 49,41 45,46 38,49 34,48 33,53 27,54 25,49 0,45', 47,-51)),
    qc: blade('43,22 61,18 81,26 83,54 76,85 38,80 38,53',
      arm([41,33],'0,0 34,0 30,28 23,31 33,30 42,29 44,35 41,38 33,37 24,36 24,48 20,60 24,78 31,92 25,98 21,82 16,61 17,43 15,34 12,29 0,24', -14,20)),
    kc: blade('38,29 57,18 76,21 88,42 79,70 45,73 34,54',
      arm([34,34],'0,0 37,0 46,5 45,22 30,21 30,23 35,28 38,30 35,38 29,38 23,33 18,28 10,40 4,40 0,35 11,21', 39,-56)),
    ac: blade('46,26 66,19 80,30 86,63 63,75 42,67 42,53',
      arm([46,46],'0,11 27,13 33,28 39,33 45,36 48,37 50,40 98,63 98,68 48,45 45,49 42,48 42,43 32,37 23,35 0,33', 24,-26),
      support([74,43],[76,55],'70,39 78,38 80,52 79,60 73,60 70,56 72,50')),
    '2s': blade('34,19 53,10 76,22 83,46 77,64 37,72 34,57',
      arm([39,42],'38,37 42,42 36,47 33,49 30,51 23,51 0,61 0,56 22,44 25,41 30,40 32,41', 36,-42)),
    '3s': blade(crownBody,
      arm([37,43],'0,19 11,25 23,44 25,44 27,43 31,40 37,37 40,43 37,48 30,53 29,56 31,59 28,62 23,59 21,56 18,54 14,54 12,51 18,48 0,31', 40,-59)),
    '5s': blade('37,22 58,18 80,24 82,50 76,70 39,65 36,50',
      arm([27,39],'0,0 39,0 40,15 25,21 21,26 22,30 27,32 31,31 32,38 29,44 23,45 17,40 12,31 7,37 0,35', 40,-61)),
    '6s': blade('35,20 61,15 77,27 78,52 74,68 35,68 34,52',
      arm([21,41],'7,0 19,0 26,19 23,21 26,26 29,25 32,29 30,34 34,43 71,96 71,100 66,100 30,46 25,37 24,41 22,44 17,44 15,41 17,35 19,32 19,28 21,26 15,18', 16,-21),
      support([71,40],[43,51],'65,36 73,38 76,42 71,45 57,49 49,52 47,55 38,57 37,53 40,48 47,46 61,40')),
    '7s': blade(leftBody,
      arm([47,36],'0,28 28,31 28,25 35,24 38,27 39,29 45,28 48,32 49,38 44,41 39,40 38,44 33,44 30,43 28,38 0,34', 21,-19)),
    '8s': blade('36,16 56,11 77,19 82,42 78,70 39,72 30,55 34,39',
      arm([36,36],'30,35 33,34.5 37.8,35.6 40.5,38 41,40.6 39.2,44.6 36.2,47 35.7,50.2 34.2,52.6 30.5,53.5 27.7,52.2 25.1,51.2 23.4,49 23.7,46 25.2,44.3 24.7,42 27.4,40.6 29.5,41.4 30,39', -29,37)),
    ts: blade('36,19 58,13 78,22 82,53 72,69 35,67 38,46',
      arm([36,38],'0,0 34,0 32,15 22,21 34,30 38,28 42,31 40,36 94,67 94,72 39,39 38,42 33,44 30,42 30,35 19,25 18,28 23,37 22,40 0,40', 32,-39),
      support([79,37],[68,53],'74,32 84,34 86,40 81,45 73,52 72,57 66,59 62,54 65,50 71,45')),
    js: blade('32,21 60,18 72,26 76,55 69,68 32,68 37,51',
      arm([71,39],'3,8 10,12 20,20 40,34 56,42 60,45 56,49 42,42 20,29 9,21 3,14 | 52,44 56,42 62,42 66,40 70,38 73,40 73,44 69,46 63,47 61,50 69,54 70,57 67,58 59,52 52,50', 30,-48), null,
      arm([27,40],'100,5 100,12 91,20 78,29 55,44 45,50 40,48 44,42 65,29 84,17 96,9 | 26,38 31,38 35,41 38,42 42,41 47,42 46,47 42,49 38,49 33,54 30,55 30,53 36,48 32,47 26,45', -34,43)),
    qs: blade('43,19 60,14 76,26 79,55 76,78 36,85 37,51',
      arm([36,42],'0,6 22,5 26,22 24,30 20,32 21,37 25,37 31,39 36,39 39,42 36,47 30,45 22,43 26,70 31,98 27,100 22,74 17,45 14,41 14,37 17,35 13,25 7,23 0,17', -15,23)),
    ks: blade(crownBody,
      arm([43,38],'0,30 9,30 44,41 47,42 50,40 54,41 55,45 59,47 67,53 70,56 66,60 56,54 50,53 43,58 42,56 46,51 39,52 24,47 10,42 0,39 | 39,34 43,34 49,40 52,44 49,48 45,48 41,45', 44,-40),
      support([65,39],[55,51],'61,34 69,35 68,42 64,47 60,52 58,55 53,56 50,53 52,48 57,45')),
    as: blade('37,20 54,14 73,17 78,46 78,66 36,71 33,53 37,39',
      arm([37,44],'0,20 15,8 28,13 30,23 26,29 29,30 33,30 35,32 39,35 39,41 80,53 80,60 39,45 35,45 31,41 27,39 24,37 16,46 5,43 0,40', 45,-39),
      support([72,39],[65,51],'68,34 77,34 76,41 71,49 70,54 66,56 61,55 61,51 65,47')),
    jk1: blade('39,30 61,22 73,35 75,60 47,69 39,51',
      arm([30,47],'5,33 15,32 25,35 27,38 29,37 33,40 35,44 33,48 30,51 25,48 21,43 17,41 10,40 7,38', 27,-52), null,
      arm([78,55],'76,50 81,48 83,45 86,44 88,41 90,36 97,21 99,24 93,42 91,46 91,49 87,53 84,58 78,60 75,58', -16,30)),
    jk2: blade('43,27 61,21 75,25 81,45 75,66 41,69 41,52',
      arm([32,49],'0,7 29,6 31,17 27,25 27,32 22,34 22,41 28,44 33,46 35,49 31,54 27,52 23,49 26,61 23,63 19,49 17,47 16,43 19,41 16,32 8,31 0,24', -20,32))
  };

  function bow(body, wood, rear, notch, top, bottom, point, supportHand, oldInk) {
    return {body, main:arm(supportHand,wood,0,0), rear, notch, top, bottom, point, oldInk};
  }
  rigs['4c'] = bow('43,21 59,14 80,18 83,36 75,53 78,68 47,68 40,52',
    '9,0 32,0 32,8 22,19 17,27 16,33 20,36 28,37 43,37 45,40 41,45 25,44 17,43 17,54 23,63 28,69 28,77 20,77 21,69 12,59 9,49 9,36 8,31',
    support([85,35],[61,37],'57,33 61,32 66,32 72,31 82,29 88,31 90,34 88,38 82,40 72,40 63,41 58,40'),
    [60,35],[28,3],[24,73],[1,34],[14,38],
    ['29,4 54.5,35 25,74','1,34.5 60,35']);
  rigs['9c'] = bow('43,25 58,18 72,23 83,34 83,47 79,72 42,75 36,58',
    '6,0 32,0 32,7 22,18 17,25 16,32 17,34 28,35 40,35 42,39 37,44 27,43 17,41 16,48 19,60 27,70 27,78 18,77 21,71 12,59 8,49 9,32 9,25',
    support([79,37],[61,35],'57,32 62,30 69,31 76,30 81,32 84,35 83,38 78,41 70,40 64,39 60,40 57,38'),
    [59,33],[28,2],[24,75],[1,33],[14,37],
    ['29,4 51,33 24.5,75','1,33.1 60,33.1']);
  rigs['9s'] = bow('44,17 60,8 77,15 85,31 88,55 79,73 38,75 34,49',
    '8,0 38,0 34,10 24,17 16,23 16,27 20,29 30,29 43,29 44,33 40,38 28,38 17,36 16,42 19,51 27,59 27,69 18,71 20,64 15,56 10,46 8,37',
    support([84,27],[62,29],'58,26 66,24 70,24 80,22 87,22 90,26 89,30 83,33 74,32 66,32 61,32 58,30'),
    [61,28],[30,2],[21,68],[1,28],[14,33],
    ['31.5,4 61,28 22.7,63.5','1,27.9 61,28']);
  rigs['4s'] = bow('44,21 49,13 68,12 79,21 85,34 78,56 43,61 41,44',
    '0,16 14,15 22,8 26,9 26,14 15,18 34,17 52,17 53,20 46,24 41,26 42,30 39,34 36,34 34,26 27,34 24,36 21,34 11,28 8,23 0,25',
    support([80,30],[54,25],'50,21 57,21 63,22 68,25 76,25 82,24 84,29 82,33 76,35 69,32 59,29 53,29 50,27'),
    [51,21],[23,11],[26,34],[1,20],[37,25],
    ['23,11 51,21 26,34','1,20 52,19.5']);
  rigs.jk1.knives = '0,2 43,0 39,24 15,35 5,34';

  // Shoulder, weapon hand, raised hand and wrist turn in the original engraving.
  // The bows have a separate stave pivot, so their elbow is marked explicitly.
  const salute = (shoulder,hand,raised,turn,elbow) => ({shoulder,hand,raised,turn,elbow});
  const salutes = {
    '2c':salute([46,37],[23,56],[31,-4],57), '3c':salute([64,34],[62,9],[50,-6],-12),
    '4c':salute([53,32],[14,38],[39,-5],84,[41,39]), '5c':salute([37,30],[14,31],[40,-3],59),
    '6c':salute([48,34],[34,42],[40,-5],-17), '7c':salute([44,32],[18,52],[30,-6],100),
    '8c':salute([50,32],[36,45],[39,-5],-22), '9c':salute([49,31],[14,37],[50,-4],83,[40,39]),
    tc:salute([51,33],[38,44],[41,-4],-16), jc:salute([57,28],[29,43],[45,-1],45),
    qc:salute([53,27],[21,33],[48,-4],77), kc:salute([46,29],[20,25],[45,-4],65),
    ac:salute([58,35],[42,39],[44,-4],-26),
    '2s':salute([47,29],[27,46],[21,-4],70), '3s':salute([51,27],[24,52],[46,-5],35),
    '4s':salute([51,33],[37,25],[35,-4],8,[37,27]), '5s':salute([44,26],[18,31],[46,-4],70),
    '6s':salute([39,30],[21,33],[41,-5],-54), '7s':salute([56,31],[34,33],[45,-5],14),
    '8s':salute([43,27],[25.2,45.2],[24,-8],74), '9s':salute([53,24],[14,33],[41,-5],85,[41,33]),
    ts:salute([48,27],[33,35],[38,-5],-36), js:salute([70,31],[59,47],[69,-5],-31,[64,46]),
    qs:salute([48,32],[18,40],[45,-4],76), ks:salute([56,27],[50,47],[44,-4],-13),
    as:salute([47,31],[33,37],[38,-5],-22), jk1:salute([71,42],[87,47],[66,-3],-53),
    jk2:salute([45,36],[20,45],[28,-5],77)
  };
  // Milliseconds after the strike ends. Both the vocal accents and the actor use this clock.
  const chantBeats = [960,1490];
  const mouths = {
    '2c':[24,38],'3c':[32,30],'4c':[48,34],'5c':[32,29],'6c':[40,32],'7c':[27,26],'8c':[34,21],
    '9c':[50,30],tc:[38,25],jc:[60,23],qc:[50,24],kc:[52,31],ac:[50,24],
    '2s':[29,20],'3s':[40,20],'4s':[52,19],'5s':[51,19],'6s':[41,20],'7s':[56,25],'8s':[35,19],
    '9s':[53,27],ts:[49,18],js:[41,22],qs:[43,22],ks:[47,16],as:[42,22],jk1:[47,28],jk2:[41,24]
  };

  // Negative space exposed by a fully raised limb, outside the remaining coat or armour.
  const clearSaluteInk = {
    '2c':'0,39 17,40 28,44 32,50 32,59 24,67 0,67',
    '4c':'0,28 39,28 43,34 41,39 40,50 0,50',
    '5c':'0,0 27,0 29,16 25,22 28,26 23,33 27,42 34,47 33,52 0,52',
    '6c':'0,24 35,24 38,38 41,42 40,55 30,59 0,57 | 84,40 93,32 100,32 100,69 77,66 76,55',
    '9c':'0,28 43,28 46,34 41,43 38,49 0,48',
    kc:'0,14 41,14 45,26 40,34 33,41 8,40 0,45',
    '2s':'0,34 33,34 37,41 32,48 14,57 0,63',
    '3s':'0,25 31,25 32,33 27,42 31,48 24,56 17,61 0,60',
    '4s':'0,10 44,10 45,19 48,24 41,27 37,34 0,33',
    '5s':'0,9 35,9 39,23 34,33 39,40 40,47 0,48',
    '6s':'0,1 25,1 30,21 30,31 29,41 34,45 29,50 0,52',
    ts:'0,2 33,2 39,19 35,32 36,40 43,44 40,50 0,51',
    as:'0,10 34,10 37,23 33,34 33,45 38,50 34,54 0,52',
    '9s':'0,25 42,25 46,31 44,42 41,48 0,48',
    jk2:'0,12 35,12 36,26 36,34 41,40 45,49 40,56 32,63 12,65 0,61'
  };

  function canvas(width,height) {
    const result = document.createElement('canvas');
    result.width = width;
    result.height = height;
    return result;
  }
  function points(outline) {
    return outline.trim().split(/\s+/).map(pair => pair.split(',').map(Number));
  }
  function path(context, outline) {
    for (const [i,[x,y]] of points(outline).entries()) {
      if (i === 0) context.moveTo(x,y);
      else context.lineTo(x,y);
    }
  }
  function matte(width,height,outline) {
    const result = canvas(width,height);
    const c = result.getContext('2d',{willReadFrequently:true});
    c.scale(width/100,height/100);
    for (const polygon of outline.split('|')) {
      c.beginPath();
      path(c,polygon);
      c.closePath();
      c.fill();
    }
    return result;
  }
  function layer(source,mask,exclude) {
    const result = canvas(source.width, source.height);
    const c = result.getContext('2d');
    c.drawImage(source,0,0);
    c.globalCompositeOperation='destination-in';
    c.drawImage(mask,0,0);
    if (exclude) {
      c.globalCompositeOperation='destination-out';
      c.drawImage(exclude,0,0);
    }
    return result;
  }

  // Follow disconnected engraved edges to their owning limb. This keeps
  // detached curls, blade tips and thin ink highlights attached to the weapon.
  function finishOutlines(src, bitmaps) {
    const w=src.width, h=src.height, n=w*h;
    const source=src.getContext('2d').getImageData(0,0,w,h).data;
    const masks=bitmaps.map(m=>m.getContext('2d').getImageData(0,0,w,h));
    const owner=new Uint8Array(n), open=new Uint8Array(n), visited=new Uint8Array(n);
    for (let i=0;i<n;i++) {
      const a=i*4+3;
      if (source[a]<=12) continue;
      for (let j=0;j<masks.length;j++) {
        if (masks[j].data[a]>70) { owner[i]=j+1; break; }
      }
      if (!owner[i]) open[i]=1;
    }
    const queue=new Int32Array(n), dirs=[-1,1,-w,w,-w-1,-w+1,w-1,w+1];
    let largest=null;
    const fragments=[];
    for (let i=0;i<n;i++) {
      if (!open[i] || visited[i]) continue;
      visited[i]=1;
      queue[0]=i;
      let tail=1;
      const edges=new Uint32Array(masks.length+1);
      for (let k=0;k<tail;k++) {
        for (const d of dirs) {
          const near=queue[k]+d;
          if (owner[near]) edges[owner[near]]++;
          if (!open[near] || visited[near]) continue;
          visited[near]=1;
          queue[tail++]=near;
        }
      }
      const piece={pixels:queue.slice(0,tail),edges};
      if (!largest || tail>largest.pixels.length) {
        if (largest) fragments.push(largest);
        largest=piece;
      } else fragments.push(piece);
    }
    for (const {pixels,edges} of fragments) {
      // A long pole can cut the silhouette in two. A helmet, coat or boot
      // stays on the body even if the shaft completely crosses its outline.
      if (pixels.length>n*.009) continue;
      let best=0;
      for (let j=1;j<edges.length;j++) if (edges[j]>edges[best]) best=j;
      if (!best) continue;
      const dest=masks[best-1].data;
      for (const p of pixels) dest[p*4+3]=255;
    }
    bitmaps.forEach((m,i)=>m.getContext('2d').putImageData(masks[i],0,0));
  }

  // Restore the coat or breastplate underneath an exposed grip using the
  // neighbouring engraving. A traced torso boundary preserves the silhouette.
  function underneath(source,mask,hull,insideHull=false) {
    const w=source.width, h=source.height;
    const result=canvas(w,h), c=result.getContext('2d',{willReadFrequently:true});
    c.drawImage(source,0,0);
    const pixels=c.getImageData(0,0,w,h), rgba=pixels.data;
    const ink=rgba.slice();
    const cut=mask.getContext('2d').getImageData(0,0,w,h).data;
    const torso=hull.getContext('2d').getImageData(0,0,w,h).data;
    const radius=Math.ceil(Math.min(w,h)*.17);
    // Stop sampling at the contour. Thus a drawn weapon cannot leave an
    // afterimage in the negative space between the arm and the torso.
    const rays=Array.from({length:12},(_,i)=>{
      const rad=i*Math.PI/6, offsets=[];
      for (let d=1;d<=radius;d+=2) offsets.push(Math.round(Math.sin(rad)*d)*w+Math.round(Math.cos(rad)*d));
      return offsets;
    });
    for (let p=0;p<w*h;p++) {
      const at=4*p, alpha=at+3;
      if (!cut[alpha]) continue;
      rgba[alpha]=ink[alpha]*(1-cut[alpha]/255);
      if (insideHull && torso[alpha]<80) continue;
      if (ink[alpha]<90) continue;
      let r=0,g=0,b=0,sum=0,seen=0,hits=0;
      for (let dir=0;dir<rays.length;dir++) {
        const ray=rays[dir];
        for (let k=0;k<ray.length;k++) {
          const q=4*(p+ray[k]);
          if (!(ink[q+3]>65)) break;
          if (cut[q+3]>32 || ink[q+3]<145) continue;
          const weight=1/(2+k);
          r+=ink[q]*weight;g+=ink[q+1]*weight;b+=ink[q+2]*weight;
          sum+=weight;
          seen|=1<<dir;
          hits++;
          break;
        }
      }
      if (!(seen & (seen>>6)) && !(torso[alpha]>112 && hits>=5)) continue;
      const strength=cut[alpha]/255;
      const x=p%w, y=Math.floor(p/w);
      const etch=(Math.sin((x+y*.48)*1.7)+Math.sin((x*.41-y)*1.2))*2;
      rgba[at]=ink[at]*(1-strength)+(r/sum+etch)*strength;
      rgba[at+1]=ink[at+1]*(1-strength)+(g/sum+etch)*strength;
      rgba[at+2]=ink[at+2]*(1-strength)+(b/sum+etch)*strength;
      rgba[alpha]=ink[alpha];
    }
    c.putImageData(pixels,0,0);
    return result;
  }

  const cache = new Map();
  function prepare(img,id) {
    const key=id+'@'+img.naturalWidth;
    if (cache.has(key)) return cache.get(key);
    const rig=rigs[id];
    const scale=Math.min(1,380/Math.max(img.naturalWidth,img.naturalHeight));
    const w=Math.max(1,Math.round(img.naturalWidth*scale));
    const h=Math.max(1,Math.round(img.naturalHeight*scale));
    let src=canvas(w,h);
    src.getContext('2d').drawImage(img,0,0,w,h);
    const portrait=src;
    const body=matte(w,h,rig.body);
    if (rig.oldInk) {
      // Remove the original static string and shaft. The new bowstring is
      // drawn between three moving anchors after the limbs have been posed.
      const [x,y]=rig.point;
      const erased=matte(w,h,`${x-1},${y} ${x+8},${y-3} ${x+9},${y+2.6}`);
      const ec=erased.getContext('2d');
      // matte() leaves its coordinate transform in place.
      ec.lineJoin='round';
      ec.lineCap='round';
      rig.oldInk.forEach((line,i)=>{
        ec.lineWidth=i===0 ? 3.3 : 2.6;
        ec.beginPath();
        path(ec,line);
        ec.stroke();
      });
      const limbs=matte(w,h,rig.rear.outline+' | '+rig.main.outline+' | '+rig.body);
      src=underneath(src,erased,limbs);
    }
    const masks=canvas(w,h), mc=masks.getContext('2d');
    const parts={rig,w,h};
    if (rig.rear) parts.portrait=portrait;
    const names=['main','second','other','rear','knives'].filter(name=>rig[name]);
    const bits=names.map(name=>matte(w,h,rig[name].outline || rig[name]));
    // The Chain Keeper holds one continuous chain in two hands. Separate its
    // free weight and erase both printed spans before posing the gripping arm.
    let clearOutside;
    if (id==='8s') {
      clearOutside=matte(w,h,'0,39 23.4,39 24.4,42.4 24.4,45 23.5,48 24.1,50.3 22,54 17,61 17,65.3 20.2,66.3 22.6,69.4 24,73 25.6,74.2 25.7,76.8 23.2,78 21.3,84 21,87 0,88');
      const weight=matte(w,h,'0,66 9.8,66 10.6,64.6 13.7,64.5 14.7,66 21.9,66 22,71.5 25.3,73.7 25.3,76.3 21.6,78.4 22.3,85 15.4,84.8 13.9,88 10.7,87.6 9.8,84.4 2.4,85 2.2,79.2 0,78');
      parts.weight=layer(src,weight);
      const belt=matte(w,h,'34.1,47.1 38,47.2 42,48.8 47,48.6 51,49.5 55.5,49.2 61,49 67.7,47.8 68.9,48.6 67.1,52.7 61,54.6 53.4,55.5 47.4,55.2 40,54.4 34.2,51.4');
      mc.drawImage(clearOutside,0,0);
      mc.drawImage(belt,0,0);
    }
    finishOutlines(src,bits);
    for (const [i,name] of names.entries()) {
      const bit=bits[i];
      parts[name]=layer(src,bit,masks);
      mc.drawImage(bit,0,0);
    }
    parts.body=underneath(src,masks,body,true);
    // Keep the underpainting inside the stationary silhouette. The pale print
    // edge around a chain or maul must travel with it, too.
    const exposed = id==='8s' ? '0,32 28,32 30,34 30.6,36 33.6,38.2 36.6,39.1 39.7,37.8 41.1,37 43.5,40.3 45.1,43.5 44.3,48.2 42.5,51.8 38,54.8 34.1,58 31.3,62.1 29.3,67 27.6,72.5 25.8,77 24.8,81.5 23.5,85.4 22,88 0,88' :
      id==='8c' ? '0,18 29,18 30.5,32 33,37.8 36.4,40 41,41.4 42.8,43.4 45,47 44.7,51.4 42.4,53.3 38.5,54 34.5,56 31.5,58.3 0,58.3' : null;
    if (exposed) {
      const clean=parts.body.getContext('2d');
      clean.globalCompositeOperation='destination-out';
      clean.drawImage(matte(w,h,exposed),0,0);
      clean.globalCompositeOperation='source-over';
    }
    cache.set(key,parts);
    if (cache.size>8) cache.delete(cache.keys().next().value);
    return parts;
  }
  const inRange=(x,min,max)=>Math.max(min,Math.min(x,max));
  function blend(t) {
    const x=inRange(t,0,1);
    return x*x*(3-2*x);
  }
  const amount=(t,keys)=>StagePhysics.curve(keys,t);
  const windKeys=[[0,0],[.13,.22],[.41,1],[.48,1],[.64,0],[1,0]];
  const strikeKeys=[[0,0],[.48,0],[.645,1],[.70,.96],[.84,.23],[.95,0],[1,0]];
  const secondKeys=[[0,0],[.44,0],[.54,.65],[.63,0],[.72,1],[.87,.18],[1,0]];
  // A chain transmits tension, but the hand cannot instantly reverse its
  // weight. Sample the driven swing once so playback is frame-rate independent.
  const flailSwing=(()=>{
    const intent=[[0,0],[.38,-.47],[.46,-.49],[.60,1.23],[.68,.99],[.87,0],[1.55,0]];
    const angles=[0];
    let a=0,v=0;
    for(let i=1;i<=372;i++) {
      v+=((amount(i/240,intent)-a)*388-18*v)/240;
      a+=v/240;angles.push(a);
    }
    return t=>{
      const n=Math.min(angles.length-1,t*240),i=Math.floor(n);
      return angles[i]+((angles[i+1]??angles[i])-angles[i])*(n-i);
    };
  })();
  function rotate(point,pivot,angle) {
    const dx=point[0]-pivot[0], dy=point[1]-pivot[1];
    return [pivot[0]+Math.cos(angle)*dx-Math.sin(angle)*dy,
      pivot[1]+Math.sin(angle)*dx+Math.cos(angle)*dy];
  }
  function chainSpan(c,w,from,control,to,count) {
    function point(t) {
      const u=1-t;
      return [u*u*from[0]+2*t*u*control[0]+t*t*to[0],
        u*u*from[1]+2*t*u*control[1]+t*t*to[1]];
    }
    for (let i=0;i<count;i++) {
      const a=point(i/count),b=point((i+1)/count);
      const radius=Math.hypot(b[0]-a[0],b[1]-a[1])*.62;
      const depth=w*(i%2 ? .008 : .018);
      c.save();
      c.translate((a[0]+b[0])/2,(a[1]+b[1])/2);
      c.rotate(Math.atan2(b[1]-a[1],b[0]-a[0]));
      c.beginPath(); c.ellipse(0,0,radius,depth,0,0,Math.PI*2);
      c.strokeStyle='#282423'; c.lineWidth=w*.014; c.stroke();
      c.beginPath(); c.ellipse(0,-w*.002,radius,depth,0,Math.PI,Math.PI*1.86);
      c.strokeStyle='#c1b69d'; c.lineWidth=w*.0048; c.stroke();
      c.restore();
    }
  }
  // When a fighter loses their grip or guard, gravity lowers the weapon
  // around its arm joint until the shaft or blade would meet the floor.
  function limbOutline(parts,id) {
    parts.limbEdges??={};
    return parts.limbEdges[id]??=StagePhysics.outline(parts[id]).map(([x,y])=>[x*parts.w,y*parts.h]);
  }
  function restingArm(parts,id,pivot,ground) {
    parts.restAngles??={};
    if(id in parts.restAngles) return parts.restAngles[id];
    const {w,h}=parts,[px,py]=pivot,turn=ground.endTurn;
    const depth=ground.endDepth-(px-w/2)*Math.sin(turn)-(py-h/2)*Math.cos(turn);
    const points=limbOutline(parts,id).map(([x,y])=>[x-px,y-py]);
    let best=Infinity,angle=0;
    for(let deg=-173;deg<=173;deg+=2) {
      const a=deg*Math.PI/180,s=Math.sin(turn+a),c=Math.cos(turn+a);
      let energy=0,weight=0,penetration=0;
      for(const [x,y] of points) {
        const load=Math.max(1,Math.hypot(x,y)),dy=x*s+y*c,dx=x*c-y*s;
        energy+=load*((depth-dy)**2+Math.max(0,dx)*h*.36);
        weight+=load;penetration=Math.max(penetration,dy-depth);
      }
      const cost=energy/Math.max(1,weight)+penetration**2*55+(a*h*.035)**2;
      if(cost<best) {best=cost;angle=a;}
    }
    return parts.restAngles[id]=angle;
  }
  function lowerArm(parts,id,pivot,ground,from) {
    const target=from+(restingArm(parts,id,pivot,ground)-from)*ground.limp;
    const [px,py]=pivot,points=limbOutline(parts,id),sn=Math.sin(ground.rotation),cs=Math.cos(ground.rotation);
    const jointX=(px-parts.w/2)*cs-(py-parts.h/2)*sn;
    const jointY=(px-parts.w/2)*sn+(py-parts.h/2)*cs;
    function penetration(a) {
      const c=Math.cos(ground.rotation+a),s=Math.sin(ground.rotation+a);
      let error=0;
      for(const [x,y] of points) {
        const wx=jointX+(x-px)*c-(y-py)*s,wy=jointY+(x-px)*s+(y-py)*c;
        error=Math.max(error,wy-ground.depth,wx-ground.right,ground.left-wx);
      }
      return error;
    }
    const last=ground.angles[id]??from;
    let best=target,cost=8*penetration(target)+Math.abs(last-target);
    // The butt of a pike can hit first. Let it pivot in the hands as the
    // knees fold, keeping the shaft on the same side of its contact point.
    if(penetration(target)>.3) for(const sign of [-1,1]) {
      let previous=target;
      for(let i=1;i<=60;i++) {
        let a=target+sign*i*Math.PI/60;
        const excess=penetration(a);
        if(excess<.3) {
          for(let j=0;j<5;j++) {
            const mid=(a+previous)/2;
            if(penetration(mid)<.3) a=mid;else previous=mid;
          }
        }
        const score=8*excess+Math.abs(a-target)+.8*Math.abs(a-last);
        if(score<cost) {best=a;cost=score;}
        if(excess<.3) break;
        previous=a;
      }
    }
    ground.angles[id]=best;
    return best;
  }
  function paint(parts,c,t,idle,reaction,elapsed=t,ground=null,armsOnly=false) {
    const {rig,w,h}=parts;
    const pos=([x,y])=>[x*w/100,y*h/100];
    const wind=idle ? .31*Math.sin(Math.PI*t)**2 : amount(t,windKeys) + reaction;
    const hit=idle ? 0 : amount(t,strikeKeys);
    function turn(part,tuning,angle) {
      const p=pos(tuning.pivot);
      c.save();
      c.translate(...p);
      c.rotate(angle);
      c.drawImage(part,-p[0],-p[1]);
      c.restore();
    }
    // Keep the elbow attached and aim the wrist at its grip on the moving shaft.
    function reach(part,tuning,from,to) {
      const p=pos(tuning.pivot);
      const oldAngle=Math.atan2(from[1]-p[1],from[0]-p[0]);
      const newAngle=Math.atan2(to[1]-p[1],to[0]-p[0]);
      const ratio=Math.hypot(to[0]-p[0],to[1]-p[1])/Math.max(1,Math.hypot(from[0]-p[0],from[1]-p[1]));
      c.save();
      c.translate(...p);
      c.rotate(newAngle);
      c.scale(inRange(ratio,.48,1.55),1);
      c.rotate(-oldAngle);
      c.drawImage(part,-p[0],-p[1]);
      c.restore();
    }
    if(!armsOnly) c.drawImage(parts.body,0,0);
    if (rig.rear) {
      const crossbow=rig===rigs['4s'];
      const draw=idle ? wind : amount(t,[[0,0],[.11,-.55],[.40,1],[.47,1],[.52,.1],[.63,0],[1,0]]);
      const release=idle ? 0 : amount(t,[[0,0],[.47,0],[.515,1],[.54,.91],[.58,.99],[.68,1],[1,1]]);
      const recoil=idle ? 0 : amount(t,[[0,0],[.46,0],[.53,1],[.64,.64],[.82,0],[1,0]]);
      const front=pos(rig.main.pivot), top=pos(rig.top), bottom=pos(rig.bottom);
      const notch=pos(rig.notch);
      const drawLength=(crossbow?.067:.125)*w;
      const handOffset=draw*drawLength+recoil*drawLength*.9;
      const extension=(crossbow?.007:.025)*w*draw;
      const tipFlex=(crossbow?.013:.044)*w*draw;
      const rearGrip=pos(rig.rear.grip);
      const shoulder=[Math.max(w*.43,front[0]),front[1]];
      const lower=ground ? lowerArm(parts,'main',shoulder,ground,0) : 0;
      c.save();
      c.translate(...shoulder);c.rotate(lower);c.translate(-shoulder[0],-shoulder[1]);
      c.translate(...front);
      c.rotate(reaction*.28*(ground ? 1-ground.limp : 1));
      c.translate(-front[0],-front[1]);
      // A bending stave is a continuous engraving. Each horizontal strip
      // bends by its distance from the bow hand, leaving the grip rigid.
      const strip=3;
      for (let y=0;y<h;y+=strip) {
        const half=y<front[1] ? front[1]-top[1] : bottom[1]-front[1];
        const bend=Math.min(1,Math.abs(y-front[1])/Math.max(1,half));
        const length=Math.min(strip,h-y);
        c.drawImage(parts.main,0,y,w,length,tipFlex*bend*bend-extension,y,w,length);
      }
      top[0]+=tipFlex-extension;
      bottom[0]+=tipFlex-extension;
      const taut=top[0]+(bottom[0]-top[0])*(notch[1]-top[1])/(bottom[1]-top[1]);
      const nock=[(notch[0]+handOffset)*(1-release)+taut*release,notch[1]];
      c.beginPath();
      c.moveTo(...top);
      c.lineTo(...nock);
      c.lineTo(...bottom);
      c.strokeStyle='#5c4a37';
      c.lineWidth=Math.max(.86,w*.0029);
      c.stroke();
      if (idle || t<.496) {
        const point=pos(rig.point);
        point[0]+=nock[0]-notch[0];
        c.save();
        c.translate(...point);
        c.rotate(Math.atan2(nock[1]-point[1],nock[0]-point[0]));
        const length=Math.hypot(nock[0]-point[0],nock[1]-point[1]);
        c.fillStyle='#705334';
        c.fillRect(w*.028,-h*.0035,length-w*.028,h*.007);
        c.strokeStyle='#332d27';
        c.lineWidth=Math.max(1,w*.003);
        c.fillStyle='#aaa18a';
        c.beginPath();
        c.moveTo(0,0); c.lineTo(w*.058,-h*.014); c.lineTo(w*.052,h*.013); c.closePath();
        c.fill(); c.stroke();
        c.fillStyle='#c2b18e';
        c.beginPath();
        c.moveTo(length,-h*.012); c.lineTo(length-w*.048,-h*.012);
        c.lineTo(length-w*.056,0); c.lineTo(length-w*.035,h*.009); c.lineTo(length,0);
        c.closePath(); c.fill();
        c.restore();
      }
      c.restore();
      const hand=[rearGrip[0]+handOffset,rearGrip[1]-(draw*.012+reaction*.065)*h];
      if(ground) {
        const pivot=pos(rig.rear.pivot);
        const relaxed=rotate(rearGrip,pivot,lowerArm(parts,'rear',pivot,ground,0));
        for(let i=0;i<2;i++) hand[i]+=(relaxed[i]-hand[i])*ground.limp;
      }
      reach(parts.rear,rig.rear,rearGrip,hand);
      return;
    }
    const rad=Math.PI/180;
    const strikeAngle=(rig.main.wind*wind+rig.main.strike*hit)*rad;
    const angle=ground ? lowerArm(parts,'main',pos(rig.main.pivot),ground,strikeAngle) : strikeAngle;
    if (parts.weight) {
      const pivot=pos(rig.main.pivot);
      const grip=rotate(pos([25.2,45.2]),pivot,angle);
      const inner=rotate(pos([34.6,49.4]),pivot,angle);
      const fixed=pos([68.7,50.3]);
      chainSpan(c,w,inner,[(inner[0]+fixed[0])/2,Math.max(inner[1],fixed[1])+h*.048],fixed,8);
      const swing=idle ? -.40*wind : flailSwing(elapsed)-reaction*.15;
      const rotation=ground?.rotation || 0;
      const length=Math.hypot(w*.12,h*.296), bearing=Math.atan2(-w*.12,h*.296)-swing+rotation*.84;
      const delta=[Math.sin(bearing)*length,Math.cos(bearing)*length];
      const ball=[grip[0]+delta[0],grip[1]+delta[1]];
      if(ground) {
        const distance=(ball[0]-w/2)*Math.sin(rotation)+(ball[1]-h/2)*Math.cos(rotation);
        const sink=Math.max(0,distance+w*.105-ground.depth);
        ball[0]-=sink*Math.sin(rotation);ball[1]-=sink*Math.cos(rotation);
      }
      const weightAngle=swing*.82-rotation*.84;
      const neck=rotate([ball[0]-w*.003,ball[1]-h*.087],ball,weightAngle);
      const sag=idle ? .058 : .058*(1-Math.min(1,Math.abs(swing)));
      chainSpan(c,w,grip,[(grip[0]+neck[0])/2-w*sag,(grip[1]+neck[1])/2-h*.037],neck,6);
      c.save();c.translate(...ball);c.rotate(weightAngle);
      c.translate(-w*.132,-h*.748);c.drawImage(parts.weight,0,0);c.restore();
    }
    if (parts.other) {
      const grip=pos(rig.other.grip);
      const target=rotate(grip,pos(rig.main.pivot),angle);
      if(ground) {
        const rest=rotate(grip,pos(rig.other.pivot),restingArm(parts,'other',pos(rig.other.pivot),ground));
        for(let i=0;i<2;i++) target[i]+=(rest[i]-target[i])*ground.limp;
      }
      reach(parts.other,rig.other,grip,target);
    }
    if (parts.second) {
      const backhand=idle?0:amount(t,secondKeys);
      const turnAngle=(rig.second.wind*wind+rig.second.strike*backhand)*rad;
      const lowered=ground ? lowerArm(parts,'second',pos(rig.second.pivot),ground,turnAngle) : turnAngle;
      turn(parts.second,rig.second,lowered);
    }
    if (parts.knives) {
      c.save();
      c.translate(w*.20,h*.23);
      c.rotate((wind*13-hit*24)*rad);
      c.translate(-w*.20,-h*(.23+.033*hit));
      c.drawImage(parts.knives,0,0);
      c.restore();
    }
    turn(parts.main,rig.main,angle);
  }

  function prepareSalute(parts,id) {
    if (parts.salute) return parts.salute;
    const {w,h,rig}=parts,pose=salutes[id];
    const pos=([x,y])=>[x*w/100,y*h/100];
    // The Bell Jester still has the spare knife in the other hand after his throw.
    const handPart=id==='jk1' ? 'second' : 'main';
    const base=parts[handPart];
    const bodyMask=canvas(w,h);
    function sleeve(shoulder,elbow) {
      const mask=canvas(w,h),ctx=mask.getContext('2d');
      ctx.lineCap='round';
      ctx.lineWidth=Math.min(w,h)*.088;
      ctx.beginPath();ctx.moveTo(...shoulder);ctx.lineTo(...elbow);ctx.stroke();
      bodyMask.getContext('2d').drawImage(mask,0,0);
      const ink=layer(parts.body,mask);
      // A folded arm can hide the underside of its own sleeve in the print.
      // Paint that lining behind the engraving so extending it never opens a gap.
      const brush=ink.getContext('2d'),pixels=brush.getImageData(0,0,w,h).data;
      const rgb=[0,0,0];let count=0;
      for (let i=0;i<pixels.length;i+=16) if (pixels[i+3]>160) {
        for (let k=0;k<3;k++) rgb[k]+=pixels[i+k];
        count++;
      }
      const lining=rgb.map(v=>count ? Math.round(v/count) : 76);
      const dx=elbow[0]-shoulder[0],dy=elbow[1]-shoulder[1],length=Math.hypot(dx,dy),r=Math.min(w,h)*.041;
      brush.save();brush.globalCompositeOperation='destination-over';
      brush.translate(...shoulder);brush.rotate(Math.atan2(dy,dx));
      const shade=brush.createLinearGradient(0,-r,0,r);
      for (const [at,light] of [[0,.62],[.32,1.20],[.64,1.04],[1,.66]]) {
        shade.addColorStop(at,'rgb('+lining.map(v=>Math.round(v*light)).join(',')+')');
      }
      brush.fillStyle=shade;brush.beginPath();brush.moveTo(-r*.35,-r*.79);
      brush.quadraticCurveTo(length*.45,-r*1.16,length+r*.20,-r*.69);
      brush.lineTo(length+r*.25,r*.69);brush.quadraticCurveTo(length*.42,r*.96,-r*.35,r*.86);
      brush.closePath();brush.fill();brush.restore();
      return {shoulder,elbow,ink};
    }
    const elbow=pos(pose.elbow || rig[handPart].pivot),hand=pos(pose.hand);
    const upper=sleeve(pos(pose.shoulder),elbow);
    let supportArm;
    if (rig.other) {
      const [x,y]=rig.other.pivot;
      supportArm=sleeve(pos([x-11,y-12]),pos(rig.other.pivot));
      supportArm.grip=pos(rig.other.grip);
    }
    const body=underneath(parts.body,bodyMask,matte(w,h,rig.body),true);
    const brush=body.getContext('2d');
    if (clearSaluteInk[id]) {
      brush.globalCompositeOperation='destination-out';
      brush.drawImage(matte(w,h,clearSaluteInk[id]),0,0);
      brush.globalCompositeOperation='source-over';
    }
    if (rig.rear) {
      // Recover the face above the string from the original print. At rest the
      // bow hand and an arrow overlap this small patch of underpainting.
      const faces={
        '4c':'44,21 54,16 60,19 58,29 53,34 46,32 43,28',
        '9c':'48,21 57,19 63,23 62,30 55,33 50,30',
        '9s':'49,18 56,14 63,17 63,23 60,29 54,29 51,26',
        '4s':'48,13 54,11 63,15 62,22 57,24 51,21 48,19'
      };
      brush.save();brush.scale(w/100,h/100);brush.beginPath();path(brush,faces[id]);brush.clip();
      brush.drawImage(parts.portrait,0,0,100,100);brush.restore();
    }
    if (id==='qc' || id==='qs') {
      // Repair the narrow strip behind the staff only where cloth borders both sides.
      const pixels=brush.getImageData(0,0,w,h),rgba=pixels.data;
      for (let y=Math.floor(h*.46);y<h;y++) {
        for (let x=Math.floor(w*.12);x<w*.34;x++) {
          const at=(y*w+x)*4;
          if (rgba[at+3]>100) continue;
          let right=x;
          while (right<w*.41 && rgba[(y*w+right)*4+3]<=100) right++;
          const n=right-x,left=at-4,end=at+n*4;
          if (n<w*.076 && rgba[left+3]>128 && rgba[end+3]>128) {
            for (let i=0;i<n;i++) for (let k=0;k<4;k++)
              rgba[at+i*4+k]=rgba[left+k]+(rgba[end+k]-rgba[left+k])*(i+1)/(n+1);
          }
          x=right;
        }
      }
      brush.putImageData(pixels,0,0);
    }
    let weapon=base;
    if (rig.rear) {
      // The fired bow goes up with its relaxed string, still fixed at both tips.
      weapon=canvas(w,h);
      const c=weapon.getContext('2d');
      c.strokeStyle='#5c4a37';c.lineWidth=Math.max(.86,w*.0029);
      c.beginPath();c.moveTo(...pos(rig.top));c.lineTo(...pos(rig.bottom));c.stroke();
      c.drawImage(base,0,0);
    }
    return parts.salute={hand,raised:pos(pose.raised),mouth:pos(mouths[id]),angle:pose.turn*Math.PI/180,
      body,upper,supportArm,weapon,spare:id==='jk1' ? parts.main : parts.second};
  }

  // Map the actual engraved sleeve between two joints, retaining its width.
  function drawSleeve(c,ink,a,b,from,to) {
    const dx=b[0]-a[0],dy=b[1]-a[1],tx=to[0]-from[0],ty=to[1]-from[1];
    c.save();c.translate(...from);c.rotate(Math.atan2(ty,tx));
    const length=Math.hypot(tx,ty),seam=ink.height*.029;
    c.beginPath();c.rect(-seam,-ink.height,length+2*seam,2*ink.height);c.clip();
    c.scale(length/Math.max(1,Math.hypot(dx,dy)),1);
    c.rotate(-Math.atan2(dy,dx));c.drawImage(ink,-a[0],-a[1]);c.restore();
  }

  function paintSalute(parts,c,id,after) {
    const {w,h}=parts;
    const {body,upper,weapon,hand,angle,raised,supportArm,spare,mouth}=prepareSalute(parts,id);
    const lift=blend((after-120)/760);
    const accent=chantBeats.reduce((sum,beat)=>sum+amount(after-beat,
      [[-85,0],[-30,-.24],[72,1],[185,.5],[368,0]]),0);
    const arc=Math.sin(Math.PI*lift);
    const wrist=[hand[0]+(raised[0]-hand[0])*lift-w*.10*arc,
      hand[1]+(raised[1]-hand[1])*lift-h*.023*accent];
    const turn=angle*lift+.11*arc+.025*accent;
    function onWeapon(point) {
      const q=rotate(point,hand,turn);
      return [q[0]+wrist[0]-hand[0],q[1]+wrist[1]-hand[1]];
    }
    c.save();
    // Ease the framing back around the planted feet to leave space for the weapon.
    const fit=1-.19*lift;
    c.translate(w*.5,h);c.scale(fit,fit*(1+.014*accent));c.translate(-w*.5,-h);
    c.drawImage(body,0,0);
    // Two woodcut breath marks open from the mouth on each voiced syllable.
    if (accent>.04) {
      c.save();c.translate(...mouth);c.globalAlpha=.78*accent;
      c.fillStyle='#70513e';
      for (const rise of [-.039,.006]) {
        const len=w*(.041+.082*accent);
        c.beginPath();c.moveTo(-w*.035,h*rise*.28);
        c.quadraticCurveTo(-len*.74,h*rise*.84-h*.014,-len,h*rise);
        c.quadraticCurveTo(-len*.74,h*rise*.84-h*.027,-w*.035,h*rise*.28);
        c.fill();
      }
      c.restore();
    }
    if (parts.rear) c.drawImage(parts.rear,0,0);
    if (spare) c.drawImage(spare,0,0);
    if (parts.knives && lift<1) {
      c.save();c.globalAlpha=1-lift;c.drawImage(parts.knives,0,0);c.restore();
    }
    const elbow=onWeapon(upper.elbow);
    drawSleeve(c,upper.ink,upper.shoulder,upper.elbow,upper.shoulder,elbow);
    if (supportArm) {
      const {shoulder,elbow:rest,grip,ink}=supportArm;
      const target=onWeapon(grip);
      // Bend the supporting elbow on the same side of the shoulder–grip line
      // as in the print. Both wrists follow the shaft through the entire arc.
      const dx=target[0]-shoulder[0],dy=target[1]-shoulder[1],distance=Math.max(1,Math.hypot(dx,dy));
      const a=Math.hypot(rest[0]-shoulder[0],rest[1]-shoulder[1]),b=Math.hypot(grip[0]-rest[0],grip[1]-rest[1]);
      const along=inRange((a*a-b*b+distance*distance)/(2*distance),0,distance);
      const side=Math.sign((grip[0]-shoulder[0])*(rest[1]-shoulder[1])-(grip[1]-shoulder[1])*(rest[0]-shoulder[0]));
      const bend=side*Math.sqrt(Math.max(0,a*a-along*along));
      const joint=[shoulder[0]+(dx*along-dy*bend)/distance,shoulder[1]+(dy*along+dx*bend)/distance];
      drawSleeve(c,ink,shoulder,rest,shoulder,joint);
      drawSleeve(c,parts.other,rest,grip,joint,target);
    }
    if (parts.weight) {
      const inner=onWeapon([w*.346,h*.494]),fixed=[w*.687,h*.503];
      chainSpan(c,w,inner,[(inner[0]+fixed[0])/2,Math.max(inner[1],fixed[1])+h*.048],fixed,8);
      const length=Math.hypot(w*.12,h*.296);
      const swing=chantBeats.reduce((sum,beat)=>sum+amount(after-beat,
        [[-240,0],[-120,.32],[110,1],[240,.87],[460,0]]),0);
      const bearing=Math.atan2(-w*.12,h*.296)-1.25*arc-.32*lift-1.52*swing;
      const ball=[wrist[0]+Math.sin(bearing)*length,wrist[1]+Math.cos(bearing)*length];
      const neck=[ball[0]-Math.sin(bearing)*h*.08,ball[1]-Math.cos(bearing)*h*.08];
      chainSpan(c,w,wrist,[(wrist[0]+neck[0])/2-w*.042,(wrist[1]+neck[1])/2],neck,6);
      c.save();c.translate(...ball);c.rotate(-bearing-.34);c.drawImage(parts.weight,-w*.132,-h*.748);c.restore();
    }
    c.translate(...wrist);c.rotate(turn);c.drawImage(weapon,-hand[0],-hand[1]);
    c.restore();
  }

  const active=new WeakMap();
  const padding=.27;
  function animate(mount,id,mode,duration=900,ending=null,startTime=null) {
    active.get(mount)?.cancel();
    const img=mount?.querySelector('img');
    if (!img || !rigs[id]) return {finished:Promise.resolve(), cancel(){}};
    let frame, surface, observer, stopFall, pendingFall, paintFall, done=false, complete;
    const finished=new Promise(resolve=>{complete=resolve;});
    const animation={finished,cancel,collapse(start,impact) {
      pendingFall={start,impact};
      if(paintFall) paintFall();
    }};
    active.set(mount,animation);
    function cancel() {
      if (done) return;
      done=true;
      cancelAnimationFrame(frame);
      stopFall?.();
      observer?.disconnect();
      surface?.remove();
      img.classList.remove('rig-underprint');
      active.delete(mount);
      complete();
    }
    function begin() {
      if (done || !mount.isConnected || !img.naturalWidth) { cancel(); return; }
      const parts=prepare(img,id);
      const {w,h}=parts;
      const extraX=Math.ceil(w*padding), extraY=Math.ceil(h*padding);
      surface=canvas(w+extraX*2,h+extraY*2);
      surface.className='rig-surface';
      surface.dataset.figure=id;
      surface.dataset.gesture=mode;
      surface.setAttribute('aria-hidden','true');
      function fitPrint() {
        const fit=Math.min(mount.clientWidth/w,mount.clientHeight/h);
        surface.style.width=surface.width*fit+'px';
        surface.style.height=surface.height*fit+'px';
        if (mode==='strike') surface.style.top=(mount.clientHeight-h*fit/2)+'px';
      }
      fitPrint();
      observer=new ResizeObserver(fitPrint);
      observer.observe(mount);
      const c=surface.getContext('2d');
      c.translate(extraX,extraY);
      mount.append(surface);
      img.classList.add('rig-underprint');
      const start=startTime ?? performance.now();
      const slot=mount.closest('.guardian-opponent'),stage=slot?.parentElement;
      paintFall=()=>{
        cancelAnimationFrame(frame);
        const {start:hit,impact}=pendingFall;
        const initial=(hit-start-duration-160)/520;
        const arms=(brush,t,ground)=>paint(parts,brush,1,false,-.72*blend(initial+t/.52),
          (hit-start+t*1000)/duration,ground,true);
        stopFall=FallRig.play(stage,slot,parts,arms,hit,impact);
      };
      function draw(now) {
        if (done || !mount.isConnected) { cancel(); return; }
        const elapsed=now-start;
        const t=inRange(elapsed/duration,0,1);
        const aftermath=ending ? inRange((elapsed-duration-160)/520,0,1) : 0;
        const reaction=ending==='fallen' ? -.72*blend(aftermath) : 0;
        c.clearRect(-extraX,-extraY,surface.width,surface.height);
        const after=elapsed-duration;
        if (ending==='victory' && after>=120) {
          paintSalute(parts,c,id,after);
        } else paint(parts,c,t,mode==='idle',reaction,elapsed/duration);
        const moving=ending==='victory' ? after<chantBeats.at(-1)+370 : t<1 || (ending && aftermath<1);
        if (moving) frame=requestAnimationFrame(draw);
        else if (ending) complete();
        else cancel();
      }
      if(pendingFall) paintFall(); else draw(performance.now());
    }
    if (img.complete && img.naturalWidth) begin();
    else img.decode().then(begin,cancel);
    return animation;
  }
  function warmNext(room) {
    for(const img of room.querySelectorAll('.enemy-portrait')) {
      const id=img.closest('[data-card]')?.dataset.card;
      if(!id || !img.naturalWidth || cache.has(id+'@'+img.naturalWidth)) continue;
      FallRig.prepare(prepare(img,id));
      return true;
    }
    return false;
  }
  return {animate,warmNext,chantBeats};
})();
