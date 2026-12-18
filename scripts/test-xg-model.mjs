import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const read=f=>fs.readFileSync(new URL(f,import.meta.url),'utf8');
const [m,starter]=vm.runInNewContext(['engine.js','starter-model.js','xg-model.js']
  .map(f=>read('./'+f)).join('\n')+'\n;[XGModel,StarterModel]');
const close=(x,y)=>assert.ok(Number.isFinite(x)&&Math.abs(x-y)<1e-10,x+' vs '+y);
const teams=JSON.parse(read('../model.template.html').match(/const TEAMS=(\{[^\n]+\});/)[1]);
const dates=Array.from({length:17},(_,d)=>'2025-10-'+String(d+1).padStart(2,'0'));
const codes=['MTL','TOR','BOS','VGK','NYR','BUF'];
const rows=[];
for(let day=0;day<16;day++)for(let i=0;i<3;i++){
  const a=day%2===0?i:5-i,b=5-a;
  const g={date:dates[day],away:codes[a],home:codes[b],id:day+'-'+i,
    ap1:a<2?2:0,hp1:b<2?2:0,starters:{},goalieShots:{},xg:{}};
  for(const [side,rank,ga] of [['away',a,g.hp1],['home',b,g.ap1]]){
    const id=rank+1;
    g.starters[side]={id,name:'Player '+id};
    g.goalieShots[side]={id,sa:10,ga};
    g.xg[side]={n:14,x:1.5-rank*.2+(day>=6?.3:0),hd:5-rank,reb:1,missing:0,
      goalie:{id,sa:10,ga,x:1.25-rank*.05,hd:3,hdga:ga,hdx:.8}};
  }
  rows.push(g);
}
const state=m.history([...rows].reverse(),dates[16]);
const team=state.clubs.get('MTL'),best=state.players.get(1);
assert.equal(team.all.n,16);assert.equal(team.all.covered,16);
assert.equal(team.away.n,8);assert.equal(team.recent.n,10);
close(team.recent.xf,18);close(team.all.xf,27);close(team.all.finish,5);
assert.equal(team.grades.attack,'A');assert.equal(team.grades.defence,'A');
assert.equal(team.grades.dangerFor,'A');assert.equal(team.grades.dangerAgainst,'A');
assert.equal(state.clubs.get('BUF').grades.defence,'F');
assert.equal(best.grade,'A');assert.equal(best.sa,160);
close(best.gsax,20);close(best.sv,1);close(best.expectedSv,.875);
assert.equal(best.hd,48);assert.equal(best.hdga,0);close(best.hdx,12.8);
const predict=(p={},s=state)=>m.predict(s,'MTL','BUF',p);
const plain=predict(),a=predict({away:1}),b=predict({home:6}),pair=predict({home:6,away:1});
assert.equal(pair.away.grades.matchup,'A');assert.equal(pair.away.grades.goalie,'A');
close(plain.away.base,(16+6.8)/16);
close(plain.away.quality,(.5*(16+13.5)+6.8)/16);
close(plain.away.recent,plain.away.quality+.25*(1.8-27/16));
close(plain.away.recent,plain.away.full);
close(a.away.full,plain.away.full);close(b.home.full,plain.home.full);
assert(a.home.full<plain.home.full&&b.away.full>plain.away.full);
close(pair.away.full,b.away.full);close(pair.home.full,a.home.full);
close(a.home.delta,-.5*10*.5*(20/(160+200)));
assert.equal(a.home.used,true);assert.equal(a.away.used,false);
assert.throws(()=>predict({away:1,home:1}),/different goalies/);
close(predict({away:999}).fullP,plain.fullP);
const debut=m.history(rows,dates[0]);
assert.equal(debut.rows.length,0);close(predict({},debut).away.full,.85);
assert.equal(predict({},debut).away.grades.matchup,null);
const ungraded=m.history(rows,dates[3]);
assert.equal(ungraded.players.get(1).grade,null);assert.equal(ungraded.clubs.get('MTL').grades.attack,null);
const sparse=m.history(rows.map((r,i)=>i===0?{...r,xg:null}:r),dates[16]);
assert.equal(sparse.clubs.get('MTL').all.covered,15);
close(predict({},sparse).away.quality,plain.away.quality+.5*(2-1.5)/16);
const badId=structuredClone(rows);
for(const g of badId)for(const side of ['away','home'])g.xg[side].goalie.id=999;
const broken=m.history(badId,dates[16]);
assert.equal(broken.players.get(1).sa,0);
assert.equal(predict({away:1},broken).home.used,false);
const noXg=m.history(rows.map(g=>({...g,xg:null})),dates[16]);
const neutral=predict({away:1,home:6},noXg);
close(neutral.baseP,neutral.fullP);assert.equal(neutral.home.grades.goalie,null);
const losses=[],walk=m.walkForward(rows,losses);
assert.equal(walk.n,48);assert(walk.both>0&&walk.changed>0);
assert.equal(losses.length,48);
for(const k of ['base','starter','full'])close(walk[k].brier,losses.reduce((s,l)=>s+l[k+'Loss'],0)/48);
const swapped=rows.map(g=>g.date===dates[15]?{...g,xg:null,goalieShots:null}:g);
assert.deepEqual(walk,m.walkForward(swapped.reverse()));
const late=rows.map(g=>g.date>=dates[10]?{...g,xg:null,ap1:17,hp1:20}:g);
const picks={away:1,home:6};
assert.deepEqual(predict(picks,m.history(late,dates[10])),predict(picks,m.history(rows,dates[10])));
assert.equal(m.walkForward([]).base.brier,null);
// Reconcile on a complete published season even if shot-quality imports are pending.
const games=JSON.parse(read('../data/games-20262027.json')).games;
const ref=starter.walkForward(games,teams),run=m.walkForward(games);
assert.equal(run.n,ref.all.n);
close(run.base.brier,ref.all.baseBrier);close(run.base.mae,ref.all.baseMae);
close(run.starter.brier,ref.all.brier);close(run.starter.mae,ref.all.mae);
for(const key of ['base','starter','quality','recent','full']){
  assert(run[key].brier>=0&&run[key].brier<=1);
  assert(run[key].mae>=0&&Number.isFinite(run[key].mae));
}
console.log('PASS: xG venue blend, form, goalie attribution, quintiles, prior-only replay and reference parity.');
