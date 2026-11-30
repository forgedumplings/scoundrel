const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'salute-pose.js'), 'utf8');
const rig = vm.runInNewContext(source + '\nSalutePose');
const distance = (a,b) => Math.hypot(a[0]-b[0],a[1]-b[1],(a[2]||0)-(b[2]||0));
const near = (a,b) => assert.ok(Math.abs(a-b)<.00001, `${a} differs from ${b}`);

function checkBones(arm,pose) {
  near(distance(pose.root,pose.elbow),arm.a);
  near(distance(pose.elbow,pose.wrist),arm.b);
}

test('a foreshortened arm starts on its painted joints and can lift without stretching', () => {
  const arm = rig.bind([51,32],[36,34],[19,33],100,-1);
  let previous;
  for (let i=0;i<=120;i++) {
    const pose = rig.pose(arm,null,[38,-4],1.43,i/120,0,100);
    checkBones(arm,pose);
    if (previous) assert.ok(distance(pose.elbow,previous)<1.5);
    else {
      near(distance(pose.wrist,arm.wrist),0);
      near(pose.elbow[0],arm.elbow[0]);
      near(pose.elbow[1],arm.elbow[1]);
    }
    previous=pose.elbow;
  }
});

test('both arms keep their length and both grips stay on the same shaft through the chant', () => {
  for (const rollPalms of [false,true]) {
    const arm=rig.bind([45,31],[48,44],[40,46],100,-1);
    const far=rig.bind([76,25],[76,39],[67,51],100,1);
    if (rollPalms) {
      arm.palm=[36,46];far.palm=[61.5,56.4];arm.roll=135*Math.PI/180;
    }
    for (let i=0;i<=180;i++) {
      const lift=Math.min(1,i/100),accent=i<100 ? 0 : Math.sin((i-100)*Math.PI/20);
      const pose=rig.pose(arm,far,[25,-3],-.384,lift,accent,100);
      checkBones(arm,pose);checkBones(far,pose.other);
      function grip(bone,joint) {
        if (!bone.palm) return joint.wrist;
        const x=bone.palm[0]-bone.wrist[0],y=bone.palm[1]-bone.wrist[1];
        const c=Math.cos(pose.gloveTurn),s=Math.sin(pose.gloveTurn);
        return [joint.wrist[0]+c*x-s*y,joint.wrist[1]+s*x+c*y];
      }
      const front=grip(arm,pose),back=grip(far,pose.other);
      const a=arm.palm || arm.wrist,b=far.palm || far.wrist;
      const dx=b[0]-a[0],dy=b[1]-a[1];
      near(back[0]-front[0],dx*Math.cos(pose.turn)-dy*Math.sin(pose.turn));
      near(back[1]-front[1],dx*Math.sin(pose.turn)+dy*Math.cos(pose.turn));
      if (rollPalms) near(distance(front,pose.palm),0);
    }
  }
});
