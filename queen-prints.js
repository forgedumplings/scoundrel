// Paths follow the original engravings in percent of the untrimmed print.
// The robe, the hanging sleeve and the staff can all occupy the same pixels at rest.
const QueenPrints = (() => {
  const prints = {
    qc: {
      body: 'M39 0H100V100H0V87Q12 85.7 17.7 87.1Q20.5 88.1 21.5 87.8Q23.2 87.4 24.5 85.4Q27.1 81.4 32 76Q36 70 39 63Q42 54 45 44Q46 39 45 36Q43 33 43 30L41 29Z',
      staff: 'M0 0H35V27L22 28L23.3 29.8L22.6 35.4L22.7 37.6L24 40.3L24 81L22.2 85.6L22.1 89.6L21.4 92.3L20.7 91.3L20 88.4L19.6 85.6L9 84V35L0 28Z',
      arm: 'M21.8 29.9Q24.5 30.2 28.1 31.1Q33 29.2 35.1 30Q40 29.1 44.4 29.9L46 35.9Q38 38.4 30.1 36Q25.2 34.8 21.4 34.5Z',
      drape: 'M27.3 31.7Q29.8 29.2 32.7 30Q34.3 28.4 37 30.2Q39.6 29.8 43.6 30L48.3 29.1Q48.3 34.7 46.1 38.7Q43.2 43.5 42.7 48.3Q41.3 56.6 38.7 62.3Q36.2 69.6 32.5 73.4Q30.3 72.6 28.3 73.8L26.1 77.5Q23.2 76 24.7 70.5L26.5 63Q23.8 56.8 26.1 50.8Q28.5 44.5 26.7 36.2Z',
      // The shaft disappears into the flowers here. Extend the exposed leaf pattern across it.
      repair: 'M18.8 81L23.3 81L23.5 93.5L19.2 93.5Z'
    },
    qs: {
      body: 'M30 0H100V100H0V55L13.2 52.1Q21.2 50.6 26.1 46.6Q28.3 43.8 29.7 40.4L26.8 41L28.5 38.1L24.7 39.1L26.4 36.9L23.4 38.3L25.5 34.5L22.6 35.3L24.3 32.3L23.4 30.3L28.9 24.2Z',
      staff: 'M0 0H28V23L22 26L19.6 29L20.2 34.8Q22.4 35.6 22.6 39.2L22 42.3L20.4 42.8L20.5 45L21.6 54.6L23.4 66L25.2 77.3L27.3 88.6L28.6 94.6L28.3 97.5L27.4 97.6L26.1 95L25.4 89L23.4 77.7L21.8 66.3L20 55L18.4 44.1L17.9 42.3Q16.8 42 16.4 40.6L16.5 36.2L16.1 30.2L11.2 27.5L4 22Z',
      arm: 'M21.9 38.1Q26.7 39.9 30.2 39.5Q33.8 38.9 37.2 39.6Q39.1 42.1 38.1 44.5Q35.3 47.6 30.1 45.6L21.4 42.5Z',
      face: 'M39.6 16.2Q43 10.6 49.3 11.3Q54.7 12.6 56 18.4Q57.3 23.9 52.4 26.1L49 27.1L46.1 30.8L42.8 26.1Q39.5 25.4 39.6 23L39 21.9L39.5 20.8L38.9 20.4L40.4 18.8Z',
      // A clean section of the adjacent black cloak under the straight sceptre.
      repair: 'M18.2 43.1L20.7 43.1Q22.2 57.3 24.2 69.3L27.8 89.3L29.1 95.7L28.8 98.8L26.5 98.5L25.5 94.8L21.2 69.5Q19.7 57.5 18.2 43.1Z'
    }
  };

  function prepare(id,portrait,canvas) {
    const paths=prints[id],w=portrait.width,h=portrait.height;
    function cut(outline) {
      const result=canvas(w,h),ctx=result.getContext('2d');
      ctx.save();ctx.scale(w/100,h/100);ctx.clip(new Path2D(outline));
      ctx.drawImage(portrait,0,0,100,100);ctx.restore();return result;
    }
    const body=cut(paths.body),staff=cut(paths.staff),main=cut(paths.arm);
    const brush=body.getContext('2d');
    brush.save();brush.scale(w/100,h/100);brush.clip(new Path2D(paths.body));
    // Bridge the thin occlusion using the painted folds on both sides of
    // each scanline. At the hem the same operation also restores transparency.
    const mask=canvas(w,h),m=mask.getContext('2d',{willReadFrequently:true});
    m.scale(w/100,h/100);m.fill(new Path2D(paths.repair));
    const region=m.getImageData(0,0,w,h).data;
    const source=portrait.getContext('2d').getImageData(0,0,w,h).data;
    const pixels=m.createImageData(w,h);
    for(let y=0;y<h;y++) {
      const row=y*w;
      let left=0,right=w-1;
      while(left<w && !region[(row+left)*4+3]) left++;
      if(left===w) continue;
      while(!region[(row+right)*4+3]) right--;
      for(let x=left;x<=right;x++) {
        const t=(x-left+.5)/(right-left+1),at=(row+x)*4;
        const l=(row+left-1-Math.round((x-left)*.38))*4,r=(row+right+1+Math.round((right-x)*.38))*4;
        const a=(1-t)*source[l+3],b=t*source[r+3];
        for(let ch=0;ch<3;ch++) pixels.data[at+ch]=(a*source[l+ch]+b*source[r+ch])/(a+b||1);
        pixels.data[at+3]=a+b;
      }
    }
    m.putImageData(pixels,0,0);
    brush.save();brush.clip(new Path2D(paths.repair));brush.clearRect(0,0,100,100);
    brush.drawImage(mask,0,0,100,100);brush.restore();
    if (id==='qs') {
      // Where the red forearm used to cross the mantle, continue the fabric
      // upwards from below the arm. Preserve the feather tips above the cuff.
      brush.save();
      brush.clip(new Path2D('M22.8 38.9Q28.5 40.6 31.3 39.4Q34.8 38.5 38.9 39.4L40.1 41.2Q39.2 44.1 37.3 47.2L35.6 55H22Z'));
      brush.clearRect(20,37,23,19);
      brush.drawImage(portrait,0,h*.475,w,h*.075,0,38,100,17);
      brush.restore();
      // One overlapping row of feathers softens the join at the shoulder.
      brush.save();
      brush.clip(new Path2D('M30.4 36.9L40.6 37.2L38.4 40.3L36.5 41.9L37.2 39.7L33.8 42.5L34.4 40.6L30.8 42.5L31.5 40.3L27.2 41.9L29.7 39.5L26 40.3Z'));
      brush.drawImage(portrait,.35,2.6,100,100);brush.restore();
    }
    brush.restore();
    main.getContext('2d').drawImage(staff,0,0);
    return {body,main,staff,drape:paths.drape ? cut(paths.drape) : null,face:paths.face ? cut(paths.face) : null};
  }

  // The sleeve opening follows the forearm and shoulder. Its long hem
  // hangs downward, gathering into a narrower fold as the arm goes up.
  function sleeve(ctx,parts,near,far,sway) {
    const {w,h,drape}=parts;
    const left=[w*.2895,h*.3366],right=[w*.516,h*.3332];
    const verticalX=.12*sway,verticalY=1-.1*Math.abs(sway);
    const dx=right[0]-left[0],dy=right[1]-left[1];
    const a=Math.max(.24,(far[0]-near[0]-verticalX*dy)/dx);
    const b=(far[1]-near[1]-verticalY*dy)/dx;
    ctx.save();ctx.translate(...far);ctx.transform(a,b,verticalX,verticalY,0,0);
    ctx.drawImage(drape,-right[0],-right[1]);ctx.restore();
  }
  return {prepare,sleeve};
})();
