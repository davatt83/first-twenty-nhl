/** Convert an official final NHL game to compact first-period shot features.
 * Each tuple stores home attack, goalie ID, distance, |angle|, type, skater
 * advantage, rebound, rush proxy, turnover, rebound angle change, on goal, goal.
 * Unknown coordinates are (-1,-1). Keep both outcomes out of model inputs.
 */
const shots=new Set(['missed-shot','shot-on-goal','goal']);
const stops=new Set(['faceoff','stoppage','penalty','period-start','period-end','game-end']);
const period=p=>Number(p?.periodDescriptor?.number??p?.period);
const idOK=x=>Number.isSafeInteger(x)&&x>0;
const code=t=>t?.abbrev?.default??t?.abbrev;
const round=x=>Math.round(10*x)/10;
function seconds(p){
  const t=p.timeInPeriod;
  return /^\d{1,2}:[0-5]\d$/.test(t)?60*Number(t.split(':')[0])+Number(t.slice(-2)):NaN;
}
function geometry(d,dir){
  const {xCoord:x,yCoord:y}=d;
  if(!dir||!Number.isFinite(x)||!Number.isFinite(y)||Math.abs(x)>100||Math.abs(y)>43)
    return {feet:-1,angle:null};
  const dx=89-dir*x;
  return {feet:round(Math.hypot(dx,y)),angle:Math.atan2(y,dx)*180/Math.PI};
}
export function extract(feed,expectedId,game=null){
  const id=String(expectedId),year=Number(id.slice(0,4)),date=feed?.gameDate;
  const home=code(feed?.homeTeam),away=code(feed?.awayTeam);
  if(!/^20\d\d02\d{4}$/.test(id)||String(feed?.id)!==id||Number(feed.gameType)!==2||
     String(feed.season)!==String(year)+String(year+1)||!/^\d{4}-\d\d-\d\d$/.test(date)||
     !(date>=year+'-09-01'&&date<(year+1)+'-07-01')||!Number.isFinite(Date.parse(date))||
     new Date(date).toISOString().slice(0,10)!==date||!(/^[A-Z]{3}$/.test(home)&&/^[A-Z]{3}$/.test(away))||
     home===away||!idOK(feed.homeTeam.id)||!idOK(feed.awayTeam.id)||feed.homeTeam.id===feed.awayTeam.id||
     (game&&((game.gameId!=null&&String(game.gameId)!==id)||game.date!==date||game.home!==home||game.away!==away)))
    return {reason:'game mismatch'};
  if(!['OFF','FINAL','OVER'].includes(feed.gameState)||['CNCL','POST'].includes(feed.gameScheduleState)||
     (feed.periodDescriptor!=null&&!(period(feed)>=3)))return {reason:'not final'};
  if(!Array.isArray(feed.plays)||!feed.plays.some(p=>period(p)===1&&p.typeDescKey==='period-end'))
    return {reason:'incomplete period'};
  if(feed.plays.some(p=>shots.has(p?.typeDescKey)&&!idOK(period(p))))return {reason:'missing period'};
  const row={id,date,away,home,ap1:0,hp1:0,shots:[]},seen=new Set(),sog={away:0,home:0};
  const events=feed.plays.filter(p=>period(p)===1);
  if(events.every(p=>Number.isFinite(p.sortOrder)))events.sort((a,b)=>a.sortOrder-b.sortOrder);
  // A home team defending the left goal attacks +x. If the feed omits that
  // metadata, estimate its orientation from unblocked attempts seen so far.
  let knownDir=0,votes=0,save=null,transition=null,turnover=null;
  for(const p of events){
    const kind=p.typeDescKey,d=p.details||{},owner=d.eventOwnerTeamId,t=seconds(p);
    const side=owner===feed.homeTeam.id?1:owner===feed.awayTeam.id?0:null;
    if(p.homeTeamDefendingSide==='left')knownDir=1;
    if(p.homeTeamDefendingSide==='right')knownDir=-1;
    if(stops.has(kind)){
      save=transition=turnover=null;
      if(kind==='faceoff'&&side!==null&&['D','N'].includes(d.zoneCode))transition={attack:side,t};
      continue;
    }
    if(kind==='giveaway'||kind==='takeaway'){
      save=transition=turnover=null;
      if(side!==null){
        const attack=kind==='takeaway'?side:1-side;
        turnover={attack,t};
        if(d.zoneCode==='N'||d.zoneCode===(kind==='takeaway'?'D':'O'))transition={attack,t};
      }
      continue;
    }
    if(!shots.has(kind)){
      if(kind==='blocked-shot'||kind==='hit')save=transition=turnover=null;
      continue;
    }
    if(side===null)return {reason:'unknown team'};
    if(p.eventId!=null){
      if(seen.has(p.eventId))return {reason:'duplicate event'};
      seen.add(p.eventId);
    }
    const target=Number(kind!=='missed-shot'),goal=Number(kind==='goal');
    const attack=side?'home':'away';
    sog[attack]+=target;
    row[side?'hp1':'ap1']+=goal;
    const sit=String(p.situationCode??''),hasCode=/^[01]\d\d[01]$/.test(sit);
    const empty=hasCode&&sit[side?0:3]==='0';
    const goalie=d.goalieInNetId;
    if(empty&&goalie==null){save=transition=turnover=null;continue}
    if(empty||(target&&!idOK(goalie))||(goalie!=null&&(!idOK(goalie)||goalie===game?.starters?.[attack]?.id)))
      return {reason:'ambiguous goalie'};
    const sign=side?1:-1;
    if(!knownDir&&Number.isFinite(d.xCoord)&&Math.abs(d.xCoord)>25)
      votes+=sign*Math.sign(d.xCoord)*(d.zoneCode==='D'?-1:1);
    const {feet,angle}=geometry(d,sign*(knownDir||Math.sign(votes)));
    const recent=(e,s)=>Number(!!e&&e.attack===side&&t>=e.t&&t-e.t<=s);
    const rebound=recent(save,3),rush=recent(transition,5),offTurnover=recent(turnover,5);
    const arc=rebound&&angle!=null&&save.angle!=null?Math.abs(angle-save.angle):0;
    const type=typeof d.shotType==='string'&&d.shotType.trim()?d.shotType.trim().toLowerCase():'unknown';
    const advantage=hasCode?Number(sit[side?2:1])-Number(sit[side?1:2]):0;
    row.shots.push([side,goalie??0,feet,angle==null?-1:round(Math.abs(angle)),type,advantage,
      rebound,rush,offTurnover,round(Math.min(arc,360-arc)),target,goal]);
    save=kind==='shot-on-goal'?{attack:side,t,angle}:null;
    transition=turnover=null;

  }
  if(game&&(game.hp1!==row.hp1||game.ap1!==row.ap1))return {reason:'first-period score conflict'};
  const byPeriod=feed.summary?.shotsByPeriod??feed.shotsByPeriod;
  const first=Array.isArray(byPeriod)?byPeriod.find(p=>period(p)===1):null;
  for(const s of ['home','away']){
    if(first&&first[s]!==sog[s])return {reason:'first-period shot conflict'};
    const x=game?.goalieShots?.[s];
    if(!x)continue;
    const faced=row.shots.filter(a=>a[0]===Number(s==='away')&&a[1]===x.id&&a[10]);
    if(!idOK(x.id)||(game.starters?.[s]&&game.starters[s].id!==x.id)||
       faced.length!==x.sa||faced.reduce((v,a)=>v+a[11],0)!==x.ga)
      return {reason:'starter shots conflict'};
  }
  return {row};
}
