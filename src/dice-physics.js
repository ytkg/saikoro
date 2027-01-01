import * as THREE from "three";
import * as CANNON from "cannon-es";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export const CUBE_SIZE = .96;
export const BOWL_INNER_RADIUS = 2.27;
export const MAX_CENTER_RADIUS = 1.40;
export const CAMERA_HEIGHT = 15;
export const RIM_HEIGHT = 1.27;
export const VISIBLE_RIM_RADIUS = 2.40;
const CORNER_RADIUS = Math.sqrt(3) * CUBE_SIZE / 2;
export function radiusAtHeight(y) {
  return Math.max(.2, Math.min(MAX_CENTER_RADIUS, VISIBLE_RIM_RADIUS * (CAMERA_HEIGHT - y - CORNER_RADIUS) / (CAMERA_HEIGHT - RIM_HEIGHT) - CORNER_RADIUS));
}

// Keep the entire rotating cube inside the inner rim, including its farthest corner.
export function keepDieInBowl(body) {
  const radius = Math.hypot(body.position.x, body.position.z);
  const limit = radiusAtHeight(body.position.y);
  if (radius <= limit) return;
  const nx = body.position.x / radius, nz = body.position.z / radius;
  body.position.x = nx * limit;
  body.position.z = nz * limit;
  const outward = body.velocity.x * nx + body.velocity.z * nz;
  if (outward > 0) {
    body.velocity.x -= 1.60 * outward * nx;
    body.velocity.z -= 1.60 * outward * nz;
  }
  body.aabbNeedsUpdate = true;
}
// Throw from the lower-right of the bowl toward its centre, with a guaranteed strong tumble.
export function throwMotion(random = Math.random) {
  const heading = 2*Math.PI*random();
  const vertical = (random()-.5)*1.2;
  const horizontal = Math.sqrt(1-vertical*vertical);
  const speed = 38+10*random();
  return {
    position: [.72+random()*.025, 3.25, .72+random()*.025],
    velocity: [-6.2-random()*1.4, -5.2-random()*1.0, -6.2-random()*1.4],
    angularVelocity: [Math.cos(heading)*horizontal*speed, vertical*speed, Math.sin(heading)*horizontal*speed]
  };
}

const values = [3, 4, 1, 6, 2, 5];
const normals = [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
const STEP = 1 / 120;
const MAX_STEPS = 600;
export function simulateThrow(random = Math.random) {
  const world = new CANNON.World({ gravity: new CANNON.Vec3(0, -9.82, 0), allowSleep: true });
  world.defaultContactMaterial.friction = .42;
  world.defaultContactMaterial.restitution = .53;
  const floor = new CANNON.Body({mass: 0, shape: new CANNON.Plane()});
  floor.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
  world.addBody(floor);
  // A single circular boundary avoids overlap with polygonal walls at the rim on launch.
  const half = CUBE_SIZE / 2;
  const body = new CANNON.Body({mass: 1, shape: new CANNON.Box(new CANNON.Vec3(half, half, half)), linearDamping: .08, angularDamping: .10, allowSleep: true, sleepSpeedLimit: .13, sleepTimeLimit: .25});
  const motion = throwMotion(random);
  body.position.set(...motion.position);
  const a = random(), b = 2 * Math.PI * random(), c = 2 * Math.PI * random();
  body.quaternion.set(Math.sqrt(1-a)*Math.sin(b), Math.sqrt(1-a)*Math.cos(b), Math.sqrt(a)*Math.sin(c), Math.sqrt(a)*Math.cos(c));
  body.velocity.set(...motion.velocity); body.angularVelocity.set(...motion.angularVelocity);
  world.addBody(body);
  const pose = () => [body.position.x, body.position.y, body.position.z, body.quaternion.x, body.quaternion.y, body.quaternion.z, body.quaternion.w];
  const frames = [pose()];
  let landingFrame = 0;
  for (let i = 0; i < MAX_STEPS; i++) {
    world.step(STEP);
    keepDieInBowl(body);
    frames.push(pose());
    if (!landingFrame && body.position.y <= CUBE_SIZE * .88) landingFrame = frames.length - 1;
    if (i > 110 && body.sleepState === CANNON.Body.SLEEPING) break;
  }
  let index = 0, best = -1;
  normals.forEach((v, i) => {
    const n = body.quaternion.vmult(new CANNON.Vec3(...v));
    if (n.y > best) { best = n.y; index = i; }
  });
  // Settle to the actual nearest upward face if a roll exceeded the simulation time budget.
  const normal = body.quaternion.vmult(new CANNON.Vec3(...normals[index]));
  const correction = new CANNON.Quaternion();
  correction.setFromVectors(normal, new CANNON.Vec3(0,1,0));
  correction.mult(body.quaternion, body.quaternion);
  body.position.y = half;
  keepDieInBowl(body);
  frames.push(pose());
  landingFrame ||= Math.min(45, frames.length - 2);
  // Leave enough real time for the visible descent, then replay the bounces briskly.
  const dropDuration = Math.max(300, Math.min(420, landingFrame * STEP * 1000));
  const duration = dropDuration + Math.max(850, Math.min(1900, (frames.length - 1 - landingFrame) * STEP * 1000 / 1.9));
  return {frames, value: values[index], duration, landingFrame, dropDuration};
}
const spots = [[.25,.25],[.75,.25],[.25,.5],[.75,.5],[.25,.75],[.75,.75],[.5,.5]];
const pips = [[6],[0,5],[0,6,5],[0,1,4,5],[0,1,4,5,6],[0,1,2,3,4,5]];
function diceTexture(number) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext("2d");
  const tone = ctx.createLinearGradient(0,0,256,256);
  tone.addColorStop(0,"#fffdf3"); tone.addColorStop(1,"#e9e4d6");
  ctx.fillStyle = tone; ctx.fillRect(0,0,256,256);
  for (const index of pips[number-1]) {
    const [u,v] = spots[index], x=u*256, y=v*256, r=number===1?28:19;
    const inset=ctx.createRadialGradient(x-4,y-4,1,x,y,r);
    inset.addColorStop(0,number===1?"#9b241e":"#252625");
    inset.addColorStop(.8,number===1?"#af3227":"#343433");
    inset.addColorStop(1,number===1?"#6c1a15":"#161716");
    ctx.fillStyle=inset; ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
export function createDiceRoller(container) {
  const renderer = new THREE.WebGLRenderer({antialias:true, alpha:false});
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.35));
  const width = Math.max(240, Math.round(container.getBoundingClientRect().width || 320));
  renderer.setSize(width,width);
  renderer.setClearColor(0xf7f5ed);
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFShadowMap;
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.03;
  container.append(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(22.7, 1, .1, 40);
  camera.up.set(0,0,-1);
  camera.position.set(0,CAMERA_HEIGHT,0);
  camera.lookAt(0,0,0);

  scene.add(new THREE.HemisphereLight(0xfff6e8,0x748c8b,1.55));
  const light = new THREE.DirectionalLight(0xfff2de,1.8);
  light.position.set(-2,8,-3); light.castShadow=true;
  light.shadow.mapSize.set(768,768);
  light.shadow.camera.left=-3;light.shadow.camera.right=3;light.shadow.camera.top=3;light.shadow.camera.bottom=-3;
  light.shadow.normalBias=.015;light.shadow.bias=-.0002;light.shadow.radius=4;
  scene.add(light);
  const ambient = new THREE.DirectionalLight(0xc9dfec,.6);
  ambient.position.set(3,4,3);scene.add(ambient);

  // Lacquered deep bowl: vermilion interior, dark brown exterior and lip.
  const innerProfile=[[0,0],[.6,0],[1.1,.015],[1.43,.065],[1.67,.18],[1.87,.38],[2.04,.64],[2.16,.92],[2.23,1.17],[2.27,1.28]];
  const outerProfile=[[2.27,1.28],[2.35,1.31],[2.43,1.27],[2.46,1.20],[2.39,.96],[2.23,.62],[2.02,.27],[1.77,-.02],[1.32,-.20],[.95,-.30],[0,-.30]];
  const addBowlSurface=(profile,color,roughness)=>{
    const mesh=new THREE.Mesh(new THREE.LatheGeometry(profile.map(p=>new THREE.Vector2(...p)),96),
      new THREE.MeshStandardMaterial({color,roughness,metalness:0,side:THREE.DoubleSide}));
    mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);
  };
  addBowlSurface(innerProfile,0xa9231c,.22);
  addBowlSurface(outerProfile,0x593521,.26);
  const lip=new THREE.Mesh(new THREE.TorusGeometry(2.36,.065,16,96),
    new THREE.MeshStandardMaterial({color:0x4e2d1d,roughness:.26}));
  lip.rotation.x=-Math.PI/2;lip.position.y=1.27;scene.add(lip);

  const floorMat = new THREE.MeshStandardMaterial({color:0x8f7660,roughness:.92});
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(30,30),floorMat);
  ground.rotation.x=-Math.PI/2;ground.position.y=-.40;ground.receiveShadow=true;scene.add(ground);

  const cubeSize=CUBE_SIZE;
  const mat=values.map(n=>new THREE.MeshStandardMaterial({map:diceTexture(n),roughness:.28,metalness:0}));
  const die = new THREE.Mesh(new RoundedBoxGeometry(cubeSize,cubeSize,cubeSize,4,.08),mat);
  die.castShadow=true;die.receiveShadow=true;scene.add(die);

  let frame = null, timeout = null, resolveRoll = null;
  const a = new THREE.Quaternion(), b = new THREE.Quaternion();
  function render(pose) {
    die.position.set(pose[0], pose[1], pose[2]);
    die.quaternion.set(pose[3], pose[4], pose[5], pose[6]);
    renderer.render(scene, camera);
  }
  function cancel() {
    if (frame !== null) cancelAnimationFrame(frame);
    clearTimeout(timeout); frame = null;
    if (resolveRoll) { resolveRoll(null); resolveRoll = null; }
  }
  function prepare() {
    cancel();
    render([.73, 3.25, .73, 0,0,0,1]);
  }
  function roll() {
    cancel();
    const {frames, value, duration, landingFrame, dropDuration} = simulateThrow();
    render(frames[0]);
    return new Promise(resolve => {
      resolveRoll = resolve;
      const started = performance.now();
      function finish() {
        if (!resolveRoll) return;
        if (frame !== null) cancelAnimationFrame(frame);
        clearTimeout(timeout); frame = null;
        render(frames.at(-1));
        const done = resolveRoll; resolveRoll = null; done(value);
      }
      // Physics uses fixed steps; wall-clock playback never slows down on a low-frame-rate phone.
      function tick(now) {
        const elapsed = Math.max(0, now - started);
        if (elapsed >= duration) { finish(); return; }
        const offset = elapsed <= dropDuration
          ? elapsed / dropDuration * landingFrame
          : landingFrame + (elapsed - dropDuration) / (duration - dropDuration) * (frames.length - 1 - landingFrame);
        const i = Math.floor(offset), amount = offset - i;
        const from = frames[i], to = frames[Math.min(i + 1, frames.length - 1)];
        die.position.set(from[0] + (to[0]-from[0])*amount, from[1] + (to[1]-from[1])*amount, from[2] + (to[2]-from[2])*amount);
        a.set(from[3],from[4],from[5],from[6]); b.set(to[3],to[4],to[5],to[6]);
        die.quaternion.copy(a).slerp(b, amount);
        renderer.render(scene,camera);
        frame = requestAnimationFrame(tick);
      }
      frame = requestAnimationFrame(tick);
      timeout = setTimeout(finish, duration + 300);
    });
  }
  return {prepare,roll,cancel};
}
