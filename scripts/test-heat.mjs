import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source = fs.readFileSync(new URL('./heat.js',import.meta.url),'utf8');
const heat = vm.runInNewContext(source+'\nFirstTwentyHeat;');
function game(date,gf,ga,away=false) {
  const home = away ? 'BOS' : 'MTL', visitor = away ? 'MTL' : 'BOS';
  return Object.freeze({date,id:[date,visitor,home].join('_'),home,away:visitor,
    hp1:away ? ga : gf,ap1:away ? gf : ga});
}
const rows = [
  game('2026-11-01',0,0),game('2026-11-02',0,1,true),game('2026-11-03',1,1),
  game('2026-11-04',2,0,true),game('2026-11-05',0,1),game('2026-11-06',1,0,true),
  game('2026-11-07',0,2),game('2026-11-08',0,3,true),game('2026-11-09',3,1),
  game('2026-11-10',1,0),game('2027-01-05',0,1,true)
];
const input = Object.freeze([...rows].reverse().concat([
  rows[2],{...rows[2]},game('2026-04-05',0,1),game('2027-09-05',1,1),
  game('2026-09-31',0,0),{...rows[1],id:'bad',hp1:null},
  {...rows[1],id:'playoff',gameId:'2026030001'},{...rows[1],id:'badteam',home:'XXX'},
  {...rows[1],id:'unrelated',away:'TOR'},null
]));
const before='2026-11-10';
const a = heat.team(input,'MTL',{before,window:5});
assert.equal(a.recent.games[0],rows[4]);
assert.equal(a.recent.games[4],rows[8]);
assert.equal(a.season.n,9);
assert.equal(a.recent.n,5);
assert.equal(a.recent.hits,3);
assert.equal(a.recent.rate,.6);
assert.equal(a.recent.gf,4/5);
assert.equal(a.recent.ga,7/5);
assert.equal(a.earlier.n,4);
assert.equal(a.earlier.hits,2);
assert(Math.abs(a.delta-10)<1e-9);
assert.equal(a.streak,3);
assert.equal(heat.team(input,'MTL').streak,-2);
const v = heat.team(input,'MTL',{before,venue:'home',window:5});
assert.equal(v.season.n,5);
assert.equal(v.recent.hits,3);
assert.equal(v.earlier.n,0);
assert.equal(v.delta,null);
assert.equal(v.streak,2);
const changed = heat.team(input,'MTL',{since:'2026-11-08',before});
assert.equal(changed.recent.n,2);
assert.equal(changed.earlier.n,7);
assert.equal(changed.streak,3);
assert.equal(changed.recent.gf,1.5);
assert.equal(changed.recent.ga,2);
const empty = heat.team(input,'MTL',{before:'2026-11-01'});
assert.equal(empty.season.n,0);
assert.equal(empty.streak,0);
for (const key of ['rate','gf','ga']) assert.equal(empty.recent[key],null);
assert.equal(empty.delta,null);
const future = heat.team(input,'MTL',{before,since:before});
assert.equal(future.earlier.n,9);
assert.equal(future.recent.n,0);
assert.equal(future.delta,null);
const sub = heat.summarize([rows[7],rows[3],rows[7]],'MTL');
assert.equal(sub.n,2);
assert.equal(sub.hits,2);
assert.equal(sub.gf,1);
assert.equal(sub.ga,1.5);
assert.equal(sub.games[0],rows[3]);
const g = {...rows[0],starters:{home:{id:1,name:' Home '},away:{id:2,name:'Away'}}};
assert.equal(heat.starter(g,'MTL').name,'Home');
assert.equal(heat.starter(g,'BOS').id,2);
assert.equal(heat.starter(g,'PIT'),null);
assert.equal(heat.starter(rows[0],'MTL'),null);
for (const home of [{id:'1',name:'X'},{id:1,name:'  '},{id:0,name:'X'},null])
  assert.equal(heat.starter({...g,starters:{home}},'MTL'),null);
// A returning goalie has no starts before this date. Unknown starts stay out
// of both goalie groups but count towards the five team games.
const starts=rows.slice(0,10).map((row,i)=>({...row,starters:i===7?{}:{
  [row.home==='MTL'?'home':'away']:{id:[5,8].includes(i)?1:2,name:'Starter'}
}}));
const fixed=heat.team(starts,'MTL',{since:'2026-11-06'});
const returned=heat.byStarter(fixed,1);
assert.equal(fixed.recent.n,5);
assert.equal(returned.recent.n,2);
assert.equal(returned.recent.hits,1);
assert.equal(returned.recent.gf,2);
assert.equal(returned.recent.ga,.5);
assert.equal(returned.earlier.rate,null);
assert.equal(returned.otherRecent.n,2);
assert.equal(returned.otherEarlier.n,5);
assert.equal(heat.byStarter(fixed,2).recent.hits,returned.otherRecent.hits);
assert.equal(heat.byStarter(fixed,2).otherEarlier.n,0);
// League-wide reconciliation without hard-coding a daily game count.
const db = JSON.parse(fs.readFileSync(new URL('../data/games-20262027.json',import.meta.url),'utf8'));
const teams = [...new Set(db.games.flatMap(g=>[g.away,g.home]))];
let total=0, hits=0;
for (const code of teams) {
  const r = heat.team(db.games,code);
  total += r.season.n;
  hits += r.season.hits;
  assert.equal(r.recent.n,Math.min(10,r.season.n));
  assert.equal(r.earlier.n+r.recent.n,r.season.n);
}
assert.equal(total,2*db.games.length);
assert.equal(hits,2*db.games.filter(g=>g.hp1+g.ap1>=2).length);
console.log('PASS: heat windows, pregame cutoffs, venue, streaks, date splits, starters and league totals.');

// A past board game must open the same pregame sample on Matchup and Heat.
const page=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const code=page.split('<script>')[1].split('function ranks()')[0];
const fixture=db.games[Math.floor(db.games.length/2)];
const context={document:{querySelector:selector=>{
  assert.equal(selector,'#boardDate');
  return {value:fixture.date};
}}};
const app=vm.runInNewContext(code+'\n({matchupGames,matchResult,seasonGames,FirstTwentyHeat,FirstTwentyEngine,TEAMS})',context);
const past=db.games.filter(g=>g.date<fixture.date);
assert.equal(app.matchupGames().length,past.length);
const {home,away}=fixture;
const expected=app.FirstTwentyEngine.predict({home,away,mode:'current',teams:app.TEAMS,current:past});
const got=app.matchResult(home,away,'current');
assert.equal(got.p,expected.p);
assert.equal(got.hCurrentN,expected.hCurrentN);
assert.equal(got.aCurrentN,expected.aCurrentN);
for (const c of [home,away]) {
  const team=app.FirstTwentyHeat.team(app.seasonGames(),c,{before:fixture.date});
  assert.equal(team.season.n,past.filter(g=>g.home===c||g.away===c).length);
  assert(team.season.games.every(g=>g.date<fixture.date));
}
console.log('PASS: historical Matchup, Heat and pregame board agree on the cutoff.');
