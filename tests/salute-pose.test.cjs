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
    const pose = rig.pose(arm,[38,-4],1.43,i/120,0,100);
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

test('the rear hand clears the shaft and settles at the hip independently of the lifted weapon', () => {
  const front=rig.bind([45,31],[48,44],[40,46],100,-1);
  const rear=rig.bind([76,25],[76,39],[67,51],100,1);
  const hip=[80,59], raised=[23,12];
  const smooth=n=>{const t=Math.max(0,Math.min(1,n));return t*t*(3-2*t);};
  let last;
  for (let ms=120;ms<=1840;ms+=5) {
    const free=rig.release(rear,hip,smooth((ms-140)/485),100);
    const accent=ms>900 ? .5+.5*Math.sin(ms/60) : 0;
    const lead=rig.pose(front,raised,1.45,smooth((ms-295)/605),accent,100);
    checkBones(rear,free);checkBones(front,lead);
    assert.equal(rig.crossed({...lead,other:free}),false);
    if (ms<=140) near(distance(free.wrist,rear.wrist),0);
    if (ms===295) {
      near(distance(lead.wrist,front.wrist),0);
      assert.ok(free.wrist[1]>rear.wrist[1]+3);
    }
    if (ms>=625) {
      assert.ok(distance(free.wrist,hip)<3.5);
      near(distance(free.root,free.wrist),rear.max);
    }
    if (ms>=900) assert.ok(lead.wrist[1]<lead.root[1]);
    if (last) assert.ok(distance(free.elbow,last)<1);
    last=free.elbow;
  }
});

test('a falling polearm keeps its grip spacing, elbows clear and bone lengths constant', () => {
  const front=rig.bind([43,28],[36,46],[36,39],100,-1);
  const rear=rig.bind([76,28],[73,40],[66,49],100,1);
  const edge=[[-36,-30],[-36,2],[44,21],[41,18]],angles={};
  let last;
  for (let frame=0;frame<=120;frame++) {
    const t=frame/120,rotation=t*1.5;
    const ground={time:t,angles,limp:t,rotation,depth:47-24*t,left:-67,right:68};
    const pose=rig.lower(front,rear,edge,100,100,ground,-.25*(1-t));
    assert.equal(rig.crossed(pose),false);
    if (last) assert.ok(distance(pose.wrist,last)<1.5);
    last=pose.wrist;
    checkBones(front,pose);
    checkBones(rear,pose.other);
    near(distance(pose.wrist,pose.other.wrist),distance(front.wrist,rear.wrist));
  }
});

test('a wide hammer swing stays within the reach of both arms', () => {
  const front=rig.bind([43,28],[36,46],[36,39],100,-1);
  const rear=rig.bind([76,28],[73,40],[66,49],100,1);
  for (let deg=-39;deg<=45;deg++) {
    const pose=rig.swing(front,rear,[37,44],deg*Math.PI/180);
    assert.equal(rig.crossed(pose),false);
    checkBones(front,pose);
    checkBones(rear,pose.other);
    near(distance(pose.wrist,pose.other.wrist),distance(front.wrist,rear.wrist));
  }
});
