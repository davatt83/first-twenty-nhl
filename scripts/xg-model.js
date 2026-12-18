/* One season per call. The xG values on that season must be scored by models
   frozen before opening day. No browser state, roster lookup or external I/O. */
const XGModel=(()=>{
  const keys=['base','starter','quality','recent','full'];
  const sides=['away','home'], other=s=>s==='home'?'away':'home';
  const over=t=>1-Math.exp(-t)*(1+t);
  const validId=id=>Number.isSafeInteger(id)&&id>0;
  const count=x=>Number.isInteger(x)&&x>=0;
  const validX=x=>x&&Number.isFinite(x.x)&&x.x>=0&&count(x.n)&&x.x<=x.n+.0001&&count(x.hd)&&x.hd<=x.n;
  const complete=g=>!!(validX(g.xg?.home)&&validX(g.xg?.away));
  const shotStats=(x,id,goals)=>x?.id===id&&count(x.sa)&&count(x.ga)&&x.ga<=x.sa&&x.ga<=goals;
  function ordered(games,before){
    return games.filter(g=>g&&g.date<before&&g.away&&g.home&&g.away!==g.home&&
      count(g.ap1)&&count(g.hp1)&&(g.gameType==null||Number(g.gameType)===2))
      .sort((a,b)=>a.date.localeCompare(b.date)||String(a.id).localeCompare(String(b.id)));
  }
  const shots=()=>({sa:0,ga:0,n:0,shares:new Map()});
  const totals=()=>({n:0,covered:0,gf:0,ga:0,xf:0,xa:0,hf:0,ha:0,finish:0,allowed:0});
  const venue=()=>({...totals(),raw:shots(),quality:shots()});
  const team=()=>({all:totals(),home:venue(),away:venue(),recent:totals(),queue:[],grades:{}});
  const blank=()=>({rows:[],clubs:new Map(),players:new Map(),league:{raw:shots(),quality:shots()}});
  function addStats(s,entry,sign=1){
    for(const k in entry)s[k]+=entry[k]*sign;
  }
  function addShots(s,x){
    s.sa+=x.sa;s.ga+=x.ga;s.n++;
    s.shares.set(x.id,(s.shares.get(x.id)||0)+x.sa);
  }
  function ingest(state,g){
    state.rows.push(g);
    const paired=complete(g);
    for(const side of sides){
      const t=g[side],opp=other(side),gf=side==='home'?g.hp1:g.ap1,ga=side==='home'?g.ap1:g.hp1;
      if(!state.clubs.has(t))state.clubs.set(t,team());
      const club=state.clubs.get(t),v=club[side];
      const e={n:1,gf,ga};
      if(paired){
        const a=g.xg[side],b=g.xg[opp];
        Object.assign(e,{covered:1,xf:a.x,xa:b.x,hf:a.hd,ha:b.hd,finish:gf-a.x,allowed:ga-b.x});
      }
      for(const stats of [club.all,club.recent,v])addStats(stats,e);
      club.queue.push(e);
      if(club.queue.length>10)addStats(club.recent,club.queue.shift(),-1);

      const starter=g.starters?.[side],id=starter?.id;
      if(!validId(id))continue;
      if(!state.players.has(id))state.players.set(id,{id,name:starter.name,starts:0,n:0,sa:0,ga:0,
        x:0,hd:0,hdga:0,hdx:0,raw:shots(),grade:null,teams:new Map()});
      const p=state.players.get(id);p.starts++;p.teams.set(t,(p.teams.get(t)||0)+1);
      const q=paired&&g.xg[side].goalie,raw=g.goalieShots?.[side]||q;
      if(shotStats(raw,id,ga)){
        for(const s of [p.raw,v.raw,state.league.raw])addShots(s,raw);
      }
      if(!shotStats(q,id,ga)||!Number.isFinite(q.x)||q.x<0||q.x>q.sa+.0001||
         !count(q.hd)||q.hd>q.sa||!count(q.hdga)||q.hdga>q.hd||q.hdga>q.ga||
         !Number.isFinite(q.hdx)||q.hdx<0||q.hdx>q.hd+.0001||
         (raw&&(raw.id!==q.id||raw.sa!==q.sa||raw.ga!==q.ga)))continue;
      for(const s of [v.quality,state.league.quality])addShots(s,q);
      p.n++;
      for(const k of ['sa','ga','x','hd','hdga','hdx'])p[k]+=q[k];
    }
  }
  function preparation(state){
    const lg=state.league;
    const rate=lg.raw.sa?lg.raw.ga/lg.raw.sa:0;
    for(const p of state.players.values()){
      p.raw.rate=(p.raw.ga+200*rate)/(p.raw.sa+200);
      p.gsax=p.x-p.ga;
      p.rate=p.gsax/(p.sa+200);
      p.sv=p.sa?1-p.ga/p.sa:null;p.expectedSv=p.sa?1-p.x/p.sa:null;
    }
    for(const club of state.clubs.values()){
      const r=club.recent,a=club.all;
      const diff=k=>r.covered>=5&&a.covered-r.covered>=5?r[k]/r.covered-a[k]/a.covered:0;
      for(const side of sides){
        const v=club[side],den=v.n+8;
        v.attack=(v.gf+8*.85)/den;v.concede=(v.ga+8*.85)/den;
        v.xAttack=v.attack-.5*v.finish/den;
        v.xConcede=v.concede-.5*v.allowed/den;
        v.rAttack=v.xAttack+.25*diff('xf');
        v.rConcede=v.xConcede+.25*diff('xa');
        for(const key of ['raw','quality']){
          const s=v[key],pool=lg[key];
          s.workload=pool.n?(s.sa+8*pool.sa/pool.n)/(s.n+8):0;
          s.mix=0;
          if(s.sa)for(const [id,n] of s.shares){
            const p=state.players.get(id);
            s.mix+=n/s.sa*(key==='raw'?p.raw.rate:p.rate);
          }
        }
      }
    }
  }
  // Mid-rank percentiles give all ties the same grade, including a neutral
  // C when all teams have identical numbers. High grades are always better.
  function percentile(value,peers){
    if(!Number.isFinite(value)||peers.length<5)return null;
    let rank=0;
    for(const x of peers)rank+=Math.abs(x-value)<1e-10?.5:x<value?1:0;
    return 100*rank/peers.length;
  }
  function letter(p){return p===null?null:p>=80?'A':p>=60?'B':p>=40?'C':p>=20?'D':'F'}
  function grade(state){
    const clubs=[...state.clubs.values()];
    const metrics={attack:['all','xf',1],recent:['recent','xf',1],defence:['all','xa',-1],
      dangerFor:['all','hf',1],dangerAgainst:['all','ha',-1],finishing:['all','finish',1]};
    for(const [key,[span,k,sign]] of Object.entries(metrics)){
      const value=c=>c[span].covered>=5?sign*c[span][k]/c[span].covered:null;
      const peers=clubs.map(value).filter(Number.isFinite);
      for(const c of clubs)c.grades[key]=letter(percentile(value(c),peers));
    }
    const players=[...state.players.values()].filter(p=>p.sa>=50),rates=players.map(p=>p.rate);
    for(const p of players)p.grade=letter(percentile(p.rate,rates));
    state.peers={home:[],away:[]};
    for(const side of sides){
      for(const a of clubs)if(a[side].covered>=5){
        for(const d of clubs)if(a!==d&&d[other(side)].covered>=5)
          state.peers[side].push(Math.max(0,(a[side].rAttack+d[other(side)].rConcede)/2));
      }
    }
  }
  function history(games,before='9999-12-31'){
    const state=blank();state.before=before;
    for(const g of ordered(games,before))ingest(state,g);
    preparation(state);grade(state);
    return state;
  }
  function predict(state,away,home,picks={}){
    if(!away||!home||away===home)throw Error('Choose two different teams');
    if(picks.home&&picks.home===picks.away)throw Error('Choose two different goalies');
    const out={};
    for(const side of sides){
      const code=side==='home'?home:away,opp=side==='home'?away:home,vs=other(side);
      const club=state.clubs.get(code),a=club?.[side],d=state.clubs.get(opp)?.[vs];
      const p=state.players.get(picks[vs]);
      const base=((a?.attack??.85)+(d?.concede??.85))/2;
      const quality=((a?.xAttack??.85)+(d?.xConcede??.85))/2;
      const recent=Math.max(0,((a?.rAttack??.85)+(d?.rConcede??.85))/2);
      const rawUsed=!!(p?.raw.sa&&d?.raw.sa);
      const starter=rawUsed?Math.max(0,base+.5*d.raw.workload*(p.raw.rate-d.raw.mix)):base;
      const used=!!(p?.sa&&d?.quality.sa);
      // The actual-goals share includes the existing goalie mix. The xG
      // share has league-neutral goaltending. Replace only the retained mix.
      const retained=used?1-.5*d.covered/d.n:0;
      const full=used?Math.max(0,recent+.5*d.quality.workload*(retained*d.quality.mix-p.rate)):recent;
      const rank=state.peers&&a?.covered>=5&&d?.covered>=5?percentile(full,state.peers[side]):null;
      const grades={...club?.grades,goalie:state.players.get(picks[side])?.grade??null,matchup:letter(rank)};
      out[side]={base,starter,quality,recent,full,delta:full-recent,used,rawUsed,grades,percentile:rank};
    }
    for(const key of keys)out[key+'P']=over(out.away[key]+out.home[key]);
    return out;
  }
  function walkForward(games,byDate){
    const state=blank(),res={n:0,both:0,changed:0};
    for(const key of keys)res[key]={mae:0,brier:0};
    const rows=ordered(games,'9999-12-31');
    // Freeze the whole slate. New outcomes enter only after every forecast
    // on this date has been scored, including games in earlier time zones.
    for(let i=0;i<rows.length;){
      let j=i;preparation(state);
      while(j<rows.length&&rows[j].date===rows[i].date){
        const g=rows[j++],picks={home:g.starters?.home?.id,away:g.starters?.away?.id};
        const m=predict(state,g.away,g.home,picks),y=Number(g.ap1+g.hp1>=2);
        const loss=k=>(m[k+'P']-y)**2;
        res.n++;
        if(m.home.used&&m.away.used)res.both++;
        if(Math.abs(m.fullP-m.baseP)>1e-10)res.changed++;
        for(const k of keys){
          res[k].brier+=loss(k);
          res[k].mae+=(Math.abs(m.home[k]-g.hp1)+Math.abs(m.away[k]-g.ap1))/2;
        }
        if(byDate)byDate.push({date:g.date,baseLoss:loss('base'),fullLoss:loss('full'),starterLoss:loss('starter')});
      }
      while(i<j)ingest(state,rows[i++]);
    }
    for(const key of keys)for(const metric of ['mae','brier'])
      res[key][metric]=res.n?res[key][metric]/res.n:null;
    return res;
  }
  return {history,predict,walkForward};
})();
