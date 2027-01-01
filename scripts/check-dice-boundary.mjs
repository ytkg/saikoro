import assert from "node:assert/strict";
import {CUBE_SIZE,BOWL_INNER_RADIUS,MAX_CENTER_RADIUS,CAMERA_HEIGHT,RIM_HEIGHT,VISIBLE_RIM_RADIUS,radiusAtHeight,keepDieInBowl,throwMotion,simulateThrow} from "../src/dice-physics.js";

// The maximum projected corner radius, at any orientation, is bounded by the cube's half-diagonal.
assert.ok(MAX_CENTER_RADIUS + Math.sqrt(3)*CUBE_SIZE/2 < BOWL_INNER_RADIUS);
for(let angle=0;angle<Math.PI*2;angle+=.051){
  const nx=Math.cos(angle),nz=Math.sin(angle);
  for(const r of [0,.5,MAX_CENTER_RADIUS,2.4,10]){
    const body={position:{x:r*nx,y:1,z:r*nz},velocity:{x:20*nx,y:1,z:20*nz}};
    keepDieInBowl(body);
    assert.ok(Math.hypot(body.position.x,body.position.z)<=MAX_CENTER_RADIUS+1e-8);
    if(r>MAX_CENTER_RADIUS)assert.ok(body.velocity.x*nx+body.velocity.z*nz<0);
  }
}
console.log("Dice boundary: all 620 positions stay inside the bowl, including every possible cube orientation.");

for(let i=0;i<1000;i++){
  const {position,velocity,angularVelocity}=throwMotion();
  assert.ok(position[0] > 0 && position[2] > 0);
  assert.ok(Math.hypot(position[0],position[2]) < MAX_CENTER_RADIUS);
  assert.ok(velocity[0] < 0 && velocity[2] < 0 && velocity[1] < -5);
  assert.ok(position[1] > 3);
  assert.ok(Math.hypot(velocity[0],velocity[2]) >= 8.7);
  assert.ok(Math.hypot(angularVelocity[0],angularVelocity[2]) >= 25.5);
}
console.log("1000 throws: start lower right, travel inward and tumble strongly.");

const faceCounts=Array(6).fill(0);
let maxMillis=0, minTravel=Infinity;
for(let seed=1;seed<=36;seed++){
  let state=seed*12345;
  const random=()=>{state=(state*16807)%2147483647;return (state-1)/2147483646};
  const start=performance.now();
  const sim=simulateThrow(random);
  maxMillis=Math.max(maxMillis,performance.now()-start);
  assert.ok(sim.value>=1 && sim.value<=6);
  faceCounts[sim.value-1]++;
  assert.ok(sim.duration<=2400);
  assert.ok(sim.dropDuration>=300 && sim.landingFrame>0);
  assert.ok(sim.frames[sim.landingFrame][1]<1 && sim.frames[0][1]>3);
  const first=sim.frames[0];
  const travel=Math.max(...sim.frames.slice(0,30).map(f=>Math.hypot(f[0]-first[0],f[2]-first[2])));
  minTravel=Math.min(minTravel,travel);
  assert.ok(travel>1.9,"must visibly travel inward within the first quarter-second of simulation");
  assert.ok(sim.frames.every(f=>Math.hypot(f[0],f[2])<=radiusAtHeight(f[1])+1e-8));
  assert.ok(sim.frames.every(f=>(Math.hypot(f[0],f[2])+Math.sqrt(3)*CUBE_SIZE/2)*(CAMERA_HEIGHT-RIM_HEIGHT)/(CAMERA_HEIGHT-f[1]-Math.sqrt(3)*CUBE_SIZE/2)<=VISIBLE_RIM_RADIUS+1e-8));
}
assert.ok(faceCounts.every(n=>n>0));
console.log("36 physical rolls: all six faces present; minimum initial travel",minTravel.toFixed(2),"units; slowest simulation",maxMillis.toFixed(1),"ms; counts",faceCounts);
