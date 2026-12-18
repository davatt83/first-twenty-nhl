import assert from 'node:assert/strict';
import {extract} from './xg-events.mjs';

const id='2026020010',date='2026-10-09';
const game={gameId:id,home:'TOR',away:'MTL',date,ap1:2,hp1:1,
  starters:{away:{id:22},home:{id:11}},goalieShots:{away:{id:22,sa:2,ga:1},home:{id:11,sa:1,ga:0}}};
const event=(eventId,typeDescKey,owner,goalieInNetId,xCoord,yCoord,situationCode='1551')=>({
  eventId,sortOrder:eventId,typeDescKey,periodDescriptor:{number:1},situationCode,
  timeInPeriod:'00:'+String(eventId).padStart(2,'0'),
  details:{eventOwnerTeamId:owner,goalieInNetId,xCoord,yCoord,shotType:'Wrist'}
});
const feed={id:+id,season:20262027,gameType:2,gameState:'OFF',gameDate:date,periodDescriptor:{number:3},
  homeTeam:{abbrev:'TOR',id:1},awayTeam:{abbrev:'MTL',id:2},
  summary:{shotsByPeriod:[{periodDescriptor:{number:1},home:2,away:3}]},
  plays:[
    {...event(1,'period-start'),homeTeamDefendingSide:'left'},
    {...event(2,'giveaway',2),details:{eventOwnerTeamId:2,zoneCode:'N'}},
    event(3,'shot-on-goal',1,22,79,10,'1451'),
    event(5,'goal',1,22,79,-10,'1451'),
    event(6,'missed-shot',2,undefined,-70,0,'1541'),
    event(8,'blocked-shot',2),
    event(10,'shot-on-goal',2,11,-90,1),
    event(11,'stoppage'),
    event(12,'goal',2,33,undefined,3), // relief
    event(15,'goal',2,undefined,-70,0,'1560'), // empty net
    event(20,'period-end'),
    {...event(21,'goal',1,22,45,9),periodDescriptor:{number:2}}
  ]};
const got=extract(feed,id,game);
assert(got.row,got.reason);
assert.deepEqual(got.row,{id,date,away:'MTL',home:'TOR',ap1:2,hp1:1,shots:[
  [1,22,14.1,45,'wrist',1,0,1,1,0,1,0],
  [1,22,14.1,45,'wrist',1,1,0,0,90,1,1],
  [0,0,19,0,'wrist',1,0,0,0,0,0,0],
  [0,11,1.4,135,'wrist',0,0,0,0,0,1,0],
  [0,33,-1,-1,'wrist',0,0,0,0,0,1,1]
]});
assert.deepEqual(extract({...feed,plays:[...feed.plays].reverse()},+id),got);
const flipped=structuredClone(feed);
flipped.plays[0].homeTeamDefendingSide='right';
for(const e of flipped.plays)if(Number.isFinite(e.details.xCoord))e.details.xCoord*=-1;
assert.deepEqual(extract(flipped,id),got);
delete flipped.plays[0].homeTeamDefendingSide;
assert.deepEqual(extract(flipped,id),got);
const other=structuredClone(feed);
other.plays[3].timeInPeriod='00:07';
assert.equal(extract(other,id,game).row.shots[1][6],0);
for(const mutate of [
 f=>f.id++,f=>f.season--,f=>f.gameType=3,f=>f.gameDate='2026-02-30',f=>f.gameState='LIVE',
 f=>f.homeTeam.abbrev='BOS',f=>f.homeTeam.id=2,f=>f.plays[3].details.goalieInNetId=23,
 f=>f.plays[2].details.goalieInNetId=11,f=>f.plays[3].eventId=3,f=>f.plays[2].details.eventOwnerTeamId=99,
 f=>f.plays[3].typeDescKey='shot-on-goal',f=>f.plays.splice(10,1),f=>f.plays[9].situationCode='1551',
 f=>f.summary.shotsByPeriod[0].home++,f=>f.plays[3].periodDescriptor=null
]){
 const v=structuredClone(feed);mutate(v);assert(extract(v,id,game).reason,'Should reject '+mutate);
}
console.log('PASS: NHL first-period xG shot features, chronology, goalie identity, geometry, and score checks.');
