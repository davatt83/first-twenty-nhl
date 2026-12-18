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
  const qualityColumns=[
    ['heat','Heat','Hit rate'],['goals','Goals','Actual goals'],['x','xG','Combined xG'],['gap','Gap','Goals minus xG'],
    ['xf','xGF','xG for'],['xa','xGA','xG against'],['hf','HD for','High danger for'],['ha','HD against','High danger against'],
    ['coverage','Coverage','Games covered']
  ];
  const qualityOrders=[...qualityColumns,['dg','Goals trend','Change in goals'],['dx','xG trend','Change in xG']];
  const pairValid=g=>[g.xg?.away,g.xg?.home].every(a=>Number.isFinite(a?.x)&&a.x>=0&&Number.isInteger(a.hd)&&a.hd>=0);
  const balance=x=>x==null?'—':(x>=.005?'+':x<=-.005?'−':'')+avg(Math.abs(x));
  const colour=x=>x==null||Math.abs(x)<.005?'ht-muted':x>0?'ht-hot':'ht-cold';
  const coverage=q=>q.total?q.n+'/'+q.total+mark(q):'—';
  function quality(s,c){
    // Establish the same sample for both sides, actual goals and observed hits.
    let n=0,hits=0,goals=0,xf=0,xa=0,hf=0,ha=0,saves=0,starts=0,missing=0;
    for(const g of s.games){
      if(!pairValid(g))continue;
      const home=g.home===c,us=g.xg[home?'home':'away'],them=g.xg[home?'away':'home'];
      n++;hits+=Number(hit(g));goals+=g.hp1+g.ap1;
      xf+=us.x;xa+=them.x;hf+=us.hd;ha+=them.hd;
      missing+=(us.missing||0)+(them.missing||0);
      const p=us.goalie;
      if(p&&p.id===H.starter(g,c)?.id&&Number.isFinite(p.x)&&Number.isInteger(p.ga)){
        starts++;saves+=p.x-p.ga;
      }
    }
    const rate=v=>n?v/n:null;
    return {n,total:s.n,heat:rate(hits),goals:rate(goals),xf:rate(xf),xa:rate(xa),x:rate(xf+xa),
      gap:rate(goals-xf-xa),hf:rate(hf),ha:rate(ha),coverage:s.n?n/s.n:null,
      starts,saved:starts?saves:null,missing};
  }
  function qualitySplit(c,samples){
    const totals=samples.map(([name,s])=>[name,quality(s,c)]);
    const lines=totals.map(([name,q],i)=>'<tr'+(!i?' class="ht-emphasis"':'')+'><td>'+html(name)+'</td><td>'+coverage(q)+'</td>'+
      '<td>'+avg(q.xf)+'</td><td>'+avg(q.xa)+'</td><td>'+avg(q.goals)+'</td><td>'+avg(q.x)+'</td>'+
      '<td class="'+colour(q.gap)+'">'+balance(q.gap)+'</td><td>'+balance(q.saved)+'</td><td>'+(q.n?q.starts+'/'+q.n:'—')+'</td></tr>').join('');
    const missing=totals[0][1].missing+totals[1][1].missing;
    return '<div class="ht-title"><h3>Shot quality · '+html(starterName||c+' starters')+'</h3><span class="note">First period · Same dates and venue</span></div>'+
      '<div class="tablewrap ht-split"><table aria-label="First-period shot quality comparison"><thead><tr><th>Sample</th><th>Coverage</th><th>xGF</th><th>xGA</th><th>Goals</th><th>xG</th><th>Gap</th><th>GSAx</th><th>Starts</th></tr></thead>'+
      '<tbody>'+lines+'</tbody></table></div>'+
      '<p class="note ht-rank-note">Coverage counts games with both teams’ data. xGF and xGA are expected goals for and against per period. Goals and xG combine both teams. Gap is goals minus xG. GSAx is the starter’s total expected goals on shots on target minus goals allowed across the covered starts. Positive means more saves than expected.'+
      (missing?' Attempts without a recorded location in these starts — '+missing+'.':'')+'</p>';
  }
  function switchView(useQuality){
    get('heatResultsPanel').hidden=useQuality;
    get('heatQualityPanel').hidden=!useQuality;
    get('heatResultSortLabel').hidden=useQuality;
    get('heatQualitySortLabel').hidden=!useQuality;
    get('heatLegend').hidden=useQuality;
    for(const [id,pressed] of [['heatShowResults',!useQuality],['heatShowQuality',useQuality]]){
      get(id).setAttribute('aria-pressed',String(pressed));
      get(id).classList.toggle('on',pressed);
    }
  }
  function matrix(data){
    const box=get('heatMatrix');
    let n=0,hits=0,xg=0;
    for(const r of list){
      const q=quality(r.season,r.code);
      if(!q.n)continue;
      n+=q.n;hits+=q.heat*q.n;xg+=q.x*q.n;
    }
    const eligible=data.filter(r=>r.n>=5);
    if(!n||!eligible.length){box.textContent='';return}
    const h=hits/n,x=xg/n;
    const bands=[
      ['Frequent overs · higher xG',true,true],
      ['Frequent overs · lower xG',true,false],
      ['Fewer overs · higher xG',false,true],
      ['Fewer overs · lower xG',false,false]
    ];
    box.innerHTML='<p class="note">Compare the selected stretch with 2026–27 league averages before the cutoff. The dividing lines are '+pct(h)+' overs and '+avg(x)+' combined xG per period. Teams need five covered games. Select a team to investigate.</p>'+
      '<div class="ht-matrix">'+bands.map(([name,hot,high])=>{
        const pool=eligible.filter(q=>(q.heat>=h)===hot&&(q.x>=x)===high).sort((a,b)=>b.x-a.x);
        return '<div class="'+(hot?'ht-hot':'ht-cold')+'"><b>'+name+'</b><div>'+(pool.map(q=>'<button type="button" data-heat-team="'+q.c+'" title="'+html(named(q.c))+' · '+pct(q.heat)+' hits · '+avg(q.x)+' combined xG">'+q.c+'</button>').join('')||'—')+'</div></div>';
      }).join('')+'</div>';
  }
  function qualityRows(){
    if(get('heatQualityPanel').hidden)return;
    const [key,dir]=get('heatQualitySort').value.split('-');
    const asc=dir==='asc';
    for(const [id,caption] of qualityColumns){
      const b=get('heatQualityHead').querySelector('[data-ht-quality="'+id+'"]');
      b.parentElement.setAttribute('aria-sort',key===id?(asc?'ascending':'descending'):'none');
      b.textContent=caption+' '+(id!==key?'↕':asc?'↑':'↓');
    }
    const data=list.map(r=>{
      const q=quality(r.recent,r.code),e=quality(r.earlier,r.code);
      q.c=r.code;
      q.dg=q.n&&e.n?q.goals-e.goals:null;
      q.dx=q.n&&e.n?q.x-e.x:null;
      q.earlier=e.n;
      return q;
    });
    matrix(data);
    data.sort((a,b)=>{
      const x=a[key],y=b[key],tie=b.n-a.n||named(a.c).localeCompare(named(b.c));
      if(key==='name')return named(a.c).localeCompare(named(b.c));
      if(x==null||y==null)return x==null&&y==null?tie:x==null?1:-1;
      return (asc?x-y:y-x)||tie;
    });
    const change=(v,earlier)=>'<small class="'+colour(v)+'">'+balance(v)+(v!=null&&earlier<5?'†':'')+'</small>';
    get('heatQualityRows').innerHTML=data.map((q,i)=>{
      const c=q.c;
      return '<tr'+(c===selected?' class="ht-picked"':'')+'><td>'+(i+1)+'</td><td><button class="ht-tap" type="button" data-heat-team="'+c+'" aria-label="Inspect '+html(named(c))+'"><b>'+html(named(c))+'</b><span>'+c+'</span></button></td>'+
        '<td>'+pct(q.heat)+mark(q)+'</td><td><strong>'+avg(q.goals)+'</strong>'+change(q.dg,q.earlier)+'</td>'+
        '<td><strong class="ht-chance">'+avg(q.x)+'</strong>'+change(q.dx,q.earlier)+'</td>'+
        '<td class="'+colour(q.gap)+'"><strong>'+balance(q.gap)+'</strong></td>'+
        '<td>'+avg(q.xf)+'</td><td>'+avg(q.xa)+'</td><td>'+avg(q.hf)+'</td><td>'+avg(q.ha)+'</td><td>'+coverage(q)+'</td></tr>';
    }).join('');
  }
  function initQuality(){
    const select=get('heatQualitySort');
    for(const [key,,label] of qualityOrders){
      select.add(new Option(label+' ↓',key+'-desc'));
      select.add(new Option(label+' ↑',key+'-asc'));
    }
    select.add(new Option('Team name','name-asc'));
    select.onchange=qualityRows;
    get('heatQualityHead').innerHTML='<th>#</th><th>Team</th>'+qualityColumns.map(([key,,label])=>
      '<th><button type="button" data-ht-quality="'+key+'" title="Sort by '+label+'"></button></th>').join('');
    get('heatShowResults').onclick=()=>switchView(false);
    get('heatShowQuality').onclick=()=>{switchView(true);qualityRows()};
    get('heatQualityHead').onclick=e=>{
      const key=e.target.closest('button')?.dataset.htQuality;
      if(!key)return;
      select.value=key+(select.value===key+'-desc'?'-asc':'-desc');qualityRows();
    };
  }

  function setDefaults(){
    switchView(false);get('heatQualitySort').value='x-desc';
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
    qualityRows();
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
    const samples=[[player?starterName+' · recent':currentLabel,now],[player?starterName+' · earlier':'Earlier this season',old]];
    if(player)samples.push(['Other starters · recent',split.otherRecent],['Other starters · earlier',split.otherEarlier]);
    get('heatQualityDetail').innerHTML=qualitySplit(c,samples);
    const recentIds=new Set(r.recent.games.map(g=>g.id));
    get('heatLog').innerHTML=r.season.games.filter(isChosen).reverse().map(g=>{
      const home=g.home===c,over=hit(g),goalie=H.starter(g,c);
      const xg=pairValid(g)?avg(g.xg[home?'home':'away'].x)+'–'+avg(g.xg[home?'away':'home'].x):'—';
      const inspect=g.xg?.log?.length?'<button type="button" class="ht-tap" data-shots="'+html(g.id)+'" aria-label="Inspect shots for '+g.date+'">'+xg+'</button>':xg;
      return '<tr><td><button type="button" class="ht-tap" data-split="'+g.date+'" aria-label="Compare from '+g.date+'">'+label(g.date)+'</button></td><td>'+(home?'vs '+g.away:'@ '+g.home)+'</td><td>'+goal(g,c)+'–'+(home?g.ap1:g.hp1)+'</td><td>'+inspect+'</td><td class="'+(over?'ht-hot':'ht-cold')+'">'+(over?'Hit':'Miss')+'</td><td>'+html(goalie?.name||'Unknown')+'</td><td>'+(recentIds.has(g.id)?'Recent':'Earlier')+'</td></tr>';
    }).join('')||'<tr><td colspan="7">No games match these filters.</td></tr>';
    get('heatLog').parentElement.parentElement.scrollTop=0;
  }
  function inspectShots(id){
    const g=list.find(r=>r.code===selected)?.season.games.find(g=>g.id===id);
    if(!g?.xg?.log?.length)return;
    get('shotTitle').textContent=g.away+' at '+g.home+' · '+g.date;
    get('shotContext').textContent='First period · Score '+g.ap1+'–'+g.hp1+' · xG '+avg(g.xg.away.x)+'–'+avg(g.xg.home.x)+' · '+g.xg.log.length+' unblocked attempts in order';
    get('shotList').innerHTML=g.xg.log.map(([home,d,a,type,adv,flags,out,p,against],i)=>{
      const info=[(flags&1?'rebound':''),(flags&2?'rush':''),(flags&4?'turnover':''),adv>0?'+'+adv+' skater':adv<0?adv+' skater':''].filter(Boolean);
      return '<tr><td>'+(i+1)+'</td><td>'+(home?g.home:g.away)+'</td><td>'+html(type)+(info.length?'<small>'+info.join(' · ')+'</small>':'')+'</td><td>'+(d<0?'—':d)+'</td><td>'+(a<0?'—':a+'°')+'</td><td><span class="ht-meter"><i style="width:'+(p/100)+'%;background:'+(flags&8?'#ffb27d':'#6de2be')+'"></i></span>'+pct(p/10000)+'</td><td class="'+(out===2?'ht-hot':'')+'">'+['Miss','Save','Goal'][out]+'</td><td>'+(against==null?'—':pct(against/10000))+'</td></tr>';
    }).join('');
    get('heatShots').showModal();get('shotList').closest('.tablewrap').scrollTop=0;
  }
  function refreshHeat(){
    const o=opts(),custom=get('heatWindow').value==='since';
    get('heatSinceLabel').hidden=!custom;
    get('heatSince').max=boardPreviousDay(o.before);
    const badBefore=!o.before||!get('heatBefore').validity.valid;
    const badSince=custom&&(!o.since||!get('heatSince').validity.valid||o.since>=o.before);
    if(badBefore||badSince){
      get('heatStatus').textContent=badBefore?'Choose a cutoff on or after the season opener.':'Choose a start date before the cutoff, from September 29, 2026 onward.';
      list=[];get('heatDetail').hidden=true;get('heatLeaders').replaceChildren();get('heatRows').replaceChildren();get('heatQualityRows').replaceChildren();get('heatMatrix').replaceChildren();return;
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
    initQuality();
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
      if(b.dataset.shots)inspectShots(b.dataset.shots);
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
    const qualityLink=location.hash.match(/^#heat\/quality(?:\/([a-z]{3}))?$/i);
    if(qualityLink){
      show((qualityLink[1]||'').toUpperCase(),beforeToday());
      switchView(true);qualityRows();return;
    }
    const link=location.hash.match(/^#heat(?:[\/](\w{3}))?$/i);
    if(link)show((link[1]||'').toUpperCase(),beforeToday());
  }
  return {init,chip,matchup,refresh:refreshHeat,openLink};
})();
