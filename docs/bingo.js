import { prompts } from './bingo-prompts.js?v=2';
import { FREE,newCard,winningLines,loadCard,lines } from './bingo-game.js?v=2';
const $=id=>document.getElementById(id);
const icons=new Map(prompts.map(p=>[p.label,p.icon]));
const key='saikoro-drive-bingo-v1';
function load(){
  try{return loadCard(localStorage.getItem(key));}catch{return null;}
}
let game=load()||newCard();
function save(){try{localStorage.setItem(key,JSON.stringify(game));}catch{}}
const cells=Array.from({length:25},(_,i)=>{
  const b=document.createElement('button');
  b.type='button';b.className='bingo-cell';
  const icon=document.createElement('span');icon.className='cell-icon';icon.setAttribute('aria-hidden','true');
  const name=document.createElement('span');
  const check=document.createElement('span');check.className='check-mark';check.setAttribute('aria-hidden','true');
  const flap=document.createElement('span');flap.className='cell-flap';flap.append(icon,name);
  b.append(check,flap);
  b.addEventListener('click',()=>{
    if(!game.started||i===FREE)return;
    game.marked=game.marked.includes(i)?game.marked.filter(n=>n!==i):[...game.marked,i];
    render();
  });
  $('board').append(b);
  return {b,icon,name};
});
function render(){
  const wins=winningLines(game.marked);
  const highlighted=new Set(wins.flat());
  cells.forEach(({b,icon,name},i)=>{
    const label=game.card[i],done=game.marked.includes(i);
    icon.textContent=i===FREE?'★':(icons.get(label)||'🔎');
    name.textContent=label;
    b.setAttribute('aria-pressed',String(done));
    b.setAttribute('aria-label',i===FREE?'FREE（達成済み）':label+(done?'（穴開け済み）':''));
    b.disabled=!game.started||i===FREE;
    b.classList.toggle('free',i===FREE);
    b.classList.toggle('long-label',label.length>=10);
    b.classList.toggle('winner',highlighted.has(i));
  });
  $('phase-label').textContent=game.started?'02 / ドライブ中':'01 / カード作成';
  $('board-title').textContent=game.started?'見つけたらタップ！':'今日のお題を決めよう';
  $('instructions').textContent=game.started?'もう一度押すと穴を元に戻せます。':'気に入ったカードができたら確定して出発！';
  $('progress').textContent=game.started?`${game.marked.length-1} / 24 発見`:'5 × 5';
  $('setup-actions').hidden=game.started;
  $('play-actions').hidden=!game.started;
  const remaining=Math.min(...lines.map(line=>line.filter(i=>!game.marked.includes(i)).length));
  $('game-status').classList.toggle('win',wins.length>0);
  $('game-status').textContent=wins.length?`🎉 BINGO！ ${wins.length}列達成・帰れるぞ！`:game.started?`ビンゴまで最短あと ${remaining} マス`:'真ん中は FREE！';
  save();
}
$('pool-count').textContent=`全${prompts.length}種類のお題からランダムに24個`;
$('shuffle').addEventListener('click',()=>{game=newCard();render();});
$('start').addEventListener('click',()=>{game.started=true;render();cells[0].b.focus();});
$('reset').addEventListener('click',()=>{
  if(!winningLines(game.marked).length&&!confirm('今のカードを終了して、新しいカードを作りますか？'))return;
  game=newCard();render();$('shuffle').focus();
});
render();
