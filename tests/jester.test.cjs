const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const source=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const jester=vm.runInNewContext(source('stage-physics.js')+source('jester.js')+'\nBellJester');
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);

test('three distinct knives leave the drawing hand at its last held position',()=>{
  assert.equal(jester.releases.length,3);
  for (const [i,r] of jester.releases.entries()) {
    const pocket=jester.pose(r-.12);
    assert.equal(pocket.held,i);
    assert.ok(distance(pocket.grip,[44.8+2.15*i,55.4+.1*i])<.06);
    assert.ok(pocket.exposed<.04);
    const held=jester.pose(r-.00001),free=jester.pose(r);
    assert.equal(held.held,i);
    assert.equal(held.exposed,1);
    assert.equal(free.held,-1);
    assert.ok(distance(held.grip,free.grip)<.01);
    assert.ok(Math.abs(held.bearing-free.bearing)<.001);
    if (i) assert.ok(r-jester.releases[i-1]>jester.flight);
  }
  for (const t of [0,.95,1]) assert.equal(jester.pose(t).held,-1);
});

test('the throwing elbow stays below the face and on its own side during every reload',()=>{
  let previous=jester.pose(0);
  assert.ok(distance(previous.elbow,[34.2,49])<.001);
  for (let i=1;i<=500;i++) {
    const pose=jester.pose(i/500);
    assert.ok(pose.elbow[1]>35 && pose.elbow[0]<46);
    assert.ok(distance(pose.elbow,previous.elbow)<1.6);
    assert.ok(distance(pose.wrist,previous.wrist)<2.5);
    previous=pose;
  }
  assert.ok(distance(previous.wrist,[23.5,39.9])<.001);
});
