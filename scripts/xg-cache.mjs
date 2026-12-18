/** Retrieve final first periods once. Preserve exact supporting events off the public page. */
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
import {extract} from './xg-events.mjs';
const years=[2026,2023,2024,2025];
const endpoint=process.env.FIRST_TWENTY_API||'https://api-web.nhle.com/v1';
const dir='data/quality';
export const parts=y=>[1,2,3,4].map(i=>dir+'/'+y+'-'+i+'.ndjson');
const matches=(r,g)=>!g||['date','home','away','hp1','ap1'].every(k=>g[k]===r[k]);
export function readSeason(y){
 const rows=[];
 for(const file of parts(y)){
  if(!fs.existsSync(file))continue;
  for(const line of fs.readFileSync(file,'utf8').split('\n'))if(line){
   const row=JSON.parse(line);
   if(!String(row.id).startsWith(y+'02')||!Array.isArray(row.shots)||!row.shots.every(s=>s.length===12))throw Error('Invalid shot cache '+row.id);
   rows.push(row);
  }
 }
 if(new Set(rows.map(r=>r.id)).size!==rows.length)throw Error('Repeated game in shot cache '+y);
 return rows;
}
export function archive(y,rows){
 fs.mkdirSync(dir,{recursive:true});
 for(const [i,file] of parts(y).entries()){
  const batch=rows.filter(r=>Math.min(3,Math.floor((Number(String(r.id).slice(-4))-1)/328))===i).sort((a,b)=>String(a.id).localeCompare(String(b.id)));
  if(!batch.length&&!fs.existsSync(file))continue;
  const text=batch.map(r=>JSON.stringify(r)+'\n').join('');
  if(fs.existsSync(file)&&fs.readFileSync(file,'utf8')===text)continue;
  fs.writeFileSync(file+'.new',text);fs.renameSync(file+'.new',file);
 }
}
function starterPair(row,box){
 const season=String(row.id).slice(0,4);
 if(String(box?.id)!==row.id||String(box.season)!==season+(Number(season)+1)||box.gameType!==2||
 !['FINAL','OFF','OVER'].includes(box.gameState)||box.gameDate!==row.date)return null;
 const starters={};
 for(const side of ['home','away']){
   if(box[side+'Team']?.abbrev!==row[side])return null;
   const p=box.playerByGameStats?.[side+'Team']?.goalies?.filter(g=>g.starter===true);
   if(p?.length!==1||!Number.isSafeInteger(p[0].playerId))return null;
   starters[side]={id:p[0].playerId,name:p[0].name?.default||''};
 }
 return starters.away.id!==starters.home.id?starters:null;
}
export async function collect({fetchFeed=fetch,budget=900000}={}){
 const deadline=Date.now()+budget;let stop='',fails=0;
 for(const y of years){
  const path='data/games-'+y+(y+1)+'.json';
  const games=y>=2025?JSON.parse(fs.readFileSync(path)).games:[];
  const source=new Map(games.filter(g=>g.gameId).map(g=>[String(g.gameId),g]));
  const ids=games.length?[...source.keys()]:Array.from({length:1312},(_,i)=>y+'02'+String(i+1).padStart(4,'0'));
  const rows=new Map(readSeason(y).filter(r=>ids.includes(r.id)&&matches(r,source.get(r.id))).map(r=>[r.id,r]));
  const wantBox=y===2024||y===2025;
  const queue=ids.filter(id=>!rows.has(id)||(wantBox&&!rows.get(id).starters)).reverse();
  const pending=queue.length,why={},examples=[];
  function skip(reason,id){
   why[reason]=(why[reason]||0)+1;
   if(examples.length<5)examples.push([id,reason]);
  }
  async function pull(id,kind){
   for(let attempt=0;attempt<2;attempt++){
    if(stop||Date.now()>deadline){stop=stop||'budget';return null}
    try{
     const r=await fetchFeed(endpoint+'/gamecenter/'+id+'/'+kind,{headers:{accept:'application/json','user-agent':'FirstTwentyShotQuality/1.0'},signal:AbortSignal.timeout(10000)});
     if(r.status===429){stop='rate limited';return null}
     if(!r.ok){if(r.status<500){skip('HTTP '+r.status,id);return null}throw Error('service')}
     const json=await r.json();fails=0;return json;
    }catch{
     if(++fails>=8)stop='source unavailable';
     if(attempt===0&&!stop)await new Promise(resolve=>setTimeout(resolve,500));
    }
   }
   skip('unavailable',id);return null;
  }
  async function worker(){
   while(queue.length&&!stop){
    const id=queue.shift();
    let row=rows.get(id);
    if(!row){
     const feed=await pull(id,'play-by-play');
     if(!feed)continue;
     let result;
     try{result=extract(feed,id,source.get(id)||null)}catch{skip('invalid game payload',id);continue}
     row=result.row;
     if(!row||!matches(row,source.get(id))){skip(result.reason||'mismatch',id);continue}
     row.id=String(row.id);rows.set(id,row);
    }
    if(wantBox&&!row.starters){
     const box=await pull(id,'boxscore');
     if(box){const pair=starterPair(row,box);if(pair)row.starters=pair;else skip('no starter pair',id)}
    }
   }
  }
  await Promise.all(Array.from({length:3},worker));
  const values=[...rows.values()];
  archive(y,values);
  const shots=values.flatMap(r=>r.shots);
  console.log('xG archive',y,JSON.stringify({games:rows.size,expected:ids.length,pending,deferred:queue.length,starters:values.filter(r=>r.starters).length,shots:shots.length,missingXY:shots.filter(s=>s[2]<0).length,why,examples,stop}));
 }
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)await collect();
