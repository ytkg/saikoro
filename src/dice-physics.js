import * as THREE from "three";
import * as CANNON from "cannon-es";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export const CUBE_SIZE = .96;
export const BOWL_INNER_RADIUS = 2.27;
export const MAX_CENTER_RADIUS = 1.40;

// Keep the entire rotating cube inside the inner rim, including its farthest corner.
export function keepDieInBowl(body) {
  const radius = Math.hypot(body.position.x, body.position.z);
  if (radius <= MAX_CENTER_RADIUS) return;
  const nx = body.position.x / radius, nz = body.position.z / radius;
  body.position.x = nx * MAX_CENTER_RADIUS;
  body.position.z = nz * MAX_CENTER_RADIUS;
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
  const speed = 32+9*random();
  return {
    position: [.96+random()*.015, 1.55, .96+random()*.015],
    velocity: [-5.8-random()*1.6, 2.7+random()*.9, -5.8-random()*1.6],
    angularVelocity: [Math.cos(heading)*horizontal*speed, vertical*speed, Math.sin(heading)*horizontal*speed]
  };
}

const values = [3, 4, 1, 6, 2, 5];
const normals = [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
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
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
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
  const camera = new THREE.OrthographicCamera(-2.75,2.75,2.75,-2.75,.1,30);
  camera.up.set(0,0,-1);
  camera.position.set(0,9,0);
  camera.lookAt(0,0,0);

  scene.add(new THREE.HemisphereLight(0xfff6e8,0x748c8b,1.55));
  const light = new THREE.DirectionalLight(0xfff2de,1.8);
  light.position.set(-2,8,-3); light.castShadow=true;
  light.shadow.mapSize.set(1024,1024);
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

  const world=new CANNON.World({gravity:new CANNON.Vec3(0,-9.82,0),allowSleep:true});
  world.broadphase=new CANNON.SAPBroadphase(world);
  world.defaultContactMaterial.friction=.42;
  world.defaultContactMaterial.restitution=.53;
  const base=new CANNON.Body({mass:0,shape:new CANNON.Plane()});
  base.quaternion.setFromEuler(-Math.PI/2,0,0);world.addBody(base);
  // Radial collision walls approximate the circular interior (visual ceramic profile is separate).
  for(let i=0;i<36;i++){
    const angle=2*Math.PI*i/36;
    const wall=new CANNON.Body({mass:0,shape:new CANNON.Box(new CANNON.Vec3(.23,1.8,.13))});
    wall.position.set(1.99*Math.sin(angle),1.2,1.99*Math.cos(angle));
    wall.quaternion.setFromEuler(0,angle,0);world.addBody(wall);
  }
  const body=new CANNON.Body({mass:1,shape:new CANNON.Box(new CANNON.Vec3(cubeSize/2,cubeSize/2,cubeSize/2)),linearDamping:.08,angularDamping:.10,allowSleep:true,sleepSpeedLimit:.13,sleepTimeLimit:.25});
  world.addBody(body);
  world.addEventListener("postStep",()=>keepDieInBowl(body));
  let frame=null, timeout=null, launchTimer=null, resolveRoll=null;
  const sync=()=>{keepDieInBowl(body);die.position.copy(body.position);die.quaternion.copy(body.quaternion);renderer.render(scene,camera)};
  function cancel(){if(frame!==null)cancelAnimationFrame(frame);clearTimeout(timeout);clearTimeout(launchTimer);frame=null;if(resolveRoll){resolveRoll(null);resolveRoll=null}}
  const topFace=()=>{
    let best=-1,index=0;
    normals.forEach((v,i)=>{const vec=body.quaternion.vmult(new CANNON.Vec3(...v));if(vec.y>best){best=vec.y;index=i}});
    return {index,best};
  };
  function stop() {
    if(frame!==null) cancelAnimationFrame(frame);clearTimeout(timeout);
    const {index,best}=topFace();
    // On unusually slow rolls, settle to the closest upward face without changing the outcome.
    if(best<.999){
      const normal=body.quaternion.vmult(new CANNON.Vec3(...normals[index]));
      const correction=new CANNON.Quaternion();
      correction.setFromVectors(normal,new CANNON.Vec3(0,1,0));
      correction.mult(body.quaternion,body.quaternion);
    }
    keepDieInBowl(body);
    body.position.y=cubeSize/2;
    body.velocity.setZero();body.angularVelocity.setZero();body.sleep();
    sync();frame=null;
    const resolve=resolveRoll;resolveRoll=null;resolve?.(values[index]);
  }
  function prepare(){
    cancel();
    body.position.set(.97,cubeSize/2,.97);
    body.quaternion.set(0,0,0,1);
    body.velocity.setZero();body.angularVelocity.setZero();body.sleep();
    sync();
  }
  function roll(){
    cancel();
    body.wakeUp();
    const motion=throwMotion();
    body.position.set(...motion.position);
    // A uniformly random unit quaternion gives all six initial faces equal opportunity.
    const a=Math.random(), b=2*Math.PI*Math.random(), c=2*Math.PI*Math.random();
    body.quaternion.set(Math.sqrt(1-a)*Math.sin(b),Math.sqrt(1-a)*Math.cos(b),Math.sqrt(a)*Math.sin(c),Math.sqrt(a)*Math.cos(c));
    body.velocity.set(...motion.velocity);
    body.angularVelocity.set(...motion.angularVelocity);
    sync();
    return new Promise(resolve=>{
      resolveRoll=resolve;
      let started, last;
      function tick(now){
        world.step(1/60,Math.min((now-last)/1000,.1),5);last=now;
        sync();
        if((now-started>900 && body.sleepState===CANNON.Body.SLEEPING) || now-started>5200){stop();return}
        frame=requestAnimationFrame(tick);
      }
      // A visible wind-up makes the lower-right throw readable even on fast displays.
      launchTimer=setTimeout(()=>{
        started=last=performance.now();
        frame=requestAnimationFrame(tick);
        timeout=setTimeout(stop,5300);
      },220);
    });
  }
  return {prepare,roll,cancel};
}
