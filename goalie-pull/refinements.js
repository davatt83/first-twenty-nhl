/* Live evidence, fixed-state clock comparison and descriptive team decomposition. */
(()=>{
'use strict';
if(document.getElementById('liveEvidence')||!window.__model)return;
const $=id=>document.getElementById(id),data=window.__model.data,model=window.__model;
const pct=x=>x==null?'—':(100*x).toFixed(1)+'%',fmt=(x,n=1)=>x==null?'—':Number(x).toFixed(n),clock=x=>x==null?'—':Math.floor(Math.round(x)/60)+':'+String(Math.round(x)%60).padStart(2,'0');
const section=(id,title)=>{const s=document.createElement('section');s.id=id;s.className='support';s.style.cssText='margin:16px 0;padding:16px;border:1px solid #d4e3df;border-radius:12px;background:#f6faf8;color:#173c36';s.innerHTML='<h3>'+title+'</h3>';return s;};
const evidence=section('liveEvidence','Evidence behind this estimate'),future=section('clockComparison','If the score stays the same'),profile=section('teamExecution','Pull timing, scoring and conceding');
const intent=section('trailingDecision','What will the trailing team do?'),attack=section('leadingAttack','How well does the leader attack an empty net?');
$('teamDetails').append(intent,attack,profile);
$('research').append(evidence,future);
let own=null,adjusted=null,attackData=null,attackError=false;
const divisions=window.divisions;
function evidenceHTML(r){
 const q=r.query,[a,b,c,e,decay]=data.parameters,qc=q.coach??-1,cm=data.coachParameters?.market||0;
 const rows=(model.cells.get([q.remaining,q.deficit,q.out].join('/'))||[]).filter(x=>(!q.season||x[0]===q.season)&&(q.trailingGoals===undefined||x[16]===q.trailingGoals));
 let total=0,teamWeight=0,pair=0;
 for(const x of rows){const w=(1+a*(x[5]===q.trailing)+b*(q.leading>=0&&x[6]===q.leading)+c*(x[7]===q.home)+e*(q.leading>=0&&x[8]===+(divisions[data.teams[q.trailing]]===divisions[data.teams[q.leading]]))+cm*(qc>=0&&x[14]===qc))*Math.pow(decay,data.latestSeason-x[0]);total+=w;if(x[5]===q.trailing)teamWeight+=w;if(x[5]===q.trailing&&x[6]===q.leading)pair++;}
 const tr=data.teams[q.trailing],le=data.teams[q.leading]||'selected opponent';
 return `<details><summary>How the price is calculated</summary><strong>${r.provisional?'Provisional · small sample':'Pooled historical estimate'}</strong><p>${r.n} comparable states · effective sample ${fmt(r.neff,0)} after weighting.</p><details><summary>Team contribution and weighting</summary><p class="small">${tr} as trailing team: ${r.ntr} · ${le} as leading team: ${r.nle} · exact pairing: ${pair}. ${pct(total?teamWeight/total:0)} of probability weight comes from ${tr} trailing; the remainder comes from other teams.</p><p class="small">${a===0&&b===0?'Market prices use division context, clock and margin. Team and coach histories inform pull timing.':'Market probabilities combine league history with the retained team adjustments.'} Coach weight in market odds · ${cm}. Pull timing uses separate weights. The league sample recorded ${r.actualPulls} pulls in ${r.knownPulls} resolved games. ${r.n-r.knownPulls} unclear. Effective sample after weighting is ${fmt(r.neffKnown,0)}. Sample size is evidence volume, not a confidence score; displayed probability ranges omit model error.</p></details></details>`;
}
function render(){
 const r=window.__query();if(!r||!r.supported||$('results').hidden){intent.hidden=attack.hidden=evidence.hidden=future.hidden=profile.hidden=true;return;}intent.hidden=attack.hidden=evidence.hidden=future.hidden=profile.hidden=false;
 evidence.innerHTML=evidenceHTML(r);
 const q=r.query;renderIntent(r);renderAttack(q);
 future.innerHTML='<h3>If the score stays the same</h3><p class="small">Each clock assumes 5-on-5 with both goalies in and the same score. The estimates cover the rest of regulation from that point.</p><div class="tablewrap"><table><thead><tr><th>Clock</th><th>Leader next</th><th>Trailing next</th><th>No more goals</th><th>Leader EN goal*</th><th>Evidence</th></tr></thead><tbody>'+[0,30,60].map(offset=>{
 const t=q.remaining-offset;if(t<30)return `<tr><td>+${offset}s</td><td colspan="5">${t<=0?'Regulation ends; no later snapshot.':'Below the model’s 0:30 minimum.'}</td></tr>`;
 const s=model.predict({...q,remaining:t});if(!s.supported)return `<tr><td>${clock(t)}</td><td colspan="5">No comparable evidence.</td></tr>`;
 return `<tr><td>${clock(t)}${offset?' (+'+offset+'s)':' · now'}</td><td>${pct(s.next[0])}</td><td>${pct(s.next[1])}</td><td>${pct(s.next[2])}</td><td>${pct(s.en)}</td><td>${s.n} states · effective ${fmt(s.neff,0)}${s.provisional?' · provisional':''}</td></tr>`;
 }).join('')+'</tbody></table></div><p class="small">*At least one leading-team empty-net goal before regulation ends; it need not be the next goal. Future snapshots can move unevenly because they use different historical samples.</p>';
 renderProfile(q);
}
function renderProfile(q){
 if(!own){profile.innerHTML='<h3>Pull timing, scoring and conceding</h3><p class="small">Loading team evidence…</p>';return;}
 const key=q.season?String(q.season):'combined',tr=data.teams[q.trailing],a=own.views[key]?.teams.find(x=>x.team===tr),timing=a?.timing.find(x=>x.deficit===q.deficit);
 if(!a)return;
 profile.innerHTML=`<h3>${tr} · strategy and execution</h3><p class="small">Descriptive own-net history · through ${own.dataThrough} · ${q.season?q.season+'–'+String(q.season+1).slice(-2):'both seasons'}. Rankings are descriptive and do not change the live prices.</p><div class="stats"><div class="stat"><span>When they pull · down ${q.deficit}</span><strong>${clock(timing?.medianPullSeconds)}</strong><small>${timing?.games||0} first screened pulls for timing</small></div><div class="stat"><span>Scoring with own net empty</span><strong>${fmt(a.gfPer2,2)} / 2 min</strong><small>${a.gf} goals in ${a.episodes} episodes</small></div><div class="stat"><span>Conceding with own net empty</span><strong>${fmt(a.gaPer2,2)} / 2 min</strong><small>${a.ga} goals in ${fmt(a.seconds/60)} eligible minutes</small></div></div><p id="strategyRecord">${tr}’s next pull was down ${q.deficit} in <b>${historyText(window.__query().atDeficit,'same')}</b> across the final ten minutes. ${window.__query().atDeficit.unclear} unclear. See matching games under the pull records.</p><p class="small">${a.ga?fmt(a.secondsPerGA,0)+' eligible seconds per conceded goal.':'No conceded goals in this sample; this does not imply zero risk.'} Exposure ÷ goals is not an expected waiting time. Execution rates cover all eligible 1–4-goal deficits; timing matches the selected deficit and only games with a screened pull. ${a.provisional?'Small execution sample. ':''}${timing?.games<20?'Small timing sample. ':''}Earlier pulling alone does not establish a better strategy.</p>`;
}

function historyText(x,key){
 return x.known?x[key]+' of '+x.known+' ('+pct(x[key]/x.known)+')':x.eligible?'No resolved games':'No matching games';
}
function renderIntent(r){
 const q=r.query,tr=data.teams[q.trailing],small=r.neffKnown<data.minEffectiveN||r.actualPulls<20;
 const horizon=Math.min(60,q.remaining),soon=horizon===30?r.pull30:r.pull60;
 const range=r.actualPulls?clock(r.pullClock[2])+'–'+clock(r.pullClock[0]):'—';
 intent.innerHTML=`<span class="tag">1 · TRAILING TEAM</span><h2>What is ${tr} likely to do?</h2><div class="stats"><div class="stat"><span>${horizon<60?'Pull before regulation ends':'Pull within the next 60 seconds'}</span><strong>${pct(soon)}</strong><small>${tr} history · ${historyText(r.atClock,"soon")}</small></div><div class="stat"><span>Pull by regulation end</span><strong>${pct(r.pull)}</strong><small>${tr} history · ${historyText(r.atClock,"pulled")}</small></div><div class="stat"><span>Typical pull window · clock left</span><strong>${range}</strong><small>Median ${clock(r.pullClock[1])} · conditional on a future pull</small></div></div><p><strong>${small?'Limited timing evidence':'Timing sample available'}</strong> · League history at ${clock(q.remaining)} down ${q.deficit} · ${r.actualPulls} pulls in ${r.knownPulls} known games · ${r.n-r.knownPulls} unclear.</p><p class="small">Model estimates use weighted league data. The team records show raw results. ${r.atClock.unclear} ${tr} outcomes excluded as unclear.</p><details><summary>How much should I trust this timing?</summary><p class="small">The effective sample for known outcomes is ${fmt(r.neffKnown,0)}. The window contains the middle 50% of weighted observed future pull clocks. It is not a confidence interval, a countdown or a promise that this team will pull. ${pct(r.unknown)} of weighted pull labels are uncertain and excluded from the pull percentages. ${r.ntr} comparable states involve ${tr}; ${r.ncoach} match the selected coach (${r.ncoachTeam} with ${tr}). These counts overlap and are not independent evidence.</p><p class="small">Team, opponent and coach history influence pulling estimates. Possession, stoppages, lineups and timeouts are not observed. Earlier tests used a different sample. They do not establish accuracy at this live clock. ${small?'Fewer than 20 observed pulls or an effective sample below 40 triggers this limited-evidence label.':'A larger sample does not eliminate model error.'}</p></details>`;
}
function summarizeAttack(rows,teams){
 return teams.map(team=>{
  const a=rows.filter(x=>x.team===team),episodes=new Map();let seconds=0,gf=0,ga=0;
  for(const x of a){seconds+=x.seconds;gf+=x.gf;ga+=x.ga;const e=episodes.get(x.episode)||{gf:0,ga:0};e.gf+=x.gf;e.ga+=x.ga;episodes.set(x.episode,e);}
  const n=episodes.size,scored=[...episodes.values()].filter(x=>x.gf>0).length,conceded=[...episodes.values()].filter(x=>x.ga>0).length;
  return {team,episodes:n,seconds,gf,ga,scored,conceded,frequency:n?scored/n:null,concedeFrequency:n?conceded/n:null,gfPer2:seconds?120*gf/seconds:null,gaPer2:seconds?120*ga/seconds:null,provisional:n<20||seconds<600};
 });
}
function renderAttack(q){
 const le=data.teams[q.leading],key=q.season?String(q.season):'combined';
 if(!le){attack.innerHTML='<span class="tag">2 · LEADING TEAM</span><h2>Choose a leading team</h2><p>Select a specific opponent to see its empty-net scoring record. The all-team scoring table remains available below.</p>';return;}
 if(!attackData){attack.innerHTML='<span class="tag">2 · LEADING TEAM</span><h2>'+le+' against an empty net</h2><p>'+(attackError?'Scoring evidence could not load. Reload to retry.':'Loading scoring evidence…')+'</p>';return;}
 const a=attackData.views[key].find(x=>x.team===le);
 attack.innerHTML=`<span class="tag">2 · LEADING TEAM</span><h2>How well does ${le} attack an empty net?</h2><div class="stats"><div class="stat"><span>Episodes with at least one goal scored</span><strong>${pct(a.frequency)}</strong><small>${a.scored} of ${a.episodes} episodes</small></div><div class="stat"><span>Empty-net scoring rate</span><strong>${fmt(a.gfPer2,2)} / 2 min</strong><small>${a.gf} goals in ${fmt(a.seconds/60)} minutes</small></div><div class="stat"><span>Separate: conceded to extra attacker</span><strong>${pct(a.concedeFrequency)}</strong><small>${a.conceded} of ${a.episodes} episodes · ${fmt(a.gaPer2,2)} goals / 2 min</small></div></div><p><strong>${a.provisional?'Small historical sample':'Historical scoring record'}</strong> · ${q.season?q.season+'–'+String(q.season+1).slice(-2):'2025–26 + 2026–27'} · through ${attackData.dataThrough}${attackData.dataThrough!==data.dataThrough?' · older than the live model':''}.</p><p class="small">Screened 5-on-6 episodes, final 10 minutes, leading by 1–4 goals. These raw rates cover different clocks and leads; they are not the probability of scoring in this exact matchup. An episode with two goals counts once in scoring frequency, but twice in scoring rate. Repeated pulls in the same game may be separate episodes.</p><details><summary>Scoring versus closing out the game</summary><p class="small">Scoring and conceding are separate outcomes and can both occur in an episode; these percentages need not sum to 100%. The existing overall index combines scoring with goal prevention. Use the scoring table below for attacking performance. Conceding does not necessarily mean allowing an equalizer or losing the game.</p></details>`;
}
// Export only the deterministic aggregation for regression checks.
window.__nhlSummarizeAttack=summarizeAttack;
const scoringBoard=section('emptyNetScoring','Who scores best against an empty net?');scoringBoard.className='panel';$('rankingContent').append(scoringBoard);$('rankingsPanel').hidden=false;
scoringBoard.innerHTML='<h2>Who scores best against an empty net?</h2><p>Loading scoring records…</p>';
async function loadAttack(){
 try{
  const [response,meta]=await Promise.all([fetch('empty-net-exposures.csv',{cache:'no-store'}),get('empty-net-rankings.json')]);if(!response.ok)throw Error('Exposure file unavailable');
  const lines=(await response.text()).trim().split(/\r?\n/),header=lines.shift().split(',');
  if(header.join(',')!=='season,game,team,opponent,episode,stratum,seconds,gf,ga')throw Error('Unexpected exposure schema');
  const rows=lines.map(line=>{const values=line.split(',');if(values.length!==header.length)throw Error('Invalid exposure row');const x=Object.fromEntries(header.map((k,i)=>[k,values[i]]));for(const k of ['season','seconds','gf','ga'])x[k]=Number(x[k]);if(![2025,2026].includes(x.season)||!Number.isFinite(x.seconds)||x.seconds<=0||![x.gf,x.ga].every(n=>Number.isInteger(n)&&n>=0))throw Error('Invalid exposure values');return x;});
  const teams=meta.views.combined.map(x=>x.team);if(teams.length!==32)throw Error('Invalid team list');
  attackData={dataThrough:meta.dataThrough,views:{}};
  for(const key of ['combined','2025','2026']){
   const view=summarizeAttack(key==='combined'?rows:rows.filter(x=>x.season===+key),teams);attackData.views[key]=view;
   for(const a of view){const b=meta.views[key].find(x=>x.team===a.team);if(!b||a.gf!==b.gf||a.ga!==b.ga||a.seconds!==b.seconds||a.episodes!==b.episodes)throw Error('Exposure and published rankings do not match');}
  }
  scoringBoard.innerHTML='<span class="tag">SCORING ONLY · HISTORICAL</span><h2>Who scores best against an empty net?</h2><p class="small">Scoring frequency and scoring rate are separate from preventing a reply. Raw rankings do not adjust for different opponents, leads or exposure lengths.</p><div class="two"><label>Stats season · all panels<select id="scoringSeason"><option value="2026">2026–27 only</option></select></label><label>Rank by<select id="scoringSort"><option value="gfPer2">Goals scored per 2 minutes</option><option value="frequency">Episodes with a goal scored</option><option value="episodes">Number of episodes</option></select></label></div><p id="scoringMeta" class="small"></p><div class="tablewrap" style="max-height:430px;overflow:auto"><table><thead><tr><th>Rank</th><th>Team</th><th>Scored in episodes</th><th>Scoring frequency</th><th>Goals / 2 min</th><th>Goals</th><th>Minutes</th></tr></thead><tbody id="scoringRows"></tbody></table></div><p class="small">† Fewer than 20 episodes or 10 minutes. No-exposure teams are unranked. Episode frequency is not a per-game probability or a live forecast. Use the overall performance index separately for scoring plus goal prevention.</p>';
  function drawScoring(){const key=$('scoringSort').value,rows=attackData.views[$('scoringSeason').value].slice().sort((a,b)=>a[key]==null?(b[key]==null?a.team.localeCompare(b.team):1):b[key]==null?-1:b[key]-a[key]||a.team.localeCompare(b.team));$('scoringRows').innerHTML=rows.map((a,i)=>`<tr><td>${a.seconds?i+1:'—'}</td><td>${a.team}${a.provisional?' †':''}</td><td>${a.scored} / ${a.episodes}</td><td>${pct(a.frequency)}</td><td>${fmt(a.gfPer2,2)}</td><td>${a.gf}</td><td>${fmt(a.seconds/60)}</td></tr>`).join('');$('scoringMeta').textContent='Data through '+attackData.dataThrough+' · rank follows the selected measure.';}
  window.bindStatsSeason('scoringSeason',drawScoring);['scoringSeason','scoringSort'].forEach(id=>$(id).addEventListener('change',drawScoring));drawScoring();render();
 }catch(error){attackData=null;attackError=true;scoringBoard.innerHTML='<h2>Empty-net scoring records unavailable</h2><p>Published exposure and ranking files could not be loaded or reconciled. Reload to retry. Live predictions remain available.</p>';const r=window.__query();if(r)renderAttack(r.query);}
}
loadAttack();

// Update all panels on typed scores, including lead changes and cleared scores.
document.addEventListener('nhl:estimate',render);render();
async function get(name){const r=await fetch(name,{cache:'no-store'});if(!r.ok)throw Error(name);return r.json();}
get('own-net-rankings.json').then(x=>{own=x;render();}).catch(()=>{profile.innerHTML='<h3>Team evidence unavailable</h3><p>Reload to retry. Live predictions remain available.</p>';});
const research=section('opponentAdjusted','Opponent-adjusted performance · experimental');research.className='panel';scoringBoard.after(research);
research.innerHTML='<h2>Opponent-adjusted performance</h2><p class="small">Loading adjusted rankings…</p>';
get('opponent-adjusted.json').then(x=>{
 adjusted=x;
 research.innerHTML=`<span class="tag">EXPERIMENTAL · DESCRIPTIVE</span><h2>Does opponent strength change the picture?</h2><p class="small">Compare the existing situation-adjusted index with an opponent-adjusted index. Above 100 is better than its benchmark. Live predictions are unchanged.</p><div class="two"><label>Team’s situation<select id="adjustedRole"><option value="defending">Facing an empty net</option><option value="own">Own net empty</option></select></label><label>Stats season · all panels<select id="adjustedSeason"><option value="2026">2026–27 only</option></select></label></div><label>Sort by<select id="adjustedSort"><option value="index">Opponent-adjusted index</option><option value="baseline">Existing index</option><option value="delta">Largest upward change</option></select></label><p id="adjustedStatus" class="small"></p><div class="tablewrap" style="max-height:430px;overflow:auto"><table><thead><tr><th>Rank*</th><th>Team</th><th>Existing</th><th>Opponent-adjusted</th><th>Change</th><th>Episodes</th></tr></thead><tbody id="adjustedRows"></tbody></table></div><p class="small">*Rank follows the selected sort. † Fewer than 20 episodes or 10 eligible minutes.</p><details><summary>Does it predict later performance?</summary><div id="adjustedValidation"></div></details><details><summary>How the adjustment works</summary><p class="small">We estimate each opponent’s scoring and conceding tendency relative to its season, score and clock mix, excluding rows where the team being rated played the same role. A fixed 20-minute league prior reduces sparse-opponent extremes. We multiply situation-matched expected goals by these opponent factors, then retain the existing 20-minute shrinkage for the final index. This is a single-pass descriptive adjustment, not a causal team-strength model. It does not adjust for lineups or individual players. The combined view uses opponent factors separately within each season.</p></details>`;
 function draw(){const role=adjusted.roles[$('adjustedRole').value],key=$('adjustedSort').value,rows=role.views[$('adjustedSeason').value].slice().sort((a,b)=>a[key]==null?1:b[key]==null?-1:b[key]-a[key]||a.team.localeCompare(b.team));
 $('adjustedRows').innerHTML=rows.map((r,i)=>`<tr><td>${r.index==null?'—':i+1}</td><td>${r.team}${r.provisional?' †':''}</td><td>${fmt(r.baseline)}</td><td>${fmt(r.index)}</td><td>${r.delta>0?'+':''}${fmt(r.delta)}</td><td>${r.episodes}</td></tr>`).join('');
 $('adjustedStatus').textContent='Data through '+adjusted.dataThrough+(adjusted.dataThrough!==data.dataThrough?' · Older than the live model; adjustment awaits a rebuild.':'');
 const v=role.validation;$('adjustedValidation').innerHTML=`<p><strong>${v.status}</strong></p><p class="small">Train on ${v.training}; test on ${v.testing}: ${v.teams} teams with at least 5 eligible minutes in both samples. Exposure-weighted mean squared error: existing ${fmt(v.baselineWeightedMSE,4)}; opponent-adjusted ${fmt(v.adjustedWeightedMSE,4)} (lower is better). Rank correlation: existing ${fmt(v.baselineSpearman,2)}; adjusted ${fmt(v.adjustedSpearman,2)}.</p><p class="small">${v.note||'Insufficient evidence.'}</p>`;
 }
 window.bindStatsSeason('adjustedSeason',draw);['adjustedRole','adjustedSeason','adjustedSort'].forEach(id=>$(id).addEventListener('change',draw));draw();
}).catch(()=>{research.innerHTML='<h2>Opponent-adjusted performance</h2><p>Adjusted rankings could not load. Reload to retry; original rankings remain available.</p>';});
})();
