/** Optional NHL starter evidence. No change to scores or verified coverage. */
import fs from 'node:fs';
import {fileURLToPath, pathToFileURL} from 'node:url';

const season='20262027';
const nhl=process.env.FIRST_TWENTY_API||'https://api-web.nhle.com/v1';
const hasGameId=g=>/^202602\d{4}$/.test(String(g.gameId));
const localized=x=>typeof x==='string'?x:x?.default;
const playerOK=p=>Number.isSafeInteger(p?.id)&&p.id>0&&typeof p.name==='string'
  &&p.name.trim().length>0&&p.name.length<=100&&!/[<>\u0000-\u001f]/u.test(p.name);
const pairOK=p=>playerOK(p?.home)&&playerOK(p?.away)&&p.home.id!==p.away.id;

export function confirmedPair(g,box){
  if(!hasGameId(g)||String(box?.id)!==String(g.gameId)||String(box.season)!==season
    ||Number(box.gameType)!==2||box.gameDate!==g.date||g.home===g.away
    ||localized(box.homeTeam?.abbrev)!==g.home||localized(box.awayTeam?.abbrev)!==g.away)
    return {reason:'different game'};
  if(!['OFF','FINAL','OVER'].includes(box.gameState)||['POST','CNCL'].includes(box.gameScheduleState)
    ||(box.periodDescriptor!=null&&!(Number(box.periodDescriptor.number)>=3)))
    return {reason:'not final'};
  // Some boxscores also contain the linescore. If present, require an exact match.
  const periods=box.summary?.linescore?.byPeriod;
  if(Array.isArray(periods)){
    const first=periods.find(p=>Number(p?.periodDescriptor?.number??p?.period)===1);
    if(first&&(first.home!==g.hp1||first.away!==g.ap1))return {reason:'first-period conflict'};
  }
  const starters={};
  for(const side of ['home','away']){
    const goalies=box.playerByGameStats?.[side+'Team']?.goalies;
    const marked=Array.isArray(goalies)?goalies.filter(p=>p?.starter===true):[];
    if(marked.length!==1)return {reason:'missing or ambiguous starter'};
    const goalie=marked[0],name=localized(goalie.name);
    starters[side]={id:goalie.playerId,name:typeof name==='string'?name.trim():''};
  }
  return pairOK(starters)?{starters}:{reason:'invalid starter identity'};
}

// Cached pairs belong to the checked NHL game ID. The updater drops them if that ID changes.
// Missing starters stay missing and are retried on future refreshes, newest games first.
export async function enrich(games,{fetchBox=fetch,workers=3,budgetMs=180000,timeoutMs=8000}={}){
  const stats={total:games.length,cached:0,added:0,requested:0,removed:0,reasons:{}};
  const skipped=(reason,n=1)=>{stats.reasons[reason]=(stats.reasons[reason]||0)+n;};
  const queue=[];
  for(const g of games){
    if(hasGameId(g)&&pairOK(g.starters)){stats.cached++;continue;}
    if(Object.hasOwn(g,'starters')){delete g.starters;stats.removed++;}
    if(!hasGameId(g)){skipped('no NHL game ID');continue;}
    queue.push(g);
  }
  queue.sort((a,b)=>b.date.localeCompare(a.date)||String(b.gameId).localeCompare(String(a.gameId)));
  const deadline=Date.now()+budgetMs;
  let failures=0,stop='';
  async function worker(){
    while(queue.length&&!stop){
      const left=deadline-Date.now();
      if(left<=0){stop='time budget';break;}
      const game=queue.shift();
      stats.requested++;
      const signal=AbortSignal.timeout(Math.min(left,timeoutMs));
      let box;
      try{
        const response=await fetchBox(nhl+'/gamecenter/'+game.gameId+'/boxscore',{
          headers:{accept:'application/json','user-agent':'FirstTwentyStarterCheck/1.0'},signal
        });
        if(!response.ok){
          skipped('HTTP '+response.status);
          if(response.status===429)stop='rate limited';
          else if(++failures>=6)stop='source unavailable';
          continue;
        }
        box=await response.json();
      }catch{
        skipped(signal.aborted?'timeout':'network or JSON error');
        if(++failures>=6)stop='source unavailable';
        continue;
      }
      failures=0;
      const result=confirmedPair(game,box);
      if(result.starters){game.starters=result.starters;stats.added++;}
      else skipped(result.reason);
    }
  }
  await Promise.all(Array.from({length:Math.max(1,Math.min(workers,3))},worker));
  if(queue.length)skipped('deferred: '+stop,queue.length);
  stats.confirmed=stats.cached+stats.added;
  return stats;
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const file=fileURLToPath(new URL('../data/games-20262027.json',import.meta.url));
  const db=JSON.parse(fs.readFileSync(file,'utf8'));
  if(String(db.season)!==season||!db.meta?.complete||!Array.isArray(db.games)
    ||db.games.length!==db.meta.verifiedGames)throw Error('Starter enrichment requires the verified current-season database');
  const stats=await enrich(db.games);
  if(stats.added||stats.removed){
    const temporary=file+'.starters-'+process.pid;
    try{
      fs.writeFileSync(temporary,JSON.stringify(db,null,2)+'\n',{flag:'wx'});
      fs.renameSync(temporary,file);
    }finally{fs.rmSync(temporary,{force:true});}
  }
  console.log('Confirmed NHL starting pairs: '+stats.confirmed+'/'+stats.total+' · '+stats.cached+
    ' cached · '+stats.added+' new · '+stats.requested+' requested · unavailable '+JSON.stringify(stats.reasons));
}
