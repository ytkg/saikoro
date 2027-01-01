const dialog = document.querySelector("#dice-dialog");
const title = document.querySelector("#dice-title");
const rule = document.querySelector("#dice-rule");
const result = document.querySelector("#dice-result");
const reroll = document.querySelector("#reroll");
const nextStage = document.querySelector("#next-stage");
const cube = document.querySelector("#dice-cube");
const fallback = document.querySelector("#dice-fallback");
const scene = document.querySelector("#dice-scene");
const pips = [...document.querySelectorAll("[data-pip]")];
const faces = [[6], [0, 5], [0, 6, 5], [0, 1, 4, 5], [0, 1, 4, 5, 6], [0, 1, 2, 3, 4, 5]];
let mode, shops = [], physics, physicsPromise, timer, ticker, run = 0, lastFace = null, activeStation = null;
function showFace(number) {
  pips.forEach((pip, i) => {
    pip.setAttribute("visibility", faces[number - 1].includes(i) ? "visible" : "hidden");
    pip.setAttribute("fill", number === 1 ? "#b83c32" : "#31382e");
  });
}
function randomFace() { return 1 + Math.floor(Math.random() * 6); }
function cancel() {
  ++run;
  clearTimeout(timer); clearInterval(ticker);
  cube.classList.remove("rolling", "ready");
  physics?.cancel();
}
function finish(face) {
  let choice;
  if (mode === "direction") choice = face % 2 ? "上り（西武新宿方面）" : "下り（本川越方面）";
  else if (mode === "stop") choice = face % 2 ? "この駅で降りる" : "この駅は通過";
  else {
    shops[face - 1].classList.add("selected");
    choice = shops[face - 1].querySelector("h3").textContent;
  }
  lastFace = face;
  result.textContent = face + " の目　" + choice;
  const summary = document.querySelector(`[data-stage-result="${mode}"]`);
  if (mode !== "shop" || activeStation === tripContent) {
    summary.textContent = "前回の結果： " + choice;
    summary.hidden = false;
    if (mode === "shop") document.querySelector("#restart-trip").hidden = false;
  }
  nextStage.textContent = mode === "direction" ? "乗車中へ →" : mode === "stop" ? (face % 2 ? "お店を決める →" : "次の駅へ →") : "お店を確認する →";
  nextStage.hidden = false;
  reroll.disabled = false;
  reroll.textContent = "もう一度振る";
}
function fallbackRoll(token, reduced) {
  scene.hidden=true; fallback.removeAttribute("hidden");
  const face=randomFace();
  const done=()=>{
    if(token!==run) return;
    clearInterval(ticker);
    cube.classList.remove("rolling");
    showFace(face);finish(face);
  };
  if(reduced){done();return}
  cube.classList.add("rolling");showFace(randomFace());
  ticker=setInterval(()=>showFace(randomFace()),95);
  timer=setTimeout(done,760);
}
function reducedMotion() { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; }

async function getPhysics() {
  if (physics) return physics;
  if (!physicsPromise) {
    physicsPromise = import(physicsURL).then(({createDiceRoller}) => {
      physics = createDiceRoller(scene);
      return physics;
    }).catch(error => {
      physicsPromise = undefined;
      throw error;
    });
  }
  return physicsPromise;
}
async function prepare() {
  cancel();
  const token=run;
  scene.hidden=true;
  fallback.removeAttribute("hidden");
  cube.classList.add("ready");
  showFace(1);
  result.textContent="「振る」を押して決めよう。";
  reroll.disabled=false;
  reroll.textContent="振る";
  nextStage.hidden=true;
  lastFace=null;
  if (reducedMotion()) return;
  try {
    scene.hidden=false;
    const roller=await getPhysics();
    if(token!==run || !dialog.open) return;
    rendererReady(roller);
  } catch(error) {
    if(token===run) scene.hidden=true;
  }
}
function rendererReady(roller) {
  scene.hidden=false;
  fallback.setAttribute("hidden","");
  roller.prepare();
}
async function roll() {
  cancel();
  const token=run;
  reroll.disabled=true;
  reroll.textContent="振っています…";
  nextStage.hidden=true;
  lastFace=null;
  result.textContent="サイコロを振っています…";
  shops.forEach(shop=>shop.classList.remove("selected"));
  const reduced=reducedMotion();
  if(reduced) {fallbackRoll(token,true);return}
  try {
    scene.hidden=false;
    const roller=await getPhysics();
    if(token!==run)return;
    fallback.setAttribute("hidden","");scene.hidden=false;
    const face=await roller.roll();
    if(token===run && face) finish(face);
  } catch (error) {
    console.warn("3D dice unavailable", error);
    if(token===run) fallbackRoll(token,false);
  }
}
document.addEventListener("click", event => {
  const button = event.target.closest(".roll");
  if (!button) return;
  mode = button.dataset.mode;
  if (mode === "shop") {
    activeStation = button.closest(".station-card, #trip-station-content");
    shops = [...activeStation.querySelectorAll(".shop")];
  } else { activeStation = null; shops = []; }
  title.textContent = mode === "direction" ? "上り・下りを決める" : mode === "stop" ? "降りる・通過を決める" : button.dataset.station + "駅で飲む店を決める";
  rule.textContent = mode === "direction" ? "奇数：上り　偶数：下り" : mode === "stop" ? "奇数：降りる　偶数：通過" : "出た目の番号の飲み屋へ";
  dialog.showModal(); title.focus({preventScroll:true}); prepare();
});
nextStage.addEventListener("click", () => {
  if (!lastFace) return;
  const face = lastFace;
  dialog.close();
  if (mode === "direction") { setView("journey"); setStage("stop"); }
  else if (mode === "stop" && face % 2) { setView("journey"); setStage("shop"); }
  else if (mode === "shop") shops[face-1]?.scrollIntoView({block:"center",behavior:reducedMotion()?"instant":"smooth"});
});
reroll.addEventListener("click", roll);
document.querySelector("#close-dialog").addEventListener("click", () => dialog.close());
dialog.addEventListener("click", event => {
  if (event.target !== dialog) return;
  const r = dialog.getBoundingClientRect();
  if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close();
});
dialog.addEventListener("close", () => { if (!dialog.open) cancel(); });

const search = document.querySelector("#station-search");
const stations = [...document.querySelectorAll(".stations > li")];
const normalize = value => value.normalize("NFKC").toLowerCase().replace(/\s/g, "");
search.addEventListener("input", () => {
  const query = normalize(search.value);
  let shown = 0;
  stations.forEach(station => {
    station.hidden = !normalize(station.dataset.stationSearch).includes(query);
    if (!station.hidden) shown++;
  });
  document.querySelector("#station-count").textContent = shown + "駅";
  document.querySelector("#station-empty").hidden = shown !== 0;
});

// The trip and the station guide are separate views; any phase can be selected directly.
const tripStation = document.querySelector("#trip-station");
const tripContent = document.querySelector("#trip-station-content");
function setView(view) {
  document.querySelector("#journey-view").hidden = view !== "journey";
  document.querySelector("#guide-view").hidden = view !== "guide";
  document.querySelectorAll(".app-nav [data-view]").forEach(button => {
    if (button.dataset.view === view) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  });
  window.scrollTo(0,0);
}
function setStage(stage) {
  document.querySelectorAll("[data-panel]").forEach(panel => panel.hidden = panel.dataset.panel !== stage);
  document.querySelectorAll("[data-stage]").forEach(button => button.setAttribute("aria-pressed", String(button.dataset.stage === stage)));
  window.scrollTo(0,0);
}
document.querySelectorAll("[data-view]").forEach(button => button.addEventListener("click",()=>setView(button.dataset.view)));
document.querySelectorAll("[data-stage]").forEach(button => button.addEventListener("click",()=>setStage(button.dataset.stage)));
tripStation.addEventListener("change", () => {
  const station = stations.find(s => s.dataset.stationId === tripStation.value);
  tripContent.replaceChildren();
  tripContent.hidden = !station;
  document.querySelector('[data-stage-result="shop"]').hidden = true;
  document.querySelector("#restart-trip").hidden = true;
  if (station) {
    const content = station.querySelector(".station-content").cloneNode(true);
    content.querySelectorAll(".selected").forEach(shop=>shop.classList.remove("selected"));
    content.prepend(content.querySelector("section"));
    tripContent.append(content);
  }
});
document.querySelector("#restart-trip").addEventListener("click", () => {
  document.querySelectorAll(".stage-result").forEach(result => result.hidden = true);
  tripStation.value = "";
  tripStation.dispatchEvent(new Event("change"));
  setStage("direction");
});
