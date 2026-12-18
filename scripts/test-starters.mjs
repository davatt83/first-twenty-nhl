/** Network-free starter verification and outage fixtures. */
import assert from 'node:assert/strict';
import {confirmedPair,enrich} from './starters.mjs';

const game=(n=1)=>({
  gameId:String(2026020000+n),date:'2026-12-'+String(n).padStart(2,'0'),
  home:'TOR',away:'MTL',hp1:0,ap1:1
});
const pair={home:{id:111,name:'G. Home'},away:{id:222,name:'G. Away'}};
function makeBox(g){
  return {
    id:Number(g.gameId),season:20262027,gameType:2,gameDate:g.date,gameState:'OFF',periodDescriptor:{number:3},
    homeTeam:{abbrev:'TOR'},awayTeam:{abbrev:'MTL'},
    summary:{linescore:{byPeriod:[{periodDescriptor:{number:1},home:0,away:1}]}},
    playerByGameStats:{
      homeTeam:{goalies:[
        {playerId:333,starter:false,name:{default:'R. Relief'},toi:'59:00',decision:'W'},
        {playerId:111,starter:true,name:{default:'G. Home'},toi:'01:00'}]},
      awayTeam:{goalies:[{playerId:222,starter:true,name:'G. Away'}]}
    }
  };
}
const g=game();
assert.deepEqual(confirmedPair(g,makeBox(g)),{starters:pair});
const noLines=makeBox(g);delete noLines.summary;
assert.deepEqual(confirmedPair(g,noLines),{starters:pair});
for(const change of [
  b=>b.id++,b=>b.gameDate='2026-12-02',b=>b.season=20252026,b=>b.gameType=3,
  b=>b.homeTeam.abbrev='BOS',b=>b.awayTeam.abbrev='BOS',b=>b.gameState='LIVE',
  b=>b.gameScheduleState='CNCL',b=>b.periodDescriptor.number=2,
  b=>b.summary.linescore.byPeriod[0].away=2,b=>delete b.playerByGameStats,
  b=>b.playerByGameStats.homeTeam.goalies[0].starter=true,
  b=>b.playerByGameStats.awayTeam.goalies[0].starter='true',
  b=>b.playerByGameStats.awayTeam.goalies[0].playerId=111,
  b=>b.playerByGameStats.awayTeam.goalies[0].playerId=0,
  b=>b.playerByGameStats.awayTeam.goalies[0].name='  '
]){
  const rejected=makeBox(g);change(rejected);
  assert(confirmedPair(g,rejected).reason,'Accepted invalid boxscore: '+change);
}
const rows=[{...game(1),starters:pair},game(2),game(3),game(4),game(5),game(6),game(7)];
delete rows[1].gameId;
const before=structuredClone(rows);
const calls=[];let active=0,peak=0;
const stats=await enrich(rows,{workers:12,fetchBox:async url=>{
  const id=url.split('/').at(-2);
  calls.push(id);peak=Math.max(peak,++active);
  await new Promise(resolve=>setImmediate(resolve));active--;
  const box=makeBox(rows.find(r=>r.gameId===id));
  if(id===game(3).gameId)box.gameState='LIVE';
  return {ok:true,json:async()=>box};
}});
assert.deepEqual(calls,before.slice(2).reverse().map(r=>r.gameId));
assert(peak<=3&&peak>0);
assert.equal(stats.confirmed,5);
assert.equal(stats.cached,1);
assert.equal(stats.added,4);
assert.equal(stats.reasons['no NHL game ID'],1);
assert.equal(stats.reasons['not final'],1);
for(const row of before.slice(3))row.starters=pair;
assert.deepEqual(rows,before,'Enrichment must not alter scores, order or unrelated fields');

const queued=Array.from({length:20},(_,i)=>game(i+1));
const unchanged=structuredClone(queued);
for(const [fetchBox,reason,attempts] of [
  [async()=>({ok:false,status:429}),'deferred: rate limited',1],
  [async()=>({ok:false,status:503}),'deferred: source unavailable',6],
  [async()=>{throw Error('offline');},'deferred: source unavailable',6]
]){
  const status=await enrich(queued,{workers:1,fetchBox});
  assert.equal(status.requested,attempts);
  assert.equal(status.reasons[reason],queued.length-attempts);
  assert.equal(status.confirmed,0);
}
const expired=await enrich(queued,{budgetMs:0,fetchBox:async()=>{throw Error('no time left');}});
assert.equal(expired.requested,0);
assert.equal(expired.reasons['deferred: time budget'],20);
assert.deepEqual(queued,unchanged);
console.log('PASS: confirmed NHL starter pairs, matching games, cached rows, recent-first coverage and bounded outages');
