import { prompts } from './bingo-prompts.js?v=2';
export const FREE = 12;
export const lines = [
  ...Array.from({length:5}, (_,r)=>Array.from({length:5},(_,c)=>r*5+c)),
  ...Array.from({length:5}, (_,c)=>Array.from({length:5},(_,r)=>r*5+c)),
  [0,6,12,18,24],[4,8,12,16,20]
];
export function newCard(random=Math.random) {
  const pool = prompts.slice();
  for(let i=pool.length-1;i>0;i--){
    const j=Math.floor(random()*(i+1));
    [pool[i],pool[j]]=[pool[j],pool[i]];
  }
  const card=pool.slice(0,24).map(p=>p.label);
  card.splice(FREE,0,'FREE');
  return {card, marked:[FREE], started:false};
}
export function winningLines(marked) {
  return lines.filter(line=>line.every(i=>marked.includes(i)));
}
export function loadCard(raw) {
  try {
    const s=JSON.parse(raw);
    const labels=new Set(prompts.map(p=>p.label));
    if(!s || !Array.isArray(s.card) || s.card.length!==25 || new Set(s.card).size!==25 ||
       s.card[FREE]!=='FREE' || !s.card.every((p,i)=>i===FREE||(typeof p==='string'&&p.length>0&&p.length<=40&&(s.started||labels.has(p)))) ||
       typeof s.started!=='boolean' || !Array.isArray(s.marked) ||
       !s.marked.includes(FREE) || new Set(s.marked).size!==s.marked.length ||
       !s.marked.every(i=>Number.isInteger(i)&&i>=0&&i<25) ||
       (!s.started&&s.marked.length!==1)) return null;
    return s;
  } catch { return null; }
}
