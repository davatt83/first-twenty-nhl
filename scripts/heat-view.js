// Recent first-period form, always based on actual 2026–27 game totals.
const HeatView=(()=>{
  const H=FirstTwentyHeat;
  const html=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const pct=r=>r==null?'—':(100*r).toFixed(1).replace(/\.0$/,'')+'%';
  const count=s=>s.n?s.hits+'/'+s.n:'—';
  const avg=x=>x==null?'—':x.toFixed(2);
  const signed=x=>x==null?'—':(x>=.05?'+':x<=-.05?'−':'')+Math.abs(x).toFixed(1).replace(/\.0$/,'')+' pp';
  const tone=s=>s.rate==null||s.n<5?'ht-normal':s.rate>=.7?'ht-hot':s.rate<=.4?'ht-cold':'ht-normal';
  const deltaTone=x=>x==null||Math.abs(x)<.05?'ht-normal':x>0?'ht-hot':'ht-cold';
  const mark=s=>s.n&&s.n<5?'†':'';
  const streak=v=>!v?'—':Math.abs(v)+' '+(v>0?'hit':'miss')+(Math.abs(v)===1?'':v>0?'s':'es');
  const label=d=>new Date(d+'T12:00:00Z').toLocaleDateString('en-CA',{month:'short',day:'numeric',timeZone:'UTC'});
  const goal=(g,c)=>g.home===c?g.hp1:g.ap1;
  const hit=g=>g.hp1+g.ap1>=2;
  const title=(g,c)=>label(g.date)+' · '+(g.home===c?'vs '+g.away:'at '+g.home)+' · '+goal(g,c)+'–'+(g.home===c?g.ap1:g.hp1)+' · '+(hit(g)?'Hit':'Miss');
  const strip=(s,c)=>{
    if(!s.n)return '—';
    const games=s.games.slice(-20);
    return '<span class="ht-strip'+(games.length>10?' ht-dense':'')+'" role="img" aria-label="'+games.map(g=>hit(g)?'Hit':'Miss').join(', ')+'">'+games.map(g=>'<i class="'+(hit(g)?'ht-hit':'ht-miss')+'" title="'+html(title(g,c))+'"></i>').join('')+'</span>';
  };
  const get=id=>document.getElementById(id);
  const beforeToday=()=>localDateMontreal();
  let list=[],activeStarter='all',starterName='',selected='';
  const opts=()=>({before:get('heatBefore').value,venue:get('heatVenue').value,window:+get('heatWindow').value,since:get('heatWindow').value==='since'?get('heatSince').value:''});
  function setDefaults(){
    get('heatBefore').value=beforeToday();
    get('heatSince').value='';get('heatWindow').value='10';
    get('heatVenue').value='all';get('heatSort').value='hot';
    get('heatTeam').value='';selected='';activeStarter='all';
  }
  function teamButton(c){
    return '<button type="button" data-heat-team="'+c+'" title="Inspect '+html(named(c))+'">'+c+'</button>';
  }
  function leaders(){
    const pool=list.filter(r=>r.recent.n>=5);
    if(!pool.length)return '';
    return ['hot','cold'].map((sort,k)=>{
      const v=(k?Math.min:Math.max)(...pool.map(r=>r.recent.rate));
      const ties=pool.filter(r=>r.recent.rate===v).sort((a,b)=>a.code.localeCompare(b.code));
      return '<div class="ht-lead ht-'+sort+'"><div class="label">'+(k?'Lowest hit rate':'Highest hit rate')+' · 5+ games</div><div class="ht-lead-row"><div>'+ties.slice(0,4).map(r=>teamButton(r.code)).join('')+(ties.length>4?' +'+(ties.length-4):'')+'</div><strong>'+pct(v)+'</strong></div></div>';
    }).join('');
  }
  function compare(a,b){
    const kind=get('heatSort').value;
    const order=x=>kind==='streak'?Math.abs(x.streak):kind==='up'||kind==='down'?x.delta:x.recent.rate;
    const x=order(a),y=order(b),alpha=named(a.code).localeCompare(named(b.code));
    if(kind==='alpha')return alpha;
    if(x==null||y==null)return x==null&&y==null?alpha:x==null?1:-1;
    return ((kind==='cold'||kind==='down')?x-y:y-x)||b.recent.n-a.recent.n||alpha;
  }
  function rows(){
    const kind=get('heatSort').value;
    for(const [id,high,low,name] of [['heatRateHead','hot','cold','Heat %'],['heatDeltaHead','up','down','Change']]){
      const th=get(id),arrow=kind===high?'↓':kind===low?'↑':'↕';
      th.setAttribute('aria-sort',kind===high?'descending':kind===low?'ascending':'none');
      th.querySelector('button').textContent=name+' '+arrow;
    }
    get('heatRows').innerHTML=list.slice().sort(compare).map((r,i)=>{
      const c=r.code,s=r.recent,e=r.earlier;
      return '<tr'+(c===selected?' class="ht-picked"':'')+'><td>'+(i+1)+'</td><td><button class="ht-tap" type="button" data-heat-team="'+c+'" aria-label="Inspect '+html(named(c))+'"><b>'+html(named(c))+'</b><span>'+c+'</span></button></td>'+
        '<td><strong class="ht-score '+tone(s)+'">'+pct(s.rate)+mark(s)+'</strong></td><td>'+count(s)+'</td><td>'+strip(s,c)+'</td>'+
        '<td>'+pct(e.rate)+mark(e)+'<div class="note">'+count(e)+'</div></td><td class="'+deltaTone(r.delta)+'">'+signed(r.delta)+'</td>'+
        '<td class="ht-streak">'+(s.n?streak(r.streak):'—')+'</td><td>'+avg(s.gf)+'</td><td>'+avg(s.ga)+'</td></tr>';
    }).join('');
  }
  function splitRow(name,s,highlight=false){
    return '<tr'+(highlight?' class="ht-emphasis"':'')+'><td>'+html(name)+'</td><td><b>'+pct(s.rate)+mark(s)+'</b></td><td>'+count(s)+'</td><td>'+(s.n?s.n-s.hits:'—')+'</td><td>'+avg(s.gf)+'</td><td>'+avg(s.ga)+'</td></tr>';
  }
  function details(){
    const r=list.find(x=>x.code===selected),panel=get('heatDetail');
    panel.hidden=!r;
    if(!r)return;
    const c=r.code,options=opts(),goalies=new Map();
    let known=0;
    for(const g of r.season.games){
      const st=H.starter(g,c);if(!st)continue;
      known++;
      if(!goalies.has(st.id))goalies.set(st.id,{name:st.name,n:0});
      goalies.get(st.id).n++;
    }
    const select=get('heatStarter');
    // Keep the selected player visible even if a venue or cutoff excludes all his starts.
    if(activeStarter!=='all'&&!goalies.has(+activeStarter))goalies.set(+activeStarter,{name:starterName,n:0});
    select.replaceChildren(new Option('All starts ('+r.season.n+')','all'));
    for(const [id,p] of [...goalies].sort((a,b)=>b[1].n-a[1].n))select.add(new Option(p.name+' ('+p.n+')',String(id)));
    const player=goalies.get(+activeStarter);
    starterName=player?.name||'';
    select.value=activeStarter;select.disabled=!goalies.size;
    get('heatTitle').textContent=named(c)+' · '+(options.venue==='all'?'All games':options.venue==='home'?'Home':'Away');
    get('starterCoverage').textContent='NHL starters confirmed for '+known+' of '+r.season.n+' games. '+(known<r.season.n?'Unknown starts count only in team totals. ':'')+'The dates stay fixed when you choose a goalie. League rankings always include all starters.'+(player&&!player.n?' No starts for this goalie with these filters.':'');
    const isChosen=g=>activeStarter==='all'||H.starter(g,c)?.id===+activeStarter;
    const split=player?H.byStarter(r,+activeStarter):r;
    const now=split.recent,old=split.earlier;
    const diff=now.n&&old.n?(now.rate-old.rate)*100:null;
    const currentLabel=options.since?'Since '+label(options.since):'Last '+options.window+' team games';
    const comparison=diff==null?(player?'No same-goalie comparison yet':'No comparison yet'):signed(diff)+(player?' vs earlier starts by '+starterName:' vs earlier');
    const first=r.recent.games[0],last=r.recent.games.at(-1);
    const timeframe=first?label(first.date)+' – '+label(last.date):'No games in this stretch';
    get('heatComparison').innerHTML='<div class="ht-title"><h3>'+html(starterName||'All starters')+' · '+timeframe+'</h3><strong class="'+deltaTone(diff)+'">'+html(comparison)+'</strong></div>'+
      '<div class="tablewrap ht-split"><table aria-label="Before and after comparison"><thead><tr><th>Sample</th><th>Heat</th><th>Hits</th><th>Misses</th><th>GF / 1P</th><th>GA / 1P</th></tr></thead><tbody>'+
      splitRow(player?starterName+' · recent':currentLabel,now,true)+splitRow(player?starterName+' · earlier':'Earlier this season',old)+
      (player?splitRow('Other starters · recent',split.otherRecent)+splitRow('Other starters · earlier',split.otherEarlier):splitRow('Season to date',r.season))+'</tbody></table></div>'+
      '<p class="note ht-rank-note">GF and GA show '+c+' goals scored and allowed per first period. '+(now.n&&old.n?'Change is in percentage points. ':'Both stretches need at least one game for a comparison. ')+
      (now.n<5||old.n<5?'Small sample. Treat short runs cautiously. ':'')+'† Fewer than five games.</p>';
    const recentIds=new Set(r.recent.games.map(g=>g.id));
    get('heatLog').innerHTML=r.season.games.filter(isChosen).reverse().map(g=>{
      const home=g.home===c,over=hit(g),goalie=H.starter(g,c);
      return '<tr><td><button type="button" class="ht-tap" data-split="'+g.date+'" aria-label="Compare from '+g.date+'">'+label(g.date)+'</button></td><td>'+(home?'vs '+g.away:'@ '+g.home)+'</td><td>'+goal(g,c)+'–'+(home?g.ap1:g.hp1)+'</td><td class="'+(over?'ht-hot':'ht-cold')+'">'+(over?'Hit':'Miss')+'</td><td>'+html(goalie?.name||'Unknown')+'</td><td>'+(recentIds.has(g.id)?'Recent':'Earlier')+'</td></tr>';
    }).join('')||'<tr><td colspan="6">No games match these filters.</td></tr>';
    get('heatLog').parentElement.parentElement.scrollTop=0;
  }
  function refreshHeat(){
    const o=opts(),custom=get('heatWindow').value==='since';
    get('heatSinceLabel').hidden=!custom;
    get('heatSince').max=boardPreviousDay(o.before);
    const badBefore=!o.before||!get('heatBefore').validity.valid;
    const badSince=custom&&(!o.since||!get('heatSince').validity.valid||o.since>=o.before);
    if(badBefore||badSince){
      get('heatStatus').textContent=badBefore?'Choose a cutoff on or after the season opener.':'Choose a start date before the cutoff, from September 29, 2026 onward.';
      list=[];get('heatDetail').hidden=true;get('heatLeaders').replaceChildren();get('heatRows').replaceChildren();return;
    }
    const snapshot=seasonGames();
    list=TEAM_CODES.map(c=>H.team(snapshot,c,o));
    const through=list.map(r=>r.season.games.at(-1)?.date).filter(Boolean).sort().at(-1);
    const hasLong=list.some(r=>r.recent.n>20);
    const status=through?'Results through '+through+' · '+(o.since?'From '+o.since+' inclusive':'Up to '+o.window+' games per team')+' · '+(o.venue==='all'?'All venues':o.venue==='home'?'Home games':'Away games')+'.':'No verified games before this date.';
    get('heatStatus').textContent=status+(hasLong?' Strips show the latest 20 games. Rates use the full selection.':'')+(through&&list.every(r=>!r.recent.n)?' No games in this stretch.':'');
    get('heatLeaders').innerHTML=leaders();
    rows();details();
  }
  function focusTeam(code,scroll){
    if(!TEAM_CODES.includes(code))code='';
    if(code!==selected)activeStarter='all';
    selected=code;get('heatTeam').value=code;
    rows();details();
    if(scroll&&code&&list.length)get('heatDetail').scrollIntoView({block:'start'});
  }
  function show(code,before){
    setDefaults();
    if(before)get('heatBefore').value=before;
    tab='heat';setTab();focusTeam(code,false);
    get('v-heat').scrollIntoView({block:'start'});
  }
  function chip(parent,code,before,snapshot){
    const r=H.team(snapshot,code,{before}),s=r.recent,btn=document.createElement('button');
    btn.type='button';btn.className='ht-chip '+tone(s);
    btn.textContent=code+' '+count(s)+mark(s);
    btn.title=named(code)+' · '+(s.n?count(s)+' hits, '+pct(s.rate)+' · '+streak(r.streak)+' in a row':'No results')+' · Inspect heat and goalie starts';
    btn.setAttribute('aria-label',btn.title);
    btn.onclick=()=>show(code,before);
    parent.appendChild(btn);
  }
  function matchup(before){
    const box=get('heatPair'),snapshot=seasonGames();
    get('heatMatchDate').textContent='2026–27 · Last 10 before '+before+' · All venues · Select a team for its game log and starters.';
    box.replaceChildren();
    for(const side of ['away','home']){
      const c=get(side).value;
      if(!TEAM_CODES.includes(c))continue;
      const r=H.team(snapshot,c,{before}),s=r.recent;
      const btn=document.createElement('button');btn.type='button';btn.className='ht-side';
      btn.innerHTML='<b>'+c+' <span class="'+tone(s)+'">'+count(s)+' · '+pct(s.rate)+'</span></b>'+strip(s,c)+'<span class="note">'+(s.n?streak(r.streak)+' in a row'+(r.delta==null?'':' · '+signed(r.delta)+' vs earlier')+(s.n<5?' · Small sample':''):'No verified games before this date')+'</span>';
      btn.onclick=()=>show(c,before);box.appendChild(btn);
    }
  }
  function init(){
    for(const code of TEAM_CODES.slice().sort((a,b)=>named(a).localeCompare(named(b))))get('heatTeam').add(new Option(named(code),code));
    setDefaults();
    get('heatTeam').onchange=()=>focusTeam(get('heatTeam').value,false);
    get('heatStarter').onchange=()=>{activeStarter=get('heatStarter').value;details()};
    get('heatClose').onclick=()=>{focusTeam('',false);get('heatTeam').focus()};
    get('heatReset').onclick=()=>{setDefaults();refreshHeat()};
    get('heatSort').onchange=rows;
    get('heatVenue').onchange=refreshHeat;
    get('heatWindow').onchange=()=>{
      if(get('heatWindow').value==='since'&&!get('heatSince').value)get('heatSince').value=defaultSince();
      refreshHeat();
    };
    get('heatSince').onchange=refreshHeat;
    get('heatBefore').onchange=refreshHeat;
    function defaultSince(){
      const t=boardShiftDate(get('heatBefore').value,-14);
      return t<'2026-09-29'?'2026-09-29':t;
    }
    get('v-heat').addEventListener('click',e=>{
      const b=e.target.closest('button');
      if(!b)return;
      if(b.dataset.heatTeam)focusTeam(b.dataset.heatTeam,true);
      if(b.dataset.split){
        get('heatSince').value=b.dataset.split;
        get('heatWindow').value='since';refreshHeat();
        get('heatDetail').scrollIntoView({block:'start'});
      }
      if(b.dataset.htSort){
        const sort=get('heatSort'),high=b.dataset.htSort;
        sort.value=sort.value===high?(high==='hot'?'cold':'down'):high;rows();
      }
    });
    get('boardHeat').onclick=()=>show('',get('boardDate').value);
    get('rankHeat').onclick=()=>show('',beforeToday());
  }
  function openLink(){
    const link=location.hash.match(/^#heat(?:[\/](\w{3}))?$/i);
    if(link)show((link[1]||'').toUpperCase(),beforeToday());
  }
  return {init,chip,matchup,refresh:refreshHeat,openLink};
})();
