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
function choiceFor(kind, face, options = []) {
  if (kind === "direction") return face % 2 ? "上り（西武新宿方面）" : "下り（本川越方面）";
  if (kind === "stop") return face % 2 ? "この駅で降りる" : "この駅は通過";
  return options[face-1]?.querySelector("h3")?.textContent ?? "";
}
function nextLabel(kind, face) {
  return kind === "direction" ? "乗車中へ →" : kind === "stop" ? (face % 2 ? "お店を決める →" : "次の駅へ →") : "お店を確認する →";
}
function finish(face) {
  const choice = choiceFor(mode, face, shops);
  if (mode === "shop") shops.forEach((shop,i)=>shop.classList.toggle("selected",i===face-1));
  lastFace = face;
  const number = document.createElement("span");
  number.className = "result-number";
  number.textContent = face + " の目　";
  const heading = document.createElement("strong");
  heading.textContent = choice;
  result.replaceChildren(number, heading);
  if (mode === "shop") {
    const detail = document.createElement("small");
    detail.textContent = shops[face-1].querySelector("p").textContent;
    result.append(detail);
  }
  result.classList.add("revealed");
  if (mode !== "shop" || activeStation === tripContent) {
    if (mode === "direction") progress.stop = null;
    if (mode !== "shop") {
      progress.shop = null; progress.station = ""; tripStation.value = ""; showStation();
    }
    progress[mode] = face;
    renderProgress();
    saveProgress();
  }
  nextStage.textContent = nextLabel(mode, face);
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
  result.classList.remove("revealed");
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
  result.classList.remove("revealed");
  result.textContent="サイコロを振っています…";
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
  continueTrip(mode, face, shops);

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

// Keep only this tab's progress, so a refresh won't interrupt the trip.
const tripStation = document.querySelector("#trip-station");
const tripContent = document.querySelector("#trip-station-content");
const freshProgress = () => ({stage:"direction",view:"journey",direction:null,stop:null,shop:null,station:""});
const isFace = face => Number.isInteger(face) && face >= 1 && face <= 6;
function readProgress() {
  const defaults = freshProgress();
  try {
    const p = JSON.parse(sessionStorage.getItem("saikoro-trip-v1") || "{}");
    if (["direction","stop","shop"].includes(p.stage)) defaults.stage = p.stage;
    if (["journey","guide"].includes(p.view)) defaults.view = p.view;
    for (const name of ["direction","stop","shop"]) if (isFace(p[name])) defaults[name] = p[name];
    if (stations.some(s=>s.dataset.stationId === p.station)) defaults.station = p.station;
    else defaults.shop = null;
  } catch {}
  return defaults;
}
let progress = readProgress();
function saveProgress() {
  try { sessionStorage.setItem("saikoro-trip-v1", JSON.stringify(progress)); } catch {}
}
function renderProgress() {
  const onTrip = [...tripContent.querySelectorAll(".shop")];
  document.querySelectorAll(".stage-result").forEach(box => {
    const kind = box.dataset.stageResult;
    const face = progress[kind];
    const choice = isFace(face) ? choiceFor(kind, face, onTrip) : "";
    box.hidden = !choice;
    box.querySelector("strong").textContent = choice;
    box.querySelector("button").textContent = choice ? nextLabel(kind, face) : "";
  });
  onTrip.forEach((shop,i) => shop.classList.toggle("selected", i+1 === progress.shop));
  document.querySelector("#restart-trip").hidden = !progress.shop || !progress.station;
  document.querySelector("#trip-context").hidden = !progress.direction || progress.stage === "direction";
  document.querySelector("#trip-direction").textContent = progress.direction ? "今回の進行方向：" + choiceFor("direction", progress.direction) : "";
}
function setView(view) {
  progress.view = view;
  document.querySelector("#journey-view").hidden = view !== "journey";
  document.querySelector("#guide-view").hidden = view !== "guide";
  document.querySelectorAll(".app-nav [data-view]").forEach(button => {
    if (button.dataset.view === view) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  });
  saveProgress(); window.scrollTo(0,0);
}
function setStage(stage) {
  progress.stage = stage;
  document.querySelectorAll("[data-panel]").forEach(panel => panel.hidden = panel.dataset.panel !== stage);
  document.querySelectorAll(".stage-nav [data-stage]").forEach(button => button.setAttribute("aria-pressed", String(button.dataset.stage === stage)));
  renderProgress(); saveProgress(); window.scrollTo(0,0);
}
function continueTrip(kind, face, options = [...tripContent.querySelectorAll(".shop")]) {
  if (kind === "direction") { setView("journey"); setStage("stop"); }
  else if (kind === "stop" && face % 2) { setView("journey"); setStage("shop"); }
  else if (kind === "shop") options[face-1]?.scrollIntoView({block:"center",behavior:reducedMotion()?"instant":"smooth"});
  else if (kind === "stop") document.querySelector('[data-panel="stop"] .roll').focus({preventScroll:true});
}
function showStation() {
  const station = stations.find(s => s.dataset.stationId === tripStation.value);
  tripContent.replaceChildren();
  tripContent.hidden = !station;
  if (station) {
    const content = station.querySelector(".station-content").cloneNode(true);
    content.querySelectorAll(".selected").forEach(shop=>shop.classList.remove("selected"));
    content.prepend(content.querySelector("section"));
    tripContent.append(content);
  }
}
document.querySelectorAll("[data-view]").forEach(button => button.addEventListener("click",()=>setView(button.dataset.view)));
document.querySelectorAll("[data-stage]").forEach(button => button.addEventListener("click",()=>setStage(button.dataset.stage)));
document.querySelectorAll("[data-continue]").forEach(button => button.addEventListener("click", () => {
  const kind = button.dataset.continue;
  if (isFace(progress[kind])) continueTrip(kind, progress[kind]);
}));
tripStation.addEventListener("change", () => {
  progress.station = tripStation.value;
  progress.shop = null;
  showStation(); renderProgress(); saveProgress();
});
document.querySelector("#restart-trip").addEventListener("click", () => {
  progress = freshProgress();
  tripStation.value = "";
  showStation(); setView("journey"); setStage("direction");
});
tripStation.value = progress.station;
showStation();
setView(progress.view);
setStage(progress.stage);
