/** Starter-only first-period saves from NHL play-by-play, independent of team scores. */
import fs from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';

const season='20262027';
const nhl=process.env.FIRST_TWENTY_API||'https://api-web.nhle.com/v1';
const idOK=id=>Number.isSafeInteger(id)&&id>0;
const sides=['home','away'];
const abbrev=x=>typeof x==='string'?x:x?.default;
const eligible=g=>/^202602\d{4}$/.test(String(g.gameId))
  &&sides.every(s=>idOK(g.starters?.[s]?.id))&&g.starters.home.id!==g.starters.away.id;
const period=p=>Number(p?.periodDescriptor?.number??p?.period);
const countOK=n=>Number.isSafeInteger(n)&&n>=0;
function matches(g,shots){
  return sides.every(s=>{
    const stats=shots?.[s];
    return stats?.id===g.starters[s].id&&countOK(stats.sa)&&countOK(stats.ga)
      &&stats.ga<=stats.sa&&stats.ga<=(s==='home'?g.ap1:g.hp1);
  });
}

export function firstPeriodShots(g,feed){
  if(!eligible(g)||String(feed?.id)!==String(g.gameId)||String(feed.season)!==season
    ||Number(feed.gameType)!==2||feed.gameDate!==g.date||g.home===g.away
    ||sides.some(s=>abbrev(feed[s+'Team']?.abbrev)!==g[s]||!idOK(feed[s+'Team']?.id))
    ||feed.homeTeam.id===feed.awayTeam.id)return {reason:'game mismatch'};
  if(!['OFF','FINAL','OVER'].includes(feed.gameState)||['POST','CNCL'].includes(feed.gameScheduleState)
    ||(feed.periodDescriptor!=null&&!(period(feed)>=3)))return {reason:'not final'};
  if(!Array.isArray(feed.plays)||!feed.plays.some(p=>period(p)===1&&p.typeDescKey==='period-end'))
    return {reason:'incomplete period'};
  const shots={},goals={home:0,away:0},sog={home:0,away:0},seen=new Set();
  for(const s of sides)shots[s]={id:g.starters[s].id,sa:0,ga:0};
  for(const p of feed.plays){
    if(p?.typeDescKey!=='shot-on-goal'&&p?.typeDescKey!=='goal')continue;
    if(!idOK(period(p)))return {reason:'missing period'};
    if(period(p)!==1)continue;
    if(p.eventId!=null){
      if(seen.has(String(p.eventId)))return {reason:'duplicate event'};
      seen.add(String(p.eventId));
    }
    const owner=p.details?.eventOwnerTeamId,goal=p.typeDescKey==='goal';
    const attack=owner===feed.homeTeam.id?'home':owner===feed.awayTeam.id?'away':null;
    if(!attack)return {reason:'unknown team'};
    const defending=attack==='home'?'away':'home';
    sog[attack]++;
    if(goal)goals[attack]++;
    const id=p.details.goalieInNetId;
    // NHL code order: away goalie, away skaters, home skaters, home goalie.
    const code=String(p.situationCode??'');
    const empty=/^[01]\d\d[01]$/.test(code)&&code[defending==='home'?3:0]==='0';
    if(empty&&id==null)continue;
    if(empty||!idOK(id)||id===shots[attack].id)return {reason:'ambiguous goalie'};
    if(id!==shots[defending].id)continue; // Relief goalies do not count toward the starter.
    shots[defending].sa++;
    if(goal)shots[defending].ga++;
  }
  if(goals.home!==g.hp1||goals.away!==g.ap1)return {reason:'first-period score conflict'};
  // Some feeds include shots by period. Reconcile all team shots, including relief.
  const totals=feed.summary?.shotsByPeriod??feed.shotsByPeriod;
  const first=Array.isArray(totals)?totals.find(p=>period(p)===1):null;
  if(first&&sides.some(s=>first[s]!==sog[s]))return {reason:'first-period shot conflict'};
  return {goalieShots:shots};
}

export async function enrich(games,{fetchPlays=fetch,workers=3,budgetMs=200000,timeoutMs=9000}={}){
  const stats={total:games.length,cached:0,added:0,removed:0,requested:0,retried:0,reasons:{}};
  const skip=(reason,n=1)=>{stats.reasons[reason]=(stats.reasons[reason]||0)+n;};
  const queue=[];
  for(const g of games){
    if(eligible(g)&&matches(g,g.goalieShots)){stats.cached++;continue;}
    if(Object.hasOwn(g,'goalieShots')){delete g.goalieShots;stats.removed++;}
    if(!eligible(g)){skip('missing game or starter ID');continue;}
    queue.push({game:g,retry:false});
  }
  queue.sort((a,b)=>b.game.date.localeCompare(a.game.date)||String(b.game.gameId).localeCompare(String(a.game.gameId)));
  let failures=0,stop='';
  const deadline=Date.now()+budgetMs;
  async function worker(){
    while(queue.length&&!stop){
      const left=deadline-Date.now();
      if(left<=0){stop='time budget';break;}
      const {game,retry}=queue.shift();
      stats.requested++;
      if(retry)stats.retried++;
      const signal=AbortSignal.timeout(Math.min(left,timeoutMs));
      let feed,error='',transient=false;
      try{
        const res=await fetchPlays(nhl+'/gamecenter/'+game.gameId+'/play-by-play',{
          headers:{accept:'application/json','user-agent':'FirstTwentyGoalieShots/1.0'},signal
        });
        if(res.ok)feed=await res.json();
        else{
          error='HTTP '+res.status;transient=res.status>=500;
          if(res.status===429)stop='rate limited';
        }
      }catch{
        error=signal.aborted?'timeout':'network or JSON error';transient=true;
      }
      if(error){
        if(++failures>=6&&!stop)stop='source unavailable';
        if(!stop&&transient&&!retry)queue.push({game,retry:true});
        else skip(error);
        continue;
      }
      failures=0;
      const result=firstPeriodShots(game,feed);
      if(result.goalieShots){game.goalieShots=result.goalieShots;stats.added++;}
      else skip(result.reason);
    }
  }
  await Promise.all(Array.from({length:Math.max(1,Math.min(workers,3))},worker));
  if(queue.length)skip('deferred: '+stop,queue.length);
  stats.confirmed=stats.cached+stats.added;
  return stats;
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const file=fileURLToPath(new URL('../data/games-20262027.json',import.meta.url));
  const db=JSON.parse(fs.readFileSync(file,'utf8'));
  if(String(db.season)!==season||!db.meta?.complete||!Array.isArray(db.games)
    ||db.games.length!==db.meta.verifiedGames)throw Error('NHL shot enrichment requires verified games');
  const stats=await enrich(db.games);
  if(stats.added||stats.removed){
    const temporary=file+'.shots-'+process.pid;
    try{
      fs.writeFileSync(temporary,JSON.stringify(db,null,2)+'\n',{flag:'wx'});
      fs.renameSync(temporary,file);
    }finally{fs.rmSync(temporary,{force:true});}
  }
  console.log('Confirmed NHL first-period goalie shots: '+stats.confirmed+'/'+stats.total+' · '+stats.cached+
    ' cached · '+stats.added+' new · '+stats.requested+' requested · '+stats.retried+' retried · unavailable '+JSON.stringify(stats.reasons));
}
