import assert from 'node:assert/strict';
import {fit,probability,score} from './xg-fit.mjs';

function shot(home,id,distance,angle,onTarget=1,goal=0){
  return [home,id,distance,angle,'wrist',0,0,0,0,0,onTarget,goal];
}
const close=(a,b,eps=1e-6)=>assert(Math.abs(a-b)<eps,[a,b].join(' vs '));
// At both locations half of unblocked attempts reach the net. Near chances
// beat the goalie much more often than distant ones. Never use outcomes as inputs.
const short=shot(1,101,8,10),long=shot(0,202,58,45);
const shots=[];
for(let i=0;i<1000;i++){
  shots.push(shot(1,101,8,10,+(i<500),+(i<300)));
  shots.push(shot(0,202,58,45,+(i<500),+(i<30)));
}
const train=[{id:'training',shots}];
const model=fit(train);
assert.deepEqual(model,JSON.parse(JSON.stringify(model)));
assert.equal(model.unblocked.n,2000);
assert.equal(model.onTarget.n,1000);
assert.equal(model.unblocked.goals,330);
assert.equal(model.onTarget.goals,330);
for(const onTarget of [false,true]){
  const a=probability(model,short,onTarget),b=probability(model,long,onTarget);
  assert(a>.20&&a<1&&b>0&&b<.20);
  close(a+b,onTarget?.66:.33);
  const alternate=short.slice();
  alternate[0]=0;alternate[1]=987654;alternate[10]=alternate[11]=1;
  assert.equal(a,probability(model,alternate,onTarget));
  alternate[10]=alternate[11]=0;
  assert.equal(a,probability(model,alternate,onTarget));
}
assert(probability(model,short,true)>probability(model,short));
const reb=shot(1,101,8,10,1,1);reb[6]=1;reb[9]=45;
const miss=shot(1,0,8,10,0,0);
const relief=shot(1,303,8,10,1,1);
const unknown=shot(0,202,-1,-1);
const row={shots:[short,long,reb,miss,relief,unknown]};
const starters={home:{id:202},away:{id:101}};
const result=score(model,row,starters);
assert.equal(result.home.n,4);
assert.equal(result.home.hd,4);
assert.equal(result.home.reb,1);
assert.equal(result.away.n,2);
assert.equal(result.away.missing,1);
assert.equal(result.home.goalie.id,202);
assert.equal(result.away.goalie.id,101);
assert.equal(result.home.goalie.sa,2);
assert.equal(result.home.goalie.ga,0);
assert.equal(result.away.goalie.sa,2);
assert.equal(result.away.goalie.ga,1);
assert.equal(result.away.goalie.hd,2);
assert.equal(result.away.goalie.hdga,1);
close(result.home.x,4*probability(model,short));
close(result.away.x,probability(model,long)+probability(model,unknown));
close(result.away.goalie.x,2*probability(model,short,true));
close(result.away.goalie.hdx,result.away.goalie.x);
assert.equal(score(model,row).home.goalie,null);
assert.equal(score(model,row,{home:{id:0}}).home.goalie,null);
assert.equal(score(model,{shots:[]},starters).away.goalie.sa,0);
assert.throws(()=>fit([{shots:[shot(0,1,2,3,0,1)]}]),/Invalid shot/);
assert.throws(()=>fit([]),/training/);
console.log('PASS: training calibration, two shot populations, no target leakage, missing geometry, high danger and starter-only GSAx inputs.');
