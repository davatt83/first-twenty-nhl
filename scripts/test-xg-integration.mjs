/** Verify the same scored games and forecasts that users get in the standalone app. */
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {uncertainty,leagueControl} from './xg-build.mjs';
import {readSeason} from './xg-cache.mjs';
const page=fs.readFileSync('index.html','utf8');
const read=name=>JSON.parse(page.match(new RegExp('const '+name+'=(.*?);(?: //|\\n)'))[1]);
const embedded=read('SEED'),report=read('QUALITY_REPORT'),teams=read('TEAMS');
const scripts=page.split('<script>')[1].split('function ranks()')[0];
const {model,ref}=vm.runInNewContext(scripts+'\n;({model:XGModel,ref:StarterModel})');
for(const id of ['v-quality','qxCards','qxTable','heatMatrix','heatQualityRows','starterOriginal','qxYear','qlRows','boardQualitySort'])
 assert.equal(page.split('id="'+id+'"').length,2,'Missing or duplicate element '+id);
assert(!/__(?:XG|QX|QL)_[A-Z_]+__/.test(page));
const archive=JSON.parse(fs.readFileSync('data/quality-report.json'));
const current=report.replays.find(r=>r.year===2026);
const source=JSON.parse(fs.readFileSync('data/games-20262027.json')).games;
assert.equal(embedded.length,source.length);
const augmented=embedded.filter(g=>g.xg);
assert.equal(current?.covered||0,augmented.length);
for(const r of report.replays){
 const train=Object.entries(report.archive).filter(([year])=>Number(year)<r.year);
 assert.equal(r.trained,train.reduce((a,[,v])=>a+v.games,0));
 assert.equal(r.trainingShots,train.reduce((a,[,v])=>a+v.unblocked,0));
 assert.equal(archive.coefficients[r.year].unblocked.n,r.trainingShots);
 assert.equal(archive.coefficients[r.year].onTarget.n,train.reduce((a,[,v])=>a+v.target,0));
 assert(r.covered<=r.n&&r.pairs<=r.covered&&r.both<=r.n);
 for(const v of [r.league,r.base,r.starter,r.quality,r.recent,r.full]){
   assert(v.brier>=0&&v.brier<=1&&v.mae>=0);
 }
}
for(const side of ['away','home'])for(const g of augmented){
 const a=g.xg[side];
 const log=g.xg.log.filter(s=>s[0]===Number(side==='home'));
 assert.equal(log.length,a.n);
 assert.equal(log.filter(s=>s[5]&8).length,a.hd);
 assert(Math.abs(log.reduce((v,s)=>v+s[7]/10000,0)-a.x)<=.000051*a.n+1e-6);
 assert(a.x>=0&&a.x<=a.n&&a.hd<=a.n&&a.reb<=a.n&&a.missing<=a.n);
 const q=a.goalie;
 if(!q)continue;
 assert(q.id===g.starters[side].id&&q.hdga<=q.hd&&q.hd<=q.sa&&q.hdga<=q.ga);
 if(g.goalieShots?.[side])for(const k of ['sa','ga'])assert.equal(q[k],g.goalieShots[side][k]);
}
if(current){
 const a=model.walkForward(embedded),b=ref.walkForward(embedded,teams);
 assert.equal(a.n,current.n);
 assert(Math.abs(current.base.brier-b.all.baseBrier)<1e-10);
 assert(Math.abs(current.starter.brier-b.all.brier)<1e-10);
 assert(Math.abs(current.full.brier-a.full.brier)<1e-10);
 const last=embedded.map(g=>g.date).sort().at(-1);
 const before=model.history(embedded,last);
 assert(before.rows.every(g=>g.date<last));
 const shots=readSeason(2026).filter(r=>augmented.some(g=>String(g.gameId)===r.id));
 assert.equal(augmented.reduce((s,g)=>s+g.xg.home.n+g.xg.away.n,0),shots.reduce((s,r)=>s+r.shots.length,0));
}
const prior=1-2.7*Math.exp(-1.7);
const leagueTest=leagueControl([{date:'b',ap1:0,hp1:0},{date:'a',ap1:1,hp1:1},{date:'a',ap1:2,hp1:0}]);
assert(Math.abs(leagueTest.brier-(2*(prior-1)**2+((20*prior+2)/22)**2)/3)<1e-12);
const exact=uncertainty([[{date:'day',baseLoss:.2,fullLoss:.1,starterLoss:.3}]],100);
assert.deepEqual(exact.vsBase,[.1,.1]);assert.deepEqual(exact.vsStarter,[.2,.2]);
console.log('PASS: shot quality season isolation, saved starter identities, paired replay and deployed estimates.',augmented.length,'current games with shot context.');
