const StarterView=(()=>{
  const get=id=>document.getElementById(id);
  const text=(id,value)=>{get(id).textContent=value};
  const positions=['away','home'],title=s=>s==='home'?'Home':'Away';
  const input=s=>get('starter'+title(s));
  const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const number=(x,d=2)=>x==null?'—':x.toFixed(d);
  const percent=x=>x==null?'—':number(100*x,1)+'%';
  const signed=(x,d=2)=>Math.abs(x)<.5*10**-d?'0.'+'0'.repeat(d):(x>0?'+':'−')+number(Math.abs(x),d);
  const options=new Map();
  let lastDate='',state=null;
  // Selections live only on this page, keyed by team and cutoff, so swaps work.
  function fill(side,team){
    const select=input(side);
    text('label'+title(side),team+' starting goalie');
    const players=[...state.players.values()];
    const teamPlayers=players.filter(p=>p.teams.has(team)).sort((a,b)=>b.teams.get(team)-a.teams.get(team)||a.name.localeCompare(b.name));
    const others=players.filter(p=>!p.teams.has(team)).sort((a,b)=>a.name.localeCompare(b.name));
    select.replaceChildren(new Option('Unconfirmed · team average',''));
    function group(list,label,local){
      if(!list.length)return;
      const group=document.createElement('optgroup');group.label=label;
      for(const p of list){
        const n=p.teams.get(team);
        const suffix=local?n+' '+(n===1?'start':'starts'):'with '+[...p.teams.keys()].sort().join('/');
        group.appendChild(new Option(p.name+' · '+suffix,String(p.id)));
      }
      select.add(group);
    }
    group(teamPlayers,team+' starts this season',true);
    group(others,'Other teams · for a new acquisition',false);
    select.add(new Option('Debut / no previous starts','debut'));
    const remembered=options.get(team)||'';
    select.value=remembered==='debut'||state.players.has(+remembered)?remembered:'';
  }
  function scores(m){
    function outcomes(mean){
      const a=[Math.exp(-mean)];
      for(let k=1;k<=Math.max(3,Math.ceil(mean)+2);k++)a.push(a[k-1]*mean/k);
      return a;
    }
    const grid=[],home=outcomes(m.home.mean);
    outcomes(m.away.mean).forEach((a,i)=>home.forEach((b,j)=>grid.push({score:i+'–'+j,p:a*b})));
    return grid.sort((a,b)=>b.p-a.p).slice(0,3).map(v=>'<div><b>'+v.score+'</b><span>'+percent(v.p)+'</span></div>').join('');
  }
  function card(r,side){
    const p=r.goalie.player,isHome=side==='home',venue=isHome?'home':'away';
    const ratio=r.league>0?r.mean/r.league:1;
    const defence=state.clubs.get(r.opp+'-'+(isHome?'away':'home'));
    const small=r.n<5||!defence||defence.games<5||state.rows.length<32;
    const band=small?'':ratio>=1.10?'high':ratio<=.90?'low':'';
    const grade=small?'Limited data':band==='high'?'Above average':band==='low'?'Below average':'Near average';
    const opponent=p?escape(p.name):input(isHome?'away':'home').value==='debut'?'Debut':'Team average';
    const shooting=r.n?number(r.gf)+' goals / 1P · '+r.n+' games':'No games yet';
    const comparison=p&&p.sa?percent(p.save)+' · '+(p.sa-p.ga)+' saves / '+p.sa+' shots':'';
    const impact=r.goalie.applicable?'Change in '+r.name+' scoring with '+opponent+'  '+signed(r.delta)+' goals':p?'No usable comparison. Team estimate shown.':'No adjustment to '+r.name+' scoring';
    return '<article class="st-card"><div class="st-flex"><h4>'+r.name+' attack vs '+r.opp+' · '+opponent+'</h4>'+
      '<span class="st-grade st-'+band+'">'+grade+(small?'':' scoring')+'</span></div>'+
      '<div class="st-score"><strong>'+number(r.mean)+'</strong> expected goals <b>'+percent(r.score)+' to score</b></div>'+
      '<div class="st-track" aria-hidden="true"><i style="width:'+percent(r.score)+'"></i></div>'+
      '<dl class="st-detail"><dt>'+r.name+' '+venue+' attack</dt><dd>'+shooting+'</dd>'+
      '<dt>League '+venue+' avg.</dt><dd>'+number(r.league)+' goals / 1P</dd>'+
      '<dt>'+r.opp+' goalie</dt><dd>'+opponent+(p?' · '+p.n+' '+(p.n===1?'start':'starts'):'')+'</dd>'+
      '<dt>1P save rate</dt><dd>'+(comparison||'—')+'</dd>'+
      '<dt>League save rate</dt><dd>'+(state.league.rate==null?'—':percent(1-state.league.rate))+'</dd></dl>'+
      '<div class="st-delta">'+impact+'</div></article>';
  }
  function show(){
    const away=get('away').value,home=get('home').value;
    const picks={away:Number(input('away').value)||0,home:Number(input('home').value)||0};
    const same=picks.home&&picks.home===picks.away;
    const error=away===home?'Choose two different teams.':same?'Choose a different starting goalie for each team.':
      !state.rows.some(g=>g.away===home||g.home===home)||!state.rows.some(g=>g.away===away||g.home===away)?'A projection needs earlier 2026–27 results for both teams.':'';
    get('starterResults').hidden=!!error;
    get('starterError').hidden=!error;
    text('starterError',error);
    get('starterReset').disabled=!input('away').value&&!input('home').value;
    if(error)return;
    XGView.match(state,{home,away},picks,scores);
    const m=StarterModel.predict(state,TEAMS,away,home,picks);
    const used=positions.filter(s=>m[s].goalie.applicable).length;
    text('starterStatus',used===2?'Two starters · experimental':used===1?'One starter · experimental':'Team averages');
    get('starterCards').innerHTML=positions.map(s=>card(m[s],s)).join('');
    text('starterTotal',number(m.total));
    text('starterBaseline','Team estimate '+number(m.base));
    text('starterOver',percent(m.p));
    text('starterSwing',used?signed(100*(m.p-m.baseP),1)+' pp vs '+percent(m.baseP):'Team estimate');
    text('starterOrder','Likeliest scores · '+away+' – '+home);
    get('starterScores').innerHTML=scores(m);
    const notes=[];
    for(const s of positions){
      const p=state.players.get(picks[s]);
      if(input(s).value==='debut')notes.push((s==='home'?home:away)+' uses team averages for a debut.');
      if(p&&p.covered<p.n)notes.push(p.name+' has verified shots in '+p.covered+' of '+p.n+' starts.');
      if(p?.sa&&p.sa<100)notes.push(p.name+' has fewer than 100 first-period shots on record.');
    }
    notes.push(used?'The selected starters change this scenario only. The fair odds and price comparison below still use the team estimate.':'Select a goalie to see how he changes the opposing team’s scoring projection.');
    text('starterNotice',notes.join(' '));
  }
  function refresh(){
    const active=mode==='current',before=matchupDate();
    get('starterCurrent').hidden=!active;
    get('starterPast').hidden=active;
    const away=get('away').value,home=get('home').value;
    const identical=away===home;
    for(const el of document.querySelectorAll('#v-match .ht-preview,#v-match .wrap,#v-match .teamrow,#v-match .observed-panel'))el.hidden=identical;
    if(lastDate!==before){options.clear();lastDate=before}
    const slate=get('starterFixture'),day=boardDays.get(before),key=away+'-'+home;
    slate.replaceChildren(new Option('Choose teams manually',''));
    for(const g of day?.games||[]){
      slate.add(new Option(g.away+' @ '+g.home+' · '+boardStart(g.startUTC)+' ET',g.away+'-'+g.home));
    }
    slate.value=Array.from(slate.options).some(o=>o.value===key)?key:'';
    get('starterFixtureLabel').hidden=slate.options.length<2;
    text('starterFixtureDate','Scheduled games · '+before);
    if(!active)return;
    state=StarterModel.history(seasonGames(),before);
    for(const side of positions)fill(side,get(side).value);
    text('starterCutoff','2026–27 · Games before '+before+' · Select expected starters from this season’s game logs. Lineups are unconfirmed.');
    text('starterCoverageNote','Verified starter shot records for '+state.league.starts+' of '+(state.rows.length*2)+' starts. League first-period save rate '+(state.league.rate==null?'—':percent(1-state.league.rate))+'. Unknown starters use team averages. The probability difference is in percentage points (pp).');
    show();
  }
  function init(){
    for(const side of positions)input(side).onchange=()=>{
      options.set(get(side).value,input(side).value);show();
    };
    get('starterReset').onclick=()=>{
      for(const side of positions){options.delete(get(side).value);input(side).value=''}
      show();
    };
    get('starterFixture').onchange=()=>{
      const v=get('starterFixture').value;if(!v){get('away').focus();return}
      const [away,home]=v.split('-');
      get('away').value=away;get('home').value=home;render();
    };
    get('starterValidate').onclick=()=>{
      get('validationMode').value='current';tab='validate';setTab();
      get('starterReview').scrollIntoView({block:'start'});
    };
  }
  function validate(){
    const card=get('starterReview');
    card.hidden=get('validationMode').value!=='current';
    if(card.hidden)return;
    const result=StarterModel.walkForward(seasonGames(),TEAMS);
    const row=(name,d)=>'<tr><td>'+name+'</td><td>'+d.n+'</td><td>'+number(d.baseMae,4)+'</td><td>'+number(d.mae,4)+'</td><td>'+number(d.baseBrier,5)+'</td><td>'+number(d.brier,5)+'</td></tr>';
    card.innerHTML='<h3>What changes when you know both starters?</h3>'+
      '<div class="note">This replay supplies the actual starting goalies as if known in advance. All statistics come from earlier dates. Team averages apply when a starter lacks data. The goalie adjustment changed the Over 1.5 probability in '+result.changed+' games.</div>'+
      '<div class="tablewrap"><table aria-label="Starting goalie model validation"><thead><tr><th>Games</th><th>N</th><th>Team MAE</th><th>Goalie MAE</th><th>Team Brier</th><th>Goalie Brier</th></tr></thead><tbody>'+
      row('All games',result.all)+row('Both goalies with data',result.both)+'</tbody></table></div>'+
      '<p class="note">Lower is better. MAE is the average absolute error in goals per team in the first period. Brier measures the squared error in Over 1.5 probabilities. The comparison uses the same games for both models. Actual lineup availability and profitability remain untested.</p>';
  }
  function openLink(){
    const link=location.hash.match(/^#match(?:\/([a-z]{3})\/([a-z]{3}))?$/i);
    if(!link)return;
    const away=link[1]?.toUpperCase(),home=link[2]?.toUpperCase();
    if(TEAM_CODES.includes(away)&&TEAM_CODES.includes(home)&&away!==home){
      get('away').value=away;get('home').value=home;
    }
    mode='current';all('#seasons button').forEach(b=>b.classList.toggle('on',b.dataset.mode===mode));
    tab='match';setTab();get('v-match').scrollIntoView({block:'start'});
  }
  function selections(away,home,date){
    return date===lastDate?{away:+options.get(away)||0,home:+options.get(home)||0}:{};
  }
  return {init,refresh,validate,openLink,selections};
})();
