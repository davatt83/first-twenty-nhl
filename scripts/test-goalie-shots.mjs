import assert from 'node:assert/strict';
import {firstPeriodShots,enrich} from './goalie-shots.mjs';

const game=(n=1)=>({
  gameId:String(2026020000+n),date:'2026-12-'+String(n).padStart(2,'0'),
  home:'TOR',away:'MTL',hp1:1,ap1:2,
  starters:{home:{id:11,name:'A'},away:{id:22,name:'B'}}
});
const play=(eventId,team,id,goal=false,situationCode='1551',number=1)=>({
  eventId,periodDescriptor:{number},situationCode,typeDescKey:goal?'goal':'shot-on-goal',
  details:{eventOwnerTeamId:team,goalieInNetId:id}
});
const end={periodDescriptor:{number:1},typeDescKey:'period-end'};
const feed=g=>({
  id:+g.gameId,season:20262027,gameType:2,gameState:'OFF',gameDate:g.date,periodDescriptor:{number:3},
  homeTeam:{abbrev:'TOR',id:1},awayTeam:{abbrev:'MTL',id:2},
  summary:{shotsByPeriod:[{periodDescriptor:{number:1},home:3,away:4}]},
  plays:[play(1,1,22),play(2,1,22),play(3,2,11),play(4,2,11,true),
    play(5,2,33,true),play(6,2,33), // substitution
    play(7,1,undefined,true,'0651'), // empty away net
    {...play(8,1,22),typeDescKey:'missed-shot'},end,play(9,1,22,true,'1551',2)]
});
const g=game();
const expected={home:{id:11,sa:2,ga:1},away:{id:22,sa:2,ga:0}};
assert.deepEqual(firstPeriodShots(g,feed(g)),{goalieShots:expected});
const empty=feed(g);
empty.plays=[end];delete empty.summary;
assert.deepEqual(firstPeriodShots({...g,hp1:0,ap1:0},empty).goalieShots,
  {home:{id:11,sa:0,ga:0},away:{id:22,sa:0,ga:0}});
empty.plays.unshift(play(1,2,null,true,'1560'));
assert.equal(firstPeriodShots({...g,hp1:0,ap1:1},empty).goalieShots.home.ga,0);
assert(firstPeriodShots({...g,hp1:0},feed(g)).reason);
for(const mutate of [
 p=>p.id++,p=>p.season--,p=>p.gameType=3,p=>p.gameDate='2027-01-01',p=>p.gameState='LIVE',
 p=>p.homeTeam.abbrev='BOS',p=>p.awayTeam.id=1,p=>p.periodDescriptor.number=2,p=>p.plays.splice(8,1),
 p=>p.plays[6].situationCode='1551',p=>p.plays[0].details.goalieInNetId=11,p=>p.plays[0].details.eventOwnerTeamId=3,
 p=>p.plays[1].eventId=1,p=>p.plays[0].details.goalieInNetId=0,p=>p.summary.shotsByPeriod[0].home=4
]){
  const p=feed(g);mutate(p);assert(firstPeriodShots(g,p).reason,'Unexpectedly accepted '+mutate);
}
const rows=[game(1),game(2),game(3),game(4),game(5)];
rows[0].goalieShots=structuredClone(expected);
rows[1].goalieShots={...expected,home:{id:777,sa:5,ga:0}};
delete rows[2].starters;
rows[2].goalieShots=structuredClone(expected);
const calls=[];
const result=await enrich(rows,{workers:1,fetchPlays:async url=>{
  const id=url.split('/').at(-2);
  calls.push(+id-2026020000);
  if(calls.length===1)return {ok:false,status:503};
  return {ok:true,json:async()=>feed(rows.find(x=>x.gameId===id))};
}});
assert.deepEqual(calls,[5,4,2,5]);
assert.equal(result.confirmed,4);
assert.equal(result.cached,1);
assert.equal(result.removed,2);
assert.equal(result.retried,1);
for(const r of rows)assert.deepEqual(r.goalieShots,r.starters?expected:undefined);
const offline=Array.from({length:20},(_,i)=>game(i+1));
for(const [budgetMs,status,count] of [[0,500,0],[5000,429,1],[5000,500,6]]){
 const stats=await enrich(offline,{budgetMs,workers:1,fetchPlays:async()=>({ok:false,status})});
 assert.equal(stats.requested,count);assert.equal(stats.confirmed,0);
 assert.equal(Object.values(stats.reasons).reduce((s,n)=>s+n,0),offline.length);
}
console.log('PASS: NHL starter shots, substitutions, empty nets, score and shot reconciliation, cache and outage limits.');
