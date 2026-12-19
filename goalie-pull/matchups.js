/* Daily fixtures shared with First Twenty. No live score assumptions. */
(async function(){
'use strict';
const el=id=>document.getElementById(id);
const data=JSON.parse(el('model-data').textContent);

const modelStatus=document.createElement('section');
modelStatus.id='modelDataStatus';
modelStatus.setAttribute('aria-label','Model data freshness');
const statusDetails=document.createElement('details'),caption=document.createElement('summary');
statusDetails.append(caption);
modelStatus.append(statusDetails);
function formatModelDate(value){
 if(!value)return 'Not recorded';
 if(/^\d{4}-\d{2}-\d{2}$/.test(value)){
  const dt=new Date(value+'T12:00:00Z');
  return Number.isNaN(dt.getTime())?'Not recorded':new Intl.DateTimeFormat('en-CA',{timeZone:'UTC',month:'short',day:'numeric',year:'numeric'}).format(dt);
 }
 const dt=new Date(value);
 return Number.isNaN(dt.getTime())?'Not recorded':new Intl.DateTimeFormat('en-CA',{timeZone:'America/Toronto',month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short'}).format(dt);
}
caption.textContent='Stats through '+formatModelDate(data.dataThrough);
const statusText=document.createElement('div');
statusText.textContent=(data.refresh?.completedGamesThisSeason?data.refresh.completedGamesThisSeason+' games this season. ':'')+'Model updated '+formatModelDate(data.updatedAt||data.asOf)+(!data.updatedAt&&/^\d{4}-\d{2}-\d{2}$/.test(data.asOf||'')?' (time not recorded)':'')+'. Updates are scheduled Tuesdays at 4 a.m. Montreal time. Update stats reloads the latest published files. Matchups refresh daily.';
statusDetails.append(statusText);
document.querySelector('main').prepend(modelStatus);

const refreshButton=document.createElement('button');
refreshButton.type='button';refreshButton.id='refreshPublishedStats';refreshButton.className='secondary';refreshButton.textContent='Update stats';
refreshButton.title='Load the latest published model, rankings and schedule. This does not run a new NHL data rebuild.';
const refreshStatus=document.createElement('span');refreshStatus.id='refreshStatsStatus';refreshStatus.setAttribute('role','status');refreshStatus.setAttribute('aria-live','polite');refreshStatus.style.flexBasis='100%';
modelStatus.append(refreshButton,refreshStatus);
const refreshKey='nhl-published-refresh-v1';
const liveIds=['awayTeam','homeTeam','awayScore','homeScore','clock','season','situation','timingRecency','oddsFormat','coach'];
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
  if(!next||!Array.isArray(next.teams)||!next.dataThrough||!next.pricingVersion||!next.pullSpans||!next.matchPaths)throw Error('The published model did not pass validation.');
  for(const response of responses.slice(1)){const j=await response.json();const view=j.views?.[next.latestSeason],rows=view?.teams||view;if(!j.dataThrough||j.dataThrough!==next.dataThrough||!Array.isArray(rows)||new Set(rows.map(r=>r.team)).size!==32||rows.length!==32)throw Error('A published ranking dataset did not pass validation.');}
  const state={token:page.searchParams.get('_refresh'),previousThrough:data.dataThrough,date:el('fixtureDate').value,game:el('fixtureGame').value,values:Object.fromEntries(liveIds.map(id=>[id,el(id)?.value]))};
  sessionStorage.setItem(refreshKey,JSON.stringify(state));
  refreshStatus.textContent='Loading verified files…';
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
  const same=match&&data.teams[+values.awayTeam]===match.away&&data.teams[+values.homeTeam]===match.home&&Array.from(el('fixtureGame').options).some(o=>o.value===saved.game);
  if(same)el('fixtureGame').value=saved.game;
  for(const id of ['clock','season','situation','timingRecency','oddsFormat']){
   const field=el(id);
   if(Array.from(field.options).some(o=>o.value===values[id]))field.value=values[id];
  }
  el('season').dispatchEvent(new Event('change'));
  const complete=['awayTeam','homeTeam','awayScore','homeScore'].every(id=>typeof values[id]==='string');
  if(!same&&saved.game!=='choose')el('fixtureGame').value='';
  selectGame(complete?values:null);
  if(complete&&Array.from(el('coach').options).some(o=>o.value===values.coach)){
   el('coach').value=values.coach;el('coach').dispatchEvent(new Event('change'));
  }
  const checked=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Toronto',hour:'numeric',minute:'2-digit'}).format(new Date());
  refreshStatus.textContent='Stats reloaded at '+checked+' ET. '+(saved.previousThrough===data.dataThrough?'Coverage unchanged.':'Games through '+formatModelDate(data.dataThrough)+'.');
  const clean=new URL(location.href);clean.searchParams.delete('_refresh');history.replaceState(null,'',clean.href);
 }catch(error){refreshStatus.textContent='Latest page loaded. Re-select your live game inputs if needed.';}
}


const dateNow=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Toronto',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const panel=document.createElement('section');
panel.id='dailyMatchups';
panel.innerHTML=`<div class="fixture-header"><label for="fixtureGame">Choose a game</label><label id="dayChoice"><span id="dayText">Today</span><svg width="15" height="15" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" fill="none" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v5M17 3v5M3 11h18"/></svg><input id="fixtureDate" type="date" aria-label="Game day"></label></div>
<select id="fixtureGame" autocomplete="off"><option value="choose" disabled selected>Loading games…</option><option value="">Pick teams manually</option></select><p id="fixtureStatus" role="status"></p>`;
el('pickerSlot').append(panel);
statusDetails.append(el('fixtureStatus'));
el('fixtureDate').value=dateNow();
el('fixtureDate').addEventListener('click',e=>{
 if(typeof e.target.showPicker==='function')try{e.target.showPicker();e.preventDefault();}catch{}
});
let schedule=null,loading=true,manualWhileLoading=false;
el('teamPicker').hidden=true;
window.setScoreMatchup();
function showDate(){
 const value=el('fixtureDate').value;
 el('dayText').textContent=value===dateNow()?'Today':value?new Intl.DateTimeFormat('en-CA',{month:'short',day:'numeric',timeZone:'UTC'}).format(new Date(value+'T12:00:00Z')):'Choose day';
}
function selectGame(restored=null){
 const day=schedule?.days.find(d=>d.date===el('fixtureDate').value);
 const game=day?.games.find(g=>String(g.id)===el('fixtureGame').value);
 const waiting=el('fixtureGame').value==='choose';
 el('teamPicker').hidden=!!game||waiting;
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
 showDate();
 const menu=el('fixtureGame'),status=el('fixtureStatus');
 menu.replaceChildren();
 const games=(day?.games||[]).filter(g=>data.teams.includes(g.away)&&data.teams.includes(g.home)&&g.away!==g.home&&!['POST','CNCL'].includes(g.scheduleState));
 if(games.length||loading){
  const choice=new Option(loading?'Loading games…':games.length+(games.length===1?' game':' games')+' · Away @ Home','choose',true,true);
  choice.disabled=true;menu.add(choice);
 }
 for(const g of games){
  const time=g.startUTC&&Number.isFinite(Date.parse(g.startUTC))?new Intl.DateTimeFormat('en-CA',{timeZone:'America/Toronto',hour:'numeric',minute:'2-digit'}).format(new Date(g.startUTC))+' ET':'Time TBD';
  el('fixtureGame').add(new Option(g.away+' @ '+g.home+' · '+time,g.id));
 }
 menu.add(new Option('Pick teams manually',''));
 menu.value=manualWhileLoading||(!loading&&!games.length)?'':'choose';
 const warning=!loading&&(!day?'Schedule unavailable. Pick teams manually.':!games.length?'No scheduled games. Pick teams manually.':Date.now()-Date.parse(schedule.fetchedAt)>36*3600000?'Older schedule. Check for changes.':'');
 status.textContent=warning;
 if(warning)panel.append(status);
 else{
  statusDetails.append(status);
  status.textContent=loading?'Loading schedule…':'Schedule checked '+formatModelDate(schedule.fetchedAt)+'. Game times are Eastern.';
 }
}
showDate();
el('fixtureDate').addEventListener('change',()=>{manualWhileLoading=false;draw();selectGame();});
el('fixtureGame').addEventListener('change',()=>{
 manualWhileLoading=loading&&el('fixtureGame').value==='';
 selectGame();
 if(el('fixtureGame').value&&el('fixtureGame').value!=='choose'){
  el('awayScore').focus({preventScroll:true});
 }
});
// Prefer a recent schedule that covers today. Query the other source if needed.
const dayAtStart=dateNow();
const feeds=['./upcoming.json','https://raw.githubusercontent.com/davatt83/first-twenty-nhl/main/data/upcoming.json'];
async function getSchedule(url){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),6500);
 try{
  const r=await fetch(url+'?t='+Date.now(),{cache:'no-store',signal:controller.signal});
  if(!r.ok)throw Error('Schedule unavailable');
  const j=await r.json();
  if(!Array.isArray(j.days)||!Number.isFinite(Date.parse(j.fetchedAt))||j.days.some(d=>!d||typeof d.date!=='string'||!Array.isArray(d.games)||d.games.some(g=>!g||!g.id||!g.away||!g.home)))throw Error('Invalid schedule');
  return j;
 }finally{clearTimeout(timer);}
}
const currentDay=j=>j.days.some(d=>d.date===dayAtStart);
const jobs=feeds.map(getSchedule);
try{
 schedule=await Promise.any(jobs.map(async job=>{
  const j=await job;
  if(!currentDay(j)||Date.now()-Date.parse(j.fetchedAt)>36*3600000)throw Error('Check alternate schedule');
  return j;
 }));
}catch{
 const valid=(await Promise.allSettled(jobs)).filter(x=>x.status==='fulfilled').map(x=>x.value);
 schedule=valid.sort((a,b)=>Number(currentDay(b))-Number(currentDay(a))||Date.parse(b.fetchedAt)-Date.parse(a.fetchedAt))[0]||null;
}
loading=false;
draw();
if(!manualWhileLoading){
 selectGame();
 restoreAfterRefresh();
}
const openedDate=dayAtStart;
const midnightTimer=setInterval(()=>{if(dateNow()!==openedDate){clearInterval(midnightTimer);showDate();panel.append(el('fixtureStatus'));el('fixtureStatus').textContent='New game day. Reload for today’s schedule.';}},60000);
})();
// Load the independent descriptive ranking panel.
{const rankingScript=document.createElement('script');rankingScript.src='rankings.js?v=4';document.body.append(rankingScript);}

// Live evidence, clock scenarios and experimental opponent adjustment.
if(!document.getElementById('liveEvidence')) {const s=document.createElement('script');s.src='refinements.js?v=9';document.body.append(s);}
