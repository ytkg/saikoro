const dialog = document.querySelector("#dice-dialog");
const title = document.querySelector("#dice-title");
const rule = document.querySelector("#dice-rule");
const result = document.querySelector("#dice-result");
const reroll = document.querySelector("#reroll");
const cube = document.querySelector("#dice-cube");
const fallback = document.querySelector("#dice-fallback");
const scene = document.querySelector("#dice-scene");
const pips = [...document.querySelectorAll("[data-pip]")];
const faces = [[6], [0, 5], [0, 6, 5], [0, 1, 4, 5], [0, 1, 4, 5, 6], [0, 1, 2, 3, 4, 5]];
let mode, shops = [], physics, timer, ticker, run = 0;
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
  cube.classList.remove("rolling");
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
  result.textContent = face + " の目　" + choice;
  reroll.disabled = false;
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
async function roll() {
  cancel();
  const token=run;
  reroll.disabled=true;
  result.textContent="サイコロを振っています…";
  shops.forEach(shop=>shop.classList.remove("selected"));
  const reduced=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if(reduced) {fallbackRoll(token,true);return}
  try {
    if (!physics) {
      const {createDiceRoller}=await import(physicsURL);
      if(token!==run)return;
      scene.hidden=false;
      physics=createDiceRoller(scene);
    }
    if(token!==run)return;
    fallback.setAttribute("hidden","");scene.hidden=false;
    const face=await physics.roll();
    if(token===run && face) finish(face);
  } catch (error) {
    console.warn("3D dice unavailable", error);
    // WebGLやモジュールが使えない端末でも全ルールを利用できる。
    if(token===run) fallbackRoll(token,false);
  }
}
document.querySelectorAll(".roll").forEach(button => {
  button.addEventListener("click", () => {
    mode = button.dataset.mode;
    shops = mode === "shop" ? [...button.closest(".station-card").querySelectorAll(".shop")] : [];
    title.textContent = mode === "direction" ? "上り・下りを決める" : mode === "stop" ? "降りる・通過を決める" : button.dataset.station + "駅で飲む店を決める";
    rule.textContent = mode === "direction" ? "奇数：上り　偶数：下り" : mode === "stop" ? "奇数：降りる　偶数：通過" : "出た目の番号の飲み屋へ";
    dialog.showModal(); roll();
  });
});
reroll.addEventListener("click", roll);
document.querySelector("#close-dialog").addEventListener("click", () => dialog.close());
dialog.addEventListener("click", event => {
  if (event.target !== dialog) return;
  const r = dialog.getBoundingClientRect();
  if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close();
});
dialog.addEventListener("close", cancel);
