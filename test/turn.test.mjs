import test from 'node:test';import assert from 'node:assert/strict';
import { shouldRun } from '../lib/turn.mjs';
const now=Date.parse('2026-12-24T22:20:00Z');
const ago=seconds=>new Date(now-seconds*1000).toISOString();
// "a" ticks on the round, "b" 150 seconds later; publishing takes a few seconds to a minute.
const simulate=({aDead=()=>false,minutes=60})=>{
  let last=now-300_000;const by=[];
  for(let t=0;t<=minutes*60;t+=150){
    const slot=t%300===0?'a':'b';
    if(slot==='a'&&aDead(t))continue;
    if(shouldRun(slot,new Date(last).toISOString(),now+t*1000)){last=now+t*1000+45_000;by.push([t,slot]);}
  }
  return by;
};
test('a checks every round while the standby stays quiet',()=>{
  const by=simulate({});
  assert.equal(by.length,13);assert.ok(by.every(([,slot])=>slot==='a'));
});
test('the standby takes over within 15 minutes when a dies, then hands back',()=>{
  const by=simulate({aDead:t=>t>=900&&t<2400});
  const gaps=by.slice(1).map(([t],i)=>t-by[i][0]);
  assert.ok(Math.max(...gaps)<=900,`longest gap ${Math.max(...gaps)}s`);
  assert.ok(by.some(([,slot])=>slot==='b'));
  assert.ok(by.filter(([t])=>t>=3000).every(([,slot])=>slot==='a'));
});
test('missing, broken or future times never stop a check, and no slot always checks',()=>{
  for(const value of [undefined,null,'nonsense',new Date(now+60_000).toISOString()])assert.equal(shouldRun('b',value,now),true);
  assert.equal(shouldRun(undefined,ago(1),now),true);
});
