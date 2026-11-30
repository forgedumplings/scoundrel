const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname,'..','stage-physics.js'),'utf8');
const physics = vm.runInNewContext(source + '\nStagePhysics');

test('the lead boot slides continuously as the knee takes weight', () => {
  const hip = {x:42,y:40}, knee = {x:52.5,y:52.5}, ankle = {x:56.8,y:71};
  const thigh = Math.hypot(knee.x-hip.x,knee.y-hip.y);
  const shin = Math.hypot(ankle.x-knee.x,ankle.y-knee.y);
  const leg = {hip,knee,ankle,thigh,shin,kneeClearance:3,
    sole:[{x:-2.8,y:5},{x:4.2,y:6},{x:9.7,y:5.6}]};
  const floor = 79;
  let previousFoot, planted = false;
  for (let frame=0;frame<=120;frame++) {
    const t = frame/120, pelvis = {x:42+6*t,y:40+34*t};
    const pose = physics.groundedLeg(leg,pelvis,ankle.x-40*t,floor,1,1);
    const thighAngle = Math.atan2(knee.y-hip.y,knee.x-hip.x) + pose.thigh;
    const shinAngle = Math.atan2(ankle.y-knee.y,ankle.x-knee.x) + pose.shin;
    const kneeX = pelvis.x + thigh*Math.cos(thighAngle);
    const kneeY = pelvis.y + thigh*Math.sin(thighAngle);
    const foot = {x:kneeX+shin*Math.cos(shinAngle),y:kneeY+shin*Math.sin(shinAngle)};
    assert.ok(kneeY + leg.kneeClearance <= floor + .001);
    if (kneeY + leg.kneeClearance >= floor - .001) planted = true;
    if (planted) assert.ok(Math.abs(kneeY + leg.kneeClearance - floor) < .001);
    if (previousFoot) assert.ok(Math.hypot(foot.x-previousFoot.x,foot.y-previousFoot.y) < 2);
    previousFoot = foot;
  }
  assert.ok(planted);
});
