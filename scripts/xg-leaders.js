const QualityLeaders=(()=>{
  const get=id=>document.getElementById('ql'+id);
  const html=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const fold=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
  const num=n=>n==null?'—':n.toFixed(2);
  const pct=n=>n==null?'—':(100*n).toFixed(1)+'%';
  const signed=n=>n==null?'—':(n>=.005?'+':n<=-.005?'−':'')+num(Math.abs(n));
  const badge=v=>v==null?'—':'<span class="ql-grade ql-'+v+'">'+v+'</span>';
  const change=v=>'<span class="'+(v>=.005?'ql-positive':v<=-.005?'ql-negative':'')+'">'+signed(v)+'</span>';
  const teamName=r=>'<a href="#heat/quality/'+r.code+'" aria-label="Open '+html(r.name)+' Heat index"><span class="ql-name">'+html(r.name)+'</span><span class="ql-code">'+r.code+'</span></a>';
  const goalieName=r=>html(r.name)+'<span class="ql-club">'+html(r.codes.join(' · '))+'</span>';
  const columns={
    teams:[
      ['name','Team',teamName,true],['n','GP',r=>r.n+(r.n<5?'†':'')],
      ['xf','xG for'],['xa','xG against',null,true],['gf','Goals for'],['ga','Goals against',null,true],
      ['diff','Goals − xG',r=>change(r.diff)],['hf','HD for'],['ha','HD against',null,true],
      ['attack','Attack',r=>badge(r.attack),true],['defence','Defence',r=>badge(r.defence),true]
    ],
    goalies:[
      ['name','Goalie',goalieName,true],['n','Starts',r=>r.n+(r.n<5||r.sa<50?'†':'')],
      ['sa','Shots',r=>r.sa],['gsax','GSAx',r=>change(r.gsax)],['rate','GSAx / start',r=>change(r.rate)],
      ['sv','SV%',r=>pct(r.sv)],['xsv','xSV%',r=>pct(r.xsv)],
      ['hd','HD saves',r=>r.hd?(r.hd-r.hdga)+' / '+r.hd:'—'],
      ['hdsv','HD SV%',r=>pct(r.hdsv)+(r.hd&&r.hd<10?'†':'')],['grade','Grade',r=>badge(r.grade),true]
    ]
  };
  let view='teams',data=[],order;
  const defaults=()=>({teams:{key:'xf',asc:false},goalies:{key:'gsax',asc:false}});
  function tableHeader(){
    get('Headers').innerHTML=columns[view].map(([key,label])=>
      '<th scope="col"><button type="button" data-ql="'+key+'">'+label+'</button></th>').join('');
  }
  function display(){
    const {asc,key}=order[view],filter=fold(get('Find').value),min=view==='goalies'?+get('Min').value:0;
    const rows=data.filter(r=>(!min||r.sa>=min)&&(!filter||r.find.includes(filter)));
    rows.sort((a,b)=>{
      const x=a[key],y=b[key];
      if(x==null||y==null)return x==null&&y==null?a.name.localeCompare(b.name):x==null?1:-1;
      const diff=typeof x==='number'?x-y:x.localeCompare(y);
      return (asc?diff:-diff)||b.n-a.n||a.name.localeCompare(b.name);
    });
    for(const [i,[k,label]] of columns[view].entries()){
      const th=get('Headers').children[i],btn=th.firstElementChild;
      if(k===key)th.setAttribute('aria-sort',asc?'ascending':'descending');
      else th.removeAttribute('aria-sort');
      btn.setAttribute('aria-label','Sort by '+label);
      btn.textContent=label+(k===key?(asc?' ↑':' ↓'):' ↕');
    }
    get('Total').textContent=rows.length+' of '+data.length+' '+view;
    get('Rows').innerHTML=rows.map(r=>'<tr>'+columns[view].map(([k,,render])=>
      '<td'+(key===k?' class="ql-selected"':'')+'>'+(render?render(r):num(r[k]))+'</td>').join('')+'</tr>').join('')||
      '<tr><td colspan="'+columns[view].length+'">'+(data.length?'No matches. Try a different filter.':'No verified data in this selection.')+'</td></tr>';
    get('Rows').closest('.tablewrap').scrollTop=0;
  }
  function summary(){
    const goalie=view==='goalies';
    const leaders=data.filter(r=>goalie?r.sa>=50&&r.n>=5:r.n>=5);
    const cards=goalie?[
      ['Most saved above expected','gsax',signed,'goals'],
      ['Best per start','rate',signed,'GSAx / start'],
      ['Highest save rate','sv',pct,'SV%']
    ]:[
      ['Most chances by xG','xf',num,'xG / 1P'],
      ['Lowest xG allowed','xa',num,'xG / 1P',true],
      ['Most high-danger chances','hf',num,'HD / 1P']
    ];
    get('Summary').innerHTML=leaders.length?cards.map(([heading,k,format,unit,low])=>{
      const best=(low?Math.min:Math.max)(...leaders.map(r=>r[k]));
      const ties=leaders.filter(r=>Math.abs(r[k]-best)<1e-10);
      const names=ties.slice(0,2).map(r=>goalie?r.name:r.code).join(' · ')+(ties.length>2?' +'+(ties.length-2):'');
      return '<div class="ql-card"><div class="label">'+heading+'</div><strong>'+html(names)+'</strong><span class="note"><b>'+format(best)+'</b>'+unit+'</span></div>';
    }).join(''):'';
  }
  function refresh(next){
    if(next==='goalies'||next==='teams'){
      if(next!==view)get('Find').value='';
      view=next;
    }
    const goalie=view==='goalies',venue=get('Venue').value,before=get('Before').value;
    for(const [id,isOn] of [['Teams',!goalie],['Goalies',goalie]]){
      get(id).classList.toggle('on',isOn);get(id).setAttribute('aria-pressed',String(isOn));
    }
    get('Sample').hidden=!goalie;
    get('SearchLabel').textContent=goalie?'Find a goalie or team':'Find a team';
    get('Title').textContent=goalie?'Starting goalie rankings':'Team rankings';
    get('Intro').textContent=goalie?'See how many goals each starter prevented relative to the shots he faced. Positive GSAx means more saves than expected.':'Compare how many dangerous chances each team creates and allows with how often those chances become goals.';
    get('Guide').textContent=goalie?'Totals cover first periods started. Select a heading to sort. HD saves shows saves / shots and sorts by shots faced.':'All rates are per first period. Select a heading to sort, or a team to open its Heat index.';
    get('Foot').textContent=goalie?'† Fewer than five starts, 50 shots or ten high-danger shots for HD SV%. The league leaders above require five starts and 50 shots. Search matches any club a goalie started for. His totals span all clubs at the selected venue.':'† Fewer than five games. The league leaders above require five games. Only games with verified shot quality count toward these rates.';
    tableHeader();
    const ok=before&&get('Before').validity.valid;
    const games=ok?seasonGames().filter(g=>g.date>= '2026-09-29'&&g.date<'2027-07-01'&&g.date<before&&
      (g.gameId==null||/^202602\d{4}$/.test(String(g.gameId)))&&TEAM_CODES.includes(g.home)&&TEAM_CODES.includes(g.away)):[];
    // Keep the opposing shots and goals for each game. For venue-only goalie
    // splits, remove just the opposing starter identity from the working copy.
    const slice=goalie&&venue!=='all'?games.map(g=>({...g,starters:{[venue]:g.starters?.[venue]}})):games;
    const state=XGModel.history(slice,before);
    const qualityGames=[...state.clubs.values()].reduce((sum,c)=>sum+c.home.covered,0);
    const through=state.rows.filter(g=>g.xg?.home&&g.xg?.away).at(-1)?.date;
    const scoped=[...state.players.values()].reduce((sum,p)=>sum+p.n,0);
    const possible=state.rows.length*(venue==='all'?2:1);
    data=[];
    if(goalie){
      for(const p of state.players.values()){
        if(!p.n)continue;
        const codes=[...p.teams.keys()].sort(),name=p.name||'Unknown goalie';
        data.push({name,codes,find:fold([name,...codes,...codes.map(named)].join(' ')),
          n:p.n,sa:p.sa,gsax:p.gsax,rate:p.gsax/p.n,sv:p.sv,xsv:p.expectedSv,
          hd:p.hd,hdga:p.hdga,hdsv:p.hd?1-p.hdga/p.hd:null,grade:p.grade});
      }
    }else{
      for(const [code,club] of state.clubs){
        const t=club[venue],n=t.covered,name=named(code);
        if(!n)continue;
        data.push({code,name,find:fold(code+' '+name),n,xf:t.xf/n,xa:t.xa/n,
          gf:(t.xf+t.finish)/n,ga:(t.xa+t.allowed)/n,diff:t.finish/n,hf:t.hf/n,ha:t.ha/n});
      }
      // The venue filters need their own qualifying peers. Mid-ranks give tied
      // clubs identical grades and follow the matchup panel's quintile rule.
      const peers=data.filter(r=>r.n>=5);
      for(const r of peers)if(peers.length>=5){
        for(const [k,label,sign] of [['xf','attack',1],['xa','defence',-1]]){
          let rank=0;
          for(const p of peers)rank+=Math.abs(r[k]-p[k])<1e-10?.5:sign*(r[k]-p[k])>0?1:0;
          r[label]='FDCBA'[Math.floor(5*rank/peers.length)];
        }
      }
    }
    get('Coverage').textContent=!ok?'Choose a valid cutoff from the season opener through today.':
      (through?'Shot quality through '+through+' · ':'')+qualityGames+' of '+state.rows.length+' games covered'+
      (goalie?' · '+scoped+' of '+possible+' starts covered':'')+'.';
    summary();display();
  }
  function reset(){
    order=defaults();
    const today=localDateMontreal();
    get('Before').max=today;get('Before').value=today;
    get('Venue').value='all';get('Min').value='0';get('Find').value='';
  }
  function init(){
    reset();
    get('Teams').onclick=()=>refresh('teams');get('Goalies').onclick=()=>refresh('goalies');
    get('Reset').onclick=()=>{reset();refresh()};
    get('Before').onchange=get('Venue').onchange=()=>refresh();
    get('Find').oninput=get('Min').onchange=display;
    get('Headers').onclick=e=>{
      const key=e.target.closest('button')?.dataset.ql;
      if(!key)return;
      const sort=order[view];
      sort.asc=sort.key===key?!sort.asc:!!columns[view].find(c=>c[0]===key)[3];
      sort.key=key;display();
    };
    get('Rows').onclick=e=>{
      const a=e.target.closest('a');
      if(a&&a.hash===location.hash&&typeof HeatView!=='undefined'){
        e.preventDefault();HeatView.openLink();
      }
    };
  }
  return {init,refresh};
})();
