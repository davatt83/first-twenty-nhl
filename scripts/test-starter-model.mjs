import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const read = path => fs.readFileSync(new URL(path,import.meta.url),'utf8');
const {engine,model} = vm.runInNewContext([
  read('./engine.js'),read('./starter-model.js'),
  '({engine:FirstTwentyEngine,model:StarterModel})'
].join('\n'));
const teams = JSON.parse(read('../model.template.html').match(/const TEAMS=(\{[^\n]+\});/)[1]);
const close = (got,expected) => assert.ok(Math.abs(got-expected)<1e-11,got+' != '+expected);
const player = id => ({id,name:'Goalie '+id});
function game(date,away,home,ap1,hp1,[aid,asa,aga],[hid,hsa,hga]){
  return {date,id:[date,away,home].join('_'),away,home,ap1,hp1,
    starters:{away:player(aid),home:player(hid)},
    goalieShots:{away:{id:aid,sa:asa,ga:aga},home:{id:hid,sa:hsa,ga:hga}}};
}
// The second Buffalo starter surrendered two goals before being relieved.
// The third goal against Buffalo still belongs in the team scoring baseline.
const a=game('2026-10-01','MTL','BUF',0,1,[201,10,1],[101,12,0]);
const b=game('2026-10-03','BOS','BUF',3,0,[301,10,0],[102,8,2]);
const c=game('2026-10-05','MTL','TOR',1,3,[202,10,3],[401,10,1]);
const rows=[a,b,c];
const state=model.history(rows,'2026-10-06');
const predict=(picks={},s=state)=>model.predict(s,teams,'MTL','BUF',picks);
const neutral=predict();
const ref=engine.predict({home:'BUF',away:'MTL',teams,current:rows,mode:'current'});
close(neutral.total,ref.lambda);
close(neutral.p,ref.p);
close(neutral.away.mean,(ref.a.gf/ref.a.n+ref.h.ga/ref.h.n)/2);
close(neutral.home.mean,(ref.h.gf/ref.h.n+ref.a.ga/ref.a.n)/2);
close(neutral.away.gf,.5);
close(neutral.home.gf,.5);
assert.equal(state.players.get(102).ga,2);
close(state.players.get(102).save,.75);
close(state.league.rate,7/60);
close(state.league.volume,10);
assert.equal(model.priorShots,200);
const q1=200*(7/60)/(12+200),q2=(2+200*(7/60))/(8+200);
const mix=(12*q1+8*q2)/20;
close(state.players.get(101).adjusted,q1);
close(state.players.get(102).adjusted,q2);
const best=predict({home:101}),worst=predict({home:102});
close(best.away.goalie.mix,mix);
close(best.away.delta,.5*10*(q1-mix));
close(12*best.away.delta+8*worst.away.delta,0);
assert(best.p<neutral.p&&neutral.p<worst.p);
assert(best.away.score<neutral.away.score&&neutral.away.score<worst.away.score);
close(best.home.mean,neutral.home.mean);
close(worst.home.mean,neutral.home.mean);
const awayOnly=predict({away:201}),pair=predict({away:201,home:102});
assert(awayOnly.home.mean<neutral.home.mean);
close(awayOnly.away.mean,neutral.away.mean);
close(pair.home.mean,awayOnly.home.mean);
close(pair.away.mean,worst.away.mean);
close(pair.p,engine.poiss(pair.total));
close(pair.home.score,1-Math.exp(-pair.home.mean));
assert.throws(()=>predict({home:101,away:101}),/different goalies/i);

// The only goalie in a team's prior venue mix has no incremental effect.
const solo=predict({home:101,away:201},model.history([a],'2026-10-02'));
assert(solo.away.goalie.applicable&&solo.home.goalie.applicable);
close(solo.total,solo.base);
close(solo.p,solo.baseP);
const debut=predict({home:999,away:998});
assert(!debut.away.goalie.applicable&&!debut.home.goalie.applicable);
close(debut.p,neutral.p);
const opening=model.history(rows,'2026-10-01');
assert.equal(opening.players.size,0);
assert.equal(opening.league.rate,null);
const first=predict({home:101,away:201},opening);
close(first.home.mean,.85);
close(first.away.mean,.85);
const noShots=rows.map(({goalieShots,...g})=>g);
const incomplete=model.history(noShots,'2026-10-06');
assert.equal(incomplete.players.get(101).save,null);
const unmeasured=predict({home:101,away:201},incomplete);
close(unmeasured.p,neutral.p);
assert(!unmeasured.away.goalie.applicable);
assert.equal(model.walkForward(noShots,teams).both.n,0);
for(const invalid of [{id:999,sa:12,ga:0},{id:101,sa:10,ga:1},{id:101,sa:0,ga:0},
                      {id:101,sa:-1,ga:0},{id:101,sa:2,ga:3}]){
  const copy={...a,goalieShots:{...a.goalieShots,home:invalid}};
  const h=model.history([copy],'2026-10-02');
  assert.equal(h.players.get(101).sa,0);
  assert(!predict({home:101},h).away.goalie.applicable);
}
const noStarter={...a,starters:{away:a.starters.away}};
assert(!model.history([noStarter],'2026-10-02').players.has(101));

// Transferred players keep their shot record by player ID, while a club's
// historical mix only includes shots from its own games at that venue.
const transfer=game('2026-11-02','VAN','OTT',1,2,[501,8,2],[101,15,1]);
const traded=model.history([...rows,transfer],'2026-11-03');
const moved=traded.players.get(101);
assert.equal(moved.n,2);
assert.equal(moved.teams.get('BUF'),1);
assert.equal(moved.teams.get('OTT'),1);
assert.equal(moved.sa,27);
close(moved.save,26/27);
assert.equal(traded.clubs.get('BUF-home').shares.get(101),12);
assert.equal(traded.clubs.get('OTT-home').shares.get(101),15);

// Scores and shots from the cutoff and beyond must not change a prediction.
const later=game('2026-10-06','MTL','BUF',2,0,[201,13,0],[102,10,2]);
const sameDay=game('2026-10-06','BOS','TOR',1,1,[301,11,1],[401,9,1]);
const extra=[later,sameDay,transfer,{...a,gameType:1},{...b,gameId:2026030001},
             {...a,date:'2026-04-19'},{...a,date:'2027-07-04'}];
const cutoff=model.history([...extra,...rows],later.date);
assert.equal(cutoff.rows.length,3);
close(predict({away:201,home:102},cutoff).p,pair.p);
const finalDate=[...rows,later,sameDay];
const check=model.walkForward(finalDate,teams);
assert.equal(check.all.n,5);
assert.equal(check.both.n,2);
assert(check.changed>0);
// Retain actual lineups and labels while altering the last day's shot data.
// If either game contributes to that day's model, aggregate scores will change.
const perturbed=finalDate.map(g=>g.date!==later.date?g:{...g,goalieShots:{
  home:{...g.goalieShots.home,sa:50},away:{...g.goalieShots.away,sa:45}}});
assert.deepEqual(check,model.walkForward(perturbed,teams));
const shuffled=model.walkForward([...finalDate].reverse(),teams);
close(check.all.brier,shuffled.all.brier);
close(check.all.mae,shuffled.all.mae);
const empty=model.walkForward([],teams);
assert.equal(empty.all.n,0);
assert.equal(empty.all.mae,null);
assert.equal(empty.both.brier,null);

const db=JSON.parse(read('../data/games-20262027.json')).games;
const actual=model.walkForward(db,teams);
const reference=engine.walkForward({teams,current:db,mode:'current'});
assert.equal(actual.all.n,db.length);
close(actual.all.baseBrier,reference.metrics.baseline.brier);
let error=0;
for(const g of db){
  const pre=db.filter(x=>x.date<g.date);
  const m=engine.predict({teams,current:pre,mode:'current',home:g.home,away:g.away});
  error+=Math.abs((m.a.gf/m.a.n+m.h.ga/m.h.n)/2-g.ap1);
  error+=Math.abs((m.h.gf/m.h.n+m.a.ga/m.a.n)/2-g.hp1);
}
close(actual.all.baseMae,error/(2*db.length));
assert(actual.changed<=db.length&&actual.both.n<=db.length);
if(!db.some(g=>g.goalieShots)){
  close(actual.all.mae,actual.all.baseMae);
  close(actual.all.brier,actual.all.baseBrier);
  assert.equal(actual.changed,0);
}
console.log('PASS: first-period starter scenarios, shot shares, relief, transfers, missing data, and pregame cutoffs.');
console.log('Starter walk-forward:',JSON.stringify(actual));
