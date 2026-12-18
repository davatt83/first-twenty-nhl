/** Fit only earlier completed seasons. Evaluate every new slate with priors
 * frozen at the preceding date. Raw shot locations are not sent to clients. */
import fs from 'node:fs';
import vm from 'node:vm';
import {readSeason} from './xg-cache.mjs';
import {fit,score,probability} from './xg-fit.mjs';
const model=vm.runInThisContext('(()=>{'+fs.readFileSync('scripts/xg-model.js','utf8')+';return XGModel})()');
const keys=['league','base','starter','quality','recent','full'];
const rounded=(value,d=7)=>Number(value.toFixed(d));
const shotSummary=rows=>{
 const a=rows.flatMap(r=>r.shots);
 return {games:rows.length,unblocked:a.length,target:a.reduce((v,s)=>v+s[10],0),goals:a.reduce((v,s)=>v+s[11],0),missing:a.filter(s=>s[2]<0).length};
};
// Paired percentile intervals, sampled in game-date blocks within each season.
export function uncertainty(groups,draws=3000){
 const batches=groups.filter(g=>g.length).map(group=>{
   const map=new Map();
   for(const row of group){
    if(!map.has(row.date))map.set(row.date,[0,0,0]);
    const d=map.get(row.date);
    d[0]++;d[1]+=row.baseLoss-row.fullLoss;d[2]+=row.starterLoss-row.fullLoss;
   }
   return [...map.values()];
 });
 if(!batches.length)return null;
 let seed=123456;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const vsBase=[],vsStarter=[];
 for(let t=0;t<draws;t++){
   let n=0,v=0,w=0;
   for(const batch of batches)for(let j=0;j<batch.length;j++){
     const d=batch[Math.floor(random()*batch.length)];n+=d[0];v+=d[1];w+=d[2];
   }
   vsBase.push(v/n);vsStarter.push(w/n);
 }
 const interval=a=>{a.sort((x,y)=>x-y);return [.025,.975].map(p=>rounded(a[Math.floor(p*draws)]))};
 return {vsBase:interval(vsBase),vsStarter:interval(vsStarter),draws};
}
function attach(modelFit,row,g){
 const stats=score(modelFit,row,g.starters);
 for(const side of ['home','away']){
   const t=stats[side],p=t.goalie;
   if(!(t.x>=0&&t.x<=t.n&&t.hd<=t.n))throw Error('Non-finite team estimate '+row.id);
   t.x=rounded(t.x);
   if(!p)continue;
   if(!(p.x>=0&&p.x<=p.sa&&p.hdx>=0&&p.hdx<=p.hd&&p.ga<=p.sa))throw Error('Invalid goalie estimate '+row.id);
   p.x=rounded(p.x);p.hdx=rounded(p.hdx);
   const existing=g.goalieShots?.[side];
   if(existing&&(existing.sa!==p.sa||existing.ga!==p.ga||existing.id!==p.id))throw Error('Starter reconciliation failed for '+row.id);
 }
 if(row.id.startsWith('202602')){
   stats.log=row.shots.map(s=>{
     const p=probability(modelFit,s),starter=stats[s[0]?'away':'home'].goalie;
     const goalieP=s[10]&&s[1]===starter?.id?Math.round(probability(modelFit,s,true)*10000):null;
     return [s[0],s[2],s[3],s[4],s[5],s[6]+2*s[7]+4*s[8]+8*Number(p>=.20),s[10]+s[11],Math.round(p*10000),goalieP];
   });
 }
 g.xg=stats;
}
function observedQuality(weights,rows){
 const expected=[0,0],baseline=[0,0],brier=[0,0],n=[0,0],goals=[0,0];
 for(const r of rows)for(const s of r.shots)for(let i=0;i<=s[10];i++){
   const m=i?weights.onTarget:weights.unblocked;
   const p=probability(weights,s,!!i);
   n[i]++;expected[i]+=p;goals[i]+=s[11];
   brier[i]+=(p-s[11])**2;baseline[i]+=(m.goals/m.n-s[11])**2;
 }
 return n.map((count,i)=>({count,goals:goals[i],x:rounded(expected[i]),brier:count?rounded(brier[i]/count):null,baseline:count?rounded(baseline[i]/count):null}));
}
// Context for all lineup forecasts. Each date gets the same league-wide price.
export function leagueControl(games){
 const rows=[...games].sort((a,b)=>a.date.localeCompare(b.date));
 let hits=0,goals=0,brier=0,mae=0;
 for(let i=0;i<rows.length;){
   const p=(hits+20*(1-2.7*Math.exp(-1.7)))/(i+20),mean=(goals/2+20*.85)/(i+20);
   const date=rows[i].date;
   while(i<rows.length&&rows[i].date===date){
     const g=rows[i++],total=g.ap1+g.hp1,y=Number(total>=2);
     brier+=(p-y)**2;mae+=(Math.abs(g.hp1-mean)+Math.abs(g.ap1-mean))/2;
     hits+=y;goals+=total;
   }
 }
 return {brier:rows.length?brier/rows.length:null,mae:rows.length?mae/rows.length:null};
}
function seasonLog(y,archive,current){
 if(y===2026)return current;
 if(y===2025){
   const prev=JSON.parse(fs.readFileSync('data/games-20252026.json')).games;
   const indexed=new Map(archive.map(r=>[r.id,r]));
   return prev.map(g=>({...g,starters:indexed.get(String(g.gameId))?.starters}));
 }
 return archive.map(({shots,...g})=>({...g,gameId:g.id,id:g.date+'_'+g.away+'_'+g.home}));
}
export function prepareQuality(current,{save=true}={}){
 const training=[],replays=[],groups=[],archive={},coefficients={};
 for(const year of [2023,2024,2025,2026]){
   const rows=readSeason(year);
   archive[year]=shotSummary(rows);
   if(rows.some(r=>r.date<year+'-09-01'||r.date>=(year+1)+'-07-01'||!String(r.id).startsWith(year+'02')))throw Error('Season boundary error in '+year);
   if(year>2023&&training.length>=600&&rows.length){
     const weights=fit(training);
     coefficients[year]=weights;
     const indexed=new Map(rows.map(r=>[r.id,r]));
     const games=seasonLog(year,rows,current);
     for(const g of games){
       const r=indexed.get(String(g.gameId));if(!r)continue;
       if(['away','home','date','hp1','ap1'].some(k=>g[k]!==r[k]))throw Error('xG identity mismatch '+r.id);
       attach(weights,r,g);
     }
     const losses=[],metrics=model.walkForward(games,losses);
     const evaluated=games.filter(g=>g.xg);
     const item={year,trained:training.length,trainingShots:weights.unblocked.n,covered:evaluated.length,
       pairs:evaluated.filter(g=>g.xg.home.goalie&&g.xg.away.goalie).length,
       shots:observedQuality(weights,rows),league:leagueControl(games),...metrics,interval:uncertainty([losses])};
     console.log('Quality replay',year,JSON.stringify(item));
     replays.push(item);groups.push(losses);
   }
   // Keep the target season out of both fitting and feature standardization.
   if(year<2026)training.push(...rows);
 }
 const total=replays.reduce((sum,r)=>sum+r.n,0);
 const pooled={year:'All',n:total,interval:uncertainty(groups)};
 for(const key of keys){
   pooled[key]={};
   for(const metric of ['brier','mae'])pooled[key][metric]=total?replays.reduce((v,r)=>v+r.n*r[key][metric],0)/total:null;
 }
 for(const k of ['covered','both','pairs'])pooled[k]=replays.reduce((v,r)=>v+r[k],0);
 const report={archive,replays,pooled};
 console.log('Quality pooled',JSON.stringify(pooled));
 if(save)fs.writeFileSync('data/quality-report.json',JSON.stringify({...report,coefficients},null,2)+'\n');
 return report;
}
