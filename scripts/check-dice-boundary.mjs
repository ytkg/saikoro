import assert from "node:assert/strict";
import {CUBE_SIZE,BOWL_INNER_RADIUS,MAX_CENTER_RADIUS,keepDieInBowl,throwMotion} from "../src/dice-physics.js";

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
  assert.ok(velocity[0] < 0 && velocity[2] < 0);
  assert.ok(Math.hypot(velocity[0],velocity[2]) >= 8.2);
  assert.ok(Math.hypot(angularVelocity[0],angularVelocity[2]) >= 25.5);
}
console.log("1000 throws: start lower right, travel inward and tumble strongly.");
