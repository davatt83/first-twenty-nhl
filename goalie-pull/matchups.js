/* Daily fixtures shared with First Twenty. No live score assumptions. */
(async function(){
'use strict';
const el=id=>document.getElementById(id);
const data=JSON.parse(el('model-data').textContent);

const modelStatus=document.createElement('section');
modelStatus.id='modelDataStatus';
modelStatus.setAttribute('aria-label','Model data freshness');
modelStatus.style.cssText='display:flex;flex-wrap:wrap;gap:10px 28px;align-items:center;padding:14px 18px;margin-bottom:18px;background:#fff;border:1px solid #dbe5e4;border-radius:12px;color:#183b36;font-size:12px;line-height:1.6';
function formatModelDate(value){
 if(!value)return 'Not recorded';
 if(/^\d{4}-\d{2}-\d{2}$/.test(value)){
  const dt=new Date(value+'T12:00:00Z');
  return Number.isNaN(dt.getTime())?'Not recorded':new Intl.DateTimeFormat('en-CA',{timeZone:'UTC',month:'short',day:'numeric',year:'numeric'}).format(dt);
 }
 const dt=new Date(value);
 return Number.isNaN(dt.getTime())?'Not recorded':new Intl.DateTimeFormat('en-CA',{timeZone:'America/Toronto',month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short'}).format(dt);
}
for(const [label,value] of [['Games included through',data.dataThrough],['Model last updated',data.updatedAt||data.asOf]]){
 const item=document.createElement('div'),caption=document.createElement('span'),valueEl=document.createElement('strong');
 caption.textContent=label+' ';caption.style.color='#60747c';
 valueEl.textContent=formatModelDate(value);
 if(label==='Games included through'&&data.refresh?.completedGamesThisSeason){
  valueEl.textContent+=' · '+data.refresh.completedGamesThisSeason+' games this season';
 }item.append(caption,valueEl);modelStatus.append(item);
}
if(!(data.updatedAt)&&/^\d{4}-\d{2}-\d{2}$/.test(data.asOf||'')){
 const note=document.createElement('span');note.textContent='Update time not recorded';note.style.cssText='font-size:10px;color:#728078';modelStatus.append(note);
}
document.querySelector('main').prepend(modelStatus);

const refreshButton=document.createElement('button');
refreshButton.type='button';refreshButton.id='refreshPublishedStats';refreshButton.className='secondary';refreshButton.textContent='Update stats';
refreshButton.title='Load the latest published model, rankings and schedule. This does not run a new NHL data rebuild.';
const refreshStatus=document.createElement('span');refreshStatus.id='refreshStatsStatus';refreshStatus.setAttribute('role','status');refreshStatus.setAttribute('aria-live','polite');refreshStatus.style.flexBasis='100%';
refreshStatus.textContent='Reloads published stats and matchups. Model updates are scheduled Tuesdays at 4 a.m. Montreal time. Matchups refresh daily.';
modelStatus.append(refreshButton,refreshStatus);
const refreshKey='nhl-published-refresh-v1';
const liveIds=['awayTeam','homeTeam','awayScore','homeScore','clock','season','situation'];
refreshButton.addEventListener('click',async()=>{
 refreshButton.disabled=true;refreshButton.textContent='Checking…';
 refreshStatus.textContent='Checking the published model and both ranking datasets…';
 try{
  const page=new URL(location.href);page.hash='';page.searchParams.set('_refresh',Date.now().toString());
  const urls=[page.href,new URL('empty-net-rankings.json',location.href).href,new URL('own-net-rankings.json',location.href).href];
  const responses=await Promise.all(urls.map(url=>fetch(url,{cache:'no-store',signal:AbortSignal.timeout(20000)})));
  if(responses.some(r=>!r.ok))throw Error('One or more published files could not be fetched.');
  const html=await responses[0].text(),doc=new DOMParser().parseFromString(html,'text/html');
  const next=JSON.parse(doc.getElementById('model-data')?.textContent||'null');
  if(!next||!Array.isArray(next.teams)||!next.dataThrough)throw Error('The published model did not pass validation.');
  for(const response of responses.slice(1)){const j=await response.json();const view=j.views?.[next.latestSeason],rows=view?.teams||view;if(!j.dataThrough||j.dataThrough!==next.dataThrough||!Array.isArray(rows)||new Set(rows.map(r=>r.team)).size!==32||rows.length!==32)throw Error('A published ranking dataset did not pass validation.');}
  const state={token:page.searchParams.get('_refresh'),previousThrough:data.dataThrough,date:el('fixtureDate').value,game:el('fixtureGame').value,values:Object.fromEntries(liveIds.map(id=>[id,el(id)?.value]))};
  sessionStorage.setItem(refreshKey,JSON.stringify(state));
  refreshStatus.textContent='Published files validated. Loading them now…';
  location.replace(page.href);
 }catch(error){
  refreshStatus.textContent='Update failed: '+error.message+' Your current model and inputs are still available. Try again.';
  refreshButton.disabled=false;refreshButton.textContent='Update stats';
 }
});
function restoreAfterRefresh(){
 try{
  const saved=JSON.parse(sessionStorage.getItem(refreshKey)||'null');
  if(!saved||saved.token!==new URL(location.href).searchParams.get('_refresh'))return;
  sessionStorage.removeItem(refreshKey);
  el('fixtureDate').value=saved.date;draw();
  const values=saved.values||{};
  const day=schedule?.days.find(d=>d.date===saved.date);
  const match=day?.games.find(g=>String(g.id)===saved.game);
  const same=match&&data.teams[+values.awayTeam]===match.away&&data.teams[+values.homeTeam]===match.home;
  if(same&&Array.from(el('fixtureGame').options).some(o=>o.value===saved.game))el('fixtureGame').value=saved.game;
  for(const id of ['clock','season','situation']){
   const field=el(id);
   if(Array.from(field.options).some(o=>o.value===values[id]))field.value=values[id];
  }
  el('season').dispatchEvent(new Event('change'));
  const complete=['awayTeam','homeTeam','awayScore','homeScore'].every(id=>typeof values[id]==='string');
  selectGame(complete?values:null);
  const checked=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Toronto',hour:'numeric',minute:'2-digit'}).format(new Date());
  refreshStatus.textContent='Published files reloaded at '+checked+' ET. '+(saved.previousThrough===data.dataThrough?'Model coverage is unchanged: games through ':'Model now includes games through ')+formatModelDate(data.dataThrough)+'. Each ranking shows its own coverage date. Schedule status appears below. This does not trigger a new data rebuild.';
  const clean=new URL(location.href);clean.searchParams.delete('_refresh');history.replaceState(null,'',clean.href);
 }catch(error){refreshStatus.textContent='Latest page loaded. Re-select your live game inputs if needed.';}
}


const dateNow=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Toronto',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const panel=document.createElement('section');
panel.className='panel';panel.id='dailyMatchups';
panel.innerHTML='<h2>Choose a game</h2><label class="compact-label">Game day<input id="fixtureDate" type="date"></label><label class="compact-label" style="margin-top:8px">Matchup · away @ home<select id="fixtureGame"><option value="">Manual team selection</option></select></label><p id="fixtureStatus" class="small" role="status">Loading the NHL schedule…</p>';
document.querySelector('.inputs').before(panel);
el('fixtureDate').value=dateNow();
let schedule=null;
function selectGame(restored=null){
 const day=schedule?.days.find(d=>d.date===el('fixtureDate').value);
 const game=day?.games.find(g=>String(g.id)===el('fixtureGame').value);
 el('teamPicker').hidden=!!game;
 if(!game&&restored){
  for(const id of ['awayTeam','homeTeam']){
   const select=el(id);
   if(Array.from(select.options).some(o=>o.value===restored[id]))select.value=restored[id];
  }
 }
 window.setScoreMatchup(game?.away,game?.home,restored);
}
function draw(){
 const date=el('fixtureDate').value,day=schedule?.days.find(d=>d.date===date);
 el('fixtureGame').replaceChildren(new Option('Manual team selection',''));
 if(!day){el('fixtureStatus').textContent='Schedule unavailable for this date. Use manual team selection.';return;}
 for(const g of day.games){
  if(!data.teams.includes(g.away)||!data.teams.includes(g.home)||['POST','CNCL'].includes(g.scheduleState))continue;
  const time=g.startUTC?new Intl.DateTimeFormat('en-CA',{timeZone:'America/Toronto',hour:'numeric',minute:'2-digit'}).format(new Date(g.startUTC))+' ET':'Time TBD';
  el('fixtureGame').add(new Option(g.away+' @ '+g.home+' · '+time,g.id));
 }
 const count=el('fixtureGame').options.length-1;
 const checked=new Date(schedule.fetchedAt);
 const stale=Date.now()-checked.getTime()>36*3600000;
 el('fixtureStatus').textContent=(count?count+' games':'No scheduled regular-season games')+' · times in Montreal. Schedule checked '+checked.toLocaleString('en-CA',{timeZone:'America/Toronto',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})+' ET.'+(stale?' Older schedule — confirm any changes.':'')+' Enter the score and time left below.';
}
el('fixtureDate').addEventListener('change',()=>{draw();selectGame();});
el('fixtureGame').addEventListener('change',()=>selectGame());
for(const url of ['https://raw.githubusercontent.com/davatt83/first-twenty-nhl/main/data/upcoming.json','./upcoming.json']){
 try{
 const r=await fetch(url+'?t='+Date.now(),{cache:'no-store',signal:AbortSignal.timeout(12000)});
 if(!r.ok)throw Error('Schedule unavailable');
 const j=await r.json();
 if(!Array.isArray(j.days)||!Number.isFinite(Date.parse(j.fetchedAt))||j.days.some(d=>!Array.isArray(d.games)))throw Error('Invalid schedule');
 schedule=j;break;
 }catch(e){}
}
draw();
restoreAfterRefresh();
const openedDate=dateNow();
setInterval(()=>{if(dateNow()!==openedDate)el('fixtureStatus').textContent='A new Montreal game day has begun. Reload to load today’s matchups.';},60000);
})();
// Load the independent descriptive ranking panel.
{const rankingScript=document.createElement('script');rankingScript.src='rankings.js?v=3';document.body.append(rankingScript);}

// Live evidence, clock scenarios and experimental opponent adjustment.
if(!document.getElementById('liveEvidence')) {const s=document.createElement('script');s.src='refinements.js?v=7';document.body.append(s);}
