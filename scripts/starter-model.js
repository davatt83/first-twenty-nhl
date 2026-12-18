/* First-period starter scenarios. The reference engine stays independent. */
const StarterModel = (() => {
  const priorShots = 200, priorGames = 8;
  const positions = ['away','home'];
  const other = side=>side==='home'?'away':'home';
  const over = n=>1-Math.exp(-n)*(1+n);
  const valid = g => g.date>='2026-09-29' && g.date<'2027-07-01' &&
    (g.gameId==null || /^202602\d{4}$/.test(String(g.gameId))) &&
    (g.gameType==null || Number(g.gameType)===2) && g.home!==g.away &&
    [g.hp1,g.ap1].every(n=>Number.isInteger(n)&&n>=0&&n<=20);
  const starter = (g,side)=>{
    const p=g.starters?.[side];
    return Number.isSafeInteger(p?.id)&&p.id>0&&typeof p.name==='string'&&p.name.trim()?p:null;
  };
  function history(games,before){
    const rows=games.filter(g=>valid(g)&&g.date<before);
    const players=new Map(), clubs=new Map();
    let sa=0,ga=0,starts=0;
    const goals={away:0,home:0};
    for(const g of rows){
      goals.away+=g.ap1;goals.home+=g.hp1;
      for(const side of positions){
        const team=g[side], k=team+'-'+side, p=starter(g,side);
        if(!clubs.has(k))clubs.set(k,{games:0,gf:0,covered:0,sa:0,shares:new Map()});
        const club=clubs.get(k);club.games++;club.gf+=side==='home'?g.hp1:g.ap1;
        if(!p)continue;
        if(!players.has(p.id))players.set(p.id,{id:p.id,name:p.name,n:0,teams:new Map(),sa:0,ga:0,covered:0});
        const player=players.get(p.id);
        player.n++;
        player.teams.set(team,(player.teams.get(team)||0)+1);
        const x=g.goalieShots?.[side];
        if(x?.id!==p.id||!Number.isSafeInteger(x.sa)||!Number.isSafeInteger(x.ga)||
          x.ga<0||x.sa<x.ga||x.ga>(side==='home'?g.ap1:g.hp1))continue;
        player.sa+=x.sa;player.ga+=x.ga;player.covered++;
        sa+=x.sa;ga+=x.ga;starts++;
        club.covered++;club.sa+=x.sa;
        club.shares.set(p.id,(club.shares.get(p.id)||0)+x.sa);
      }
    }
    const league={rate:sa?ga/sa:null,volume:starts?sa/starts:null,starts,sa,
      away:rows.length?goals.away/rows.length:null,home:rows.length?goals.home/rows.length:null};
    for(const p of players.values()){
      p.save=p.sa?1-p.ga/p.sa:null;
      p.adjusted=p.sa?(p.ga+priorShots*league.rate)/(p.sa+priorShots):null;
    }
    return {rows,players,clubs,league,before};
  }
  // Replace the save-rate component already present in the defending team's
  // venue rate. Only the opposing team's goal mean can change.
  function effect(state,team,venue,id){
    const p=state.players.get(id),club=state.clubs.get(team+'-'+venue);
    if(!p?.sa||!club?.sa)return {delta:0,applicable:false,player:p};
    let mix=0;
    for(const [pid,n] of club.shares)if(n)mix+=n/club.sa*state.players.get(pid).adjusted;
    const workload=(club.sa+priorGames*state.league.volume)/(club.covered+priorGames);
    const delta=.5*workload*(p.adjusted-mix);
    return {player:p,applicable:true,delta:Math.abs(delta)<1e-12?0:delta,mix,workload};
  }
  function predict(state,teams,away,home,picks={}){
    if(picks.home&&picks.home===picks.away)throw Error('Choose two different goalies');
    const ref=FirstTwentyEngine.predict({home,away,mode:'current',teams,current:state.rows});
    const out={};
    for(const side of positions){
      const name=side==='home'?home:away,opp=side==='home'?away:home;
      const attack=side==='home'?ref.h:ref.a,defence=side==='home'?ref.a:ref.h;
      const base=(attack.gf/attack.n+defence.ga/defence.n)/2;
      const goalie=effect(state,opp,other(side),picks[other(side)]);
      const mean=Math.max(0,base+goalie.delta);
      const venue=state.clubs.get(name+'-'+side),n=venue?.games||0;
      const gf=n?venue.gf/n:null;
      out[side]={name,opp,mean,base,delta:mean-base,goalie,n,gf,score:1-Math.exp(-mean),league:state.league[side]};
    }
    const total=out.away.mean+out.home.mean;
    return {...out,total,p:over(total),base:ref.lambda,baseP:ref.p};
  }
  // Use the realized starter identities as hypothetical lineup inputs only.
  // The day's shots and results never enter that day's reference or adjustment.
  function walkForward(games,teams){
    const ordered=games.filter(valid).sort((a,b)=>a.date.localeCompare(b.date));
    const totals=()=>({n:0,baseBrier:0,brier:0,baseMae:0,mae:0});
    const all=totals(),both=totals();
    let state,changed=0;
    for(const g of ordered){
      if(!state||state.before!==g.date)state=history(ordered,g.date);
      const picks={home:starter(g,'home')?.id,away:starter(g,'away')?.id};
      const m=predict(state,teams,g.away,g.home,picks);
      const y=Number(g.ap1+g.hp1>=2);
      const covered=m.away.goalie.applicable&&m.home.goalie.applicable;
      if(Math.abs(m.p-m.baseP)>1e-10)changed++;
      for(const metrics of covered?[all,both]:[all]){
        metrics.n++;metrics.baseBrier+=(m.baseP-y)**2;metrics.brier+=(m.p-y)**2;
        metrics.baseMae+=(Math.abs(m.away.base-g.ap1)+Math.abs(m.home.base-g.hp1))/2;
        metrics.mae+=(Math.abs(m.away.mean-g.ap1)+Math.abs(m.home.mean-g.hp1))/2;
      }
    }
    for(const o of [all,both]) for(const key of ['baseBrier','brier','baseMae','mae'])
      o[key]=o.n?o[key]/o.n:null;
    return {all,both,changed};
  }
  return {history,predict,walkForward,priorShots};
})();
