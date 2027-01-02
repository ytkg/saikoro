import assert from 'node:assert/strict';
import {prompts} from '../docs/bingo-prompts.js';
import {newCard,loadCard,winningLines,lines,FREE} from '../docs/bingo-game.js';
assert.ok(prompts.length>=75);
assert.equal(new Set(prompts.map(p=>p.label)).size,prompts.length);
for(let i=0;i<100;i++){
  const game=newCard();
  assert.equal(game.card.length,25);
  assert.equal(new Set(game.card).size,25);
  assert.equal(game.card[FREE],'FREE');
  assert.deepEqual(game.marked,[FREE]);
  assert.equal(game.started,false);
  assert.deepEqual(loadCard(JSON.stringify(game)),game);
}
assert.equal(lines.length,12);
for(const line of lines){
  assert.deepEqual(winningLines(line),[line]);
  assert.equal(winningLines(line.slice(0,4)).length,0);
}
assert.equal(winningLines(Array.from({length:25},(_,i)=>i)).length,12);
const game=newCard();game.started=true;game.marked.push(0,1);
assert.deepEqual(loadCard(JSON.stringify(game)),game);
const earlierCard={...game,card:game.card.map((v,i)=>i===0?'以前のお題':v)};
assert.deepEqual(loadCard(JSON.stringify(earlierCard)),earlierCard);
assert.equal(loadCard(JSON.stringify({...earlierCard,started:false,marked:[FREE]})),null);
assert.equal(loadCard('{}'),null);
assert.equal(loadCard(JSON.stringify({...game,marked:[99]})),null);
console.log(`${prompts.length} unique prompts; bingo card, all 12 lines, persistence checks passed`);
