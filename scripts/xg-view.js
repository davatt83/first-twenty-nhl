// First Twenty · shot quality comparison, kept distinct from the pricing reference.
const XGView=(()=>{
 const at=id=>document.getElementById(id);
 const esc=v=>String(v).replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
 const fmt=(x,d=2)=>Number.isFinite(x)?x.toFixed(d):'—';
 const pct=x=>Number.isFinite(x)?fmt(x*100,1)+'%':'—';
 const diff=(v,d=2)=>!Number.isFinite(v)?'—':(Math.abs(v)<.5*10**-d?'':v>0?'+':'−')+fmt(Math.abs(v),d);
 const letter=l=>'<span class="qx-letter qx-'+(l||'na')+'">'+(l||'—')+'</span>';
 const seq=[['base','Team reference'],['starter','Save % model'],['quality','Goals + shot quality'],['recent','With recent form'],['full','With chosen goalies']];
 const mean=(s,k)=>s?.covered?fmt(s[k]/s.covered):'—';
 const sideNames=['away','home'];
 let view='quality';
 const rateRow=(name,value)=>'<div class="qx-stat"><span>'+name+'</span><b>'+value+'</b></div>';
 function card(state,m,clubs,picks,side){
  const opp=side==='home'?'away':'home',code=clubs[side],rival=clubs[opp];
  const a=state.clubs.get(code),d=state.clubs.get(rival),p=state.players.get(picks[opp]);
  const x=m[side],r=x.full,pr=1-Math.exp(-r);
  const vs=p?esc(p.name):'unconfirmed goalie';
  const head='<div class="st-flex"><h4>'+code+' attack vs '+rival+' · '+vs+'</h4>'+letter(x.grades.matchup)+'</div>';
  const status='<div class="st-score"><strong>'+fmt(r)+'</strong> goals <b>'+pct(pr)+' to score</b></div>'+
   '<div class="st-track" aria-hidden="true"><i style="width:'+pct(pr)+'"></i></div>';
  const goalie=p?.sa?
    rateRow('1P saves · actual / expected',pct(p.sv)+' / '+pct(p.expectedSv))+
    rateRow('High-danger saves',p.hd?(p.hd-p.hdga)+' / '+p.hd:'—')+
    rateRow('Goals saved above expected',diff(p.gsax)+' in '+p.n+' starts'):
    '<div class="qx-none">'+(p?'No earlier shots for this goalie.':'Select the '+rival+' goalie above to include his record.')+'</div>';
  return '<article class="st-card">'+head+status+
   rateRow(code+' xG · '+side+' / last 10',mean(a[side],'xf')+' / '+mean(a.recent,'xf'))+
   rateRow(rival+' xG allowed · '+opp,mean(d[opp],'xa'))+
   '<div class="qx-goalie">'+goalie+'</div><div class="st-delta">'+(x.used?vs+' changes '+code+' scoring by '+diff(x.delta)+' goals':'No individual goalie adjustment')+'</div></article>';
 }
 function grades(m,clubs){
  const rows=[['attack','Season attack'],['recent','Last 10 attack'],['defence','Defence'],['dangerFor','Dangerous chances created'],['dangerAgainst','Limiting dangerous chances'],['finishing','Finishing above xG'],['goalie','Selected goalie'],['matchup','Scoring outlook']];
  return '<div class="qx-grades"><div><b>'+clubs.away+'</b><span>Team comparison</span><b>'+clubs.home+'</b></div>'+
   rows.map(([k,n])=>'<div>'+letter(m.away.grades[k])+'<span>'+n+'</span>'+letter(m.home.grades[k])+'</div>').join('')+'</div>'+
   '<p class="note">A is the top fifth and F the bottom fifth. Stronger defence means fewer expected goals or dangerous chances allowed. Team grades need five covered games and goalie grades need 50 shots. Scoring outlook ranks each attack against possible league matchups in the same home or away role.</p>';
 }
 function compare(m,clubs){
   return '<div class="tablewrap qx-table"><table aria-label="Scoring model comparison"><thead><tr><th>1P forecast</th><th>'+clubs.away+'</th><th>'+clubs.home+'</th><th>Total</th><th>Over 1.5</th><th>Fair odds</th></tr></thead><tbody>'+
     seq.map(([k,label])=>{
      const a=m.away[k],h=m.home[k],p=m[k+'P'];
      return '<tr'+(k==='full'?' class="qx-pick"':'')+'><td>'+label+'</td><td>'+fmt(a)+'</td><td>'+fmt(h)+'</td><td>'+fmt(a+h)+'</td><td>'+pct(p)+'</td><td>'+(p>0&&p<1?fair(p):'—')+'</td></tr>';
     }).join('')+'</tbody></table></div>';
 }
 function match(st,clubs,picks,scores){
   const state=XGModel.history(st.rows,st.before);
   const available=sideNames.every(s=>state.clubs.get(clubs[s])?.[s].covered);
   at('xgMode').disabled=!available;
   const active=available&&view==='quality';
   at('xgMode').classList.toggle('on',active);at('svMode').classList.toggle('on',!active);
   at('xgMode').setAttribute('aria-pressed',String(active));at('svMode').setAttribute('aria-pressed',String(!active));
   at('xgEmpty').hidden=available;
   at('chancePanel').hidden=!active;
   at('starterOriginal').hidden=active;
   at('originalMethod').hidden=active;
   if(!active)return;
   const m=XGModel.predict(state,clubs.away,clubs.home,picks);
   const n=sideNames.filter(s=>m[s].used).length,tot=m.away.full+m.home.full;
   at('qxLabel').textContent='Experimental · '+(n===2?'both starters':n===1?'one starter':'no starters selected');
   at('qxCards').innerHTML=sideNames.map(s=>card(state,m,clubs,picks,s)).join('');
   at('qxSummary').innerHTML='<div><span class="label">Projected goals</span><strong>'+fmt(tot)+'</strong><span class="note">Fair odds '+(m.fullP>0&&m.fullP<1?fair(m.fullP):'—')+'</span></div>'+
     '<div><span class="label">Over 1.5</span><strong>'+pct(m.fullP)+'</strong><span class="note">'+diff(100*(m.fullP-m.baseP),1)+' pp vs team</span></div>'+
     '<div><span class="label">Likeliest scores · '+clubs.away+' – '+clubs.home+'</span><div class="qx-scores">'+scores({away:{mean:m.away.full},home:{mean:m.home.full}})+'</div></div>';
   at('qxGrid').innerHTML=grades(m,clubs);
   at('qxTable').innerHTML=compare(m,clubs);
   const notes=[];
   for(const s of sideNames){
     const a=state.clubs.get(clubs[s]),p=state.players.get(picks[s]);
     notes.push(clubs[s]+' '+a.all.covered+'/'+a.all.n+' games');
     if(p&&p.sa<50)notes.push(p.name+' has only '+p.sa+' shots');
     if(p&&p.n<p.starts)notes.push(p.name+' covers '+p.n+' of '+p.starts+' starts');
   }
   at('qxCoverage').textContent=notes.join(' · ')+'. Last 10 includes both venues. The main price comparison below uses the team reference.';
 }
 const season=y=>y==='All'?'All tested seasons':y+'–'+String(y+1).slice(-2);
 function validate(){
  const box=at('qualityReview');
  box.hidden=at('validationMode').value!=='current';
  if(box.hidden)return;
  const reviews=[...QUALITY_REPORT.replays].reverse();
  if(!reviews.length){box.textContent='Shot quality replay awaits the first fitted archive.';return}
  const select=at('qxYear'),old=select.value;
  select.replaceChildren(...[...reviews,QUALITY_REPORT.pooled].map(r=>new Option(season(r.year),String(r.year))));
  if(old)select.value=old;
  function report(){
   const r=[...reviews,QUALITY_REPORT.pooled].find(o=>String(o.year)===select.value)||reviews[0];
   const gap=r.base.brier-r.full.brier,[low,high]=r.interval.vsBase;
   const description=low<=0&&high>=0?'The interval includes zero. The data do not resolve a difference.':low>0?'The shot-quality adjustment performed better in this replay.':'The team reference performed better in this replay.';
   at('qxEval').innerHTML='<p class="note">'+r.n+' games · '+r.covered+' with shot context · '+r.both+' with usable earlier shot records for both starters. Lower errors are better.</p>'+
   '<div class="tablewrap qx-table"><table aria-label="Forecast accuracy by model"><thead><tr><th>1P forecast</th><th>Over 1.5 Brier</th><th>Goal error / team</th></tr></thead><tbody>'+
    [['league','League average'],...seq].map(([k,label])=>'<tr'+(k==='full'?' class="qx-pick"':'')+'><td>'+label+'</td><td>'+fmt(r[k].brier,5)+'</td><td>'+fmt(r[k].mae,4)+'</td></tr>').join('')+
    '</tbody></table></div><p class="note"><b>Brier improvement over team reference '+diff(gap,5)+'</b> · 95% interval '+diff(low,5)+' to '+diff(high,5)+'. '+description+'</p>'+
    (r.shots?'<p class="note">Shot models trained on '+r.trained.toLocaleString('en-CA')+' earlier games. The shot model assigned '+fmt(r.shots[0].x,1)+' xG to '+r.shots[0].count.toLocaleString('en-CA')+' unblocked attempts that produced '+r.shots[0].goals.toLocaleString('en-CA')+' goals. Shot-level Brier '+fmt(r.shots[0].brier,5)+' vs '+fmt(r.shots[0].baseline,5)+' for a constant conversion rate.</p>':'');
  }
  select.onchange=report;report();
 }
 function openLink(){
  const hash=location.hash.toLowerCase();
  if(!['#quality','#quality/goalies','#validation'].includes(hash))return;
  tab=hash==='#validation'?'validate':'quality';
  if(tab==='validate')at('validationMode').value='current';
  setTab();
  if(tab==='quality')QualityLeaders.refresh(hash.endsWith('/goalies')?'goalies':'teams');
  at('v-'+tab).scrollIntoView({block:'start'});
 }
 function init(){
  at('xgMode').onclick=()=>{view='quality';StarterView.refresh()};
  at('svMode').onclick=()=>{view='save';StarterView.refresh()};
  at('qxValidate').onclick=()=>{
    at('validationMode').value='current';tab='validate';setTab();
    at('qualityReview').scrollIntoView({block:'start'});
  };
  window.addEventListener('hashchange',openLink);
 }
 function board(entries,date,enabled){
  at('boardXG').hidden=!enabled;
  at('boardQualitySort').disabled=!enabled;
  if(!enabled){if(at('boardSort').value==='quality')at('boardSort').value='prob';return}
  const state=XGModel.history(seasonGames(),date);
  for(const item of entries){
   const {away,home}=item.game,choices=StarterView.selections(away,home,date);
   if(!state.clubs.get(away)?.away.covered||!state.clubs.get(home)?.home.covered||
      choices.away&&choices.away===choices.home)continue;
   const m=XGModel.predict(state,away,home,choices);
   item.quality=m.fullP;item.used=Number(m.away.used)+Number(m.home.used);
  }
 }
 function boardRow(cell,price,item){
   if(item.quality==null)return;
   for(const [target,label] of [[cell,'xG '+pct(item.quality)],[price,fair(item.quality)]]){
    const hint=document.createElement('span');hint.className='qx-board-sub';hint.textContent=label;
    hint.title='Experimental shot-quality projection · '+item.used+' selected goalies';target.appendChild(hint);
   }
 }
 return {match,init,openLink,validate,board,boardRow};
})();
