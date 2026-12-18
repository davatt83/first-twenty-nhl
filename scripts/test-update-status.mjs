/** Exercise updater outcomes against an isolated local NHL fixture server. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const updater=fileURLToPath(new URL('./update.mjs',import.meta.url));
const originalGame={id:'2026-12-10_MTL_TOR',gameId:'2026020001',date:'2026-12-10',away:'MTL',home:'TOR',hp1:1,ap1:0,source:'nhl-official'};
originalGame.starters={away:{id:101,name:'Away fixture'},home:{id:102,name:'Home fixture'}};
const originalFiles={
 'data/games-20262027.json':JSON.stringify({season:'20262027',games:[originalGame],meta:{complete:true,checkedThrough:'2026-12-10'}},null,3)+'\n\n',
 'data/coverage.json':'{ "meta": { "complete": true, "checkedThrough": "2026-12-10" }, "dates": [] }\n',
 'index.html':'<!doctype html><title>Previously verified calculator</title>\n'
};
const goal=team=>({periodDescriptor:{number:1},teamAbbrev:team});
function finalGame(id,away,home,homeScore=0){return {
 id,gameType:2,gameState:'OFF',gameScheduleState:'OK',
 awayTeam:{abbrev:away,score:0},homeTeam:{abbrev:home,score:homeScore},
 goals:homeScore?[goal(home)]:[]
};}
const previous=finalGame(2026020001,'MTL','TOR',1);
const newlyFinal=finalGame(2026020002,'BOS','NYR');
const lastGame=finalGame(2026020003,'BUF','OTT');
let scenario;
const unexpected=[];
const server=http.createServer((req,res)=>{
 let payload;
 if(req.url==='/v1/score/2026-12-10'){
  if(scenario.sourceError){res.writeHead(503).end('Fixture source unavailable');return;}
  payload={games:[previous]};
 }else if(req.url==='/v1/score/2026-12-11'){
  payload={games:[newlyFinal,{...lastGame,gameState:scenario.pending?'LIVE':'OFF'}]};
 }else if(/^\/v1\/gamecenter\/202602000[123]\/landing$/.test(req.url)){
  const goals=req.url.includes('2026020001')&&!scenario.integrityError?[goal('TOR')]:[];
  payload={summary:{scoring:[{periodDescriptor:{number:1},goals}]}};
 }else{
  unexpected.push(req.url);res.writeHead(404).end('Unexpected fixture request');return;
 }
 res.writeHead(200,{'content-type':'application/json'}).end(JSON.stringify(payload));
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const api=`http://127.0.0.1:${server.address().port}`;

async function runUpdater(root){
 return await new Promise((resolve,reject)=>{
  const child=spawn(process.execPath,[path.join(root,'scripts/update.mjs')],{
   cwd:root,
   env:{...process.env,FIRST_TWENTY_START:'2026-12-10',FIRST_TWENTY_THROUGH:'2026-12-11',FIRST_TWENTY_WORKERS:'2',FIRST_TWENTY_API:api+'/v1',FIRST_TWENTY_ESPN_API:api+'/espn'},
   stdio:['ignore','pipe','pipe']
  });
  let output='';
  child.stdout.on('data',chunk=>{output+=chunk;});
  child.stderr.on('data',chunk=>{output+=chunk;});
  const timer=setTimeout(()=>child.kill('SIGKILL'),15000);
  child.once('error',error=>{clearTimeout(timer);reject(error);});
  child.once('close',(code,signal)=>{clearTimeout(timer);resolve({code,signal,output});});
 });
}

try{
 for(const current of [
  {name:'complete verified update',code:0},
  {name:'pending only',pending:true,code:75},
  {name:'source error',sourceError:true,code:1},
  {name:'pending plus source error',pending:true,sourceError:true,code:1},
  {name:'pending plus integrity error',pending:true,integrityError:true,code:1}
 ]){
  scenario=current;
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'first-twenty-status-'));
  try{
   fs.mkdirSync(path.join(root,'scripts'));
   fs.mkdirSync(path.join(root,'data'));
   fs.copyFileSync(updater,path.join(root,'scripts/update.mjs'));
   for(const [file,content] of Object.entries(originalFiles))fs.writeFileSync(path.join(root,file),content);
   const result=await runUpdater(root);
   assert.equal(result.signal,null,current.name+' did not finish: '+result.output);
   assert.equal(result.code,current.code,current.name+': '+result.output);
   assert.deepEqual(unexpected,[],'Updater requested a source outside the fixture');
   if(current.code===0){
    const db=JSON.parse(fs.readFileSync(path.join(root,'data/games-20262027.json'),'utf8'));
    const coverage=JSON.parse(fs.readFileSync(path.join(root,'data/coverage.json'),'utf8'));
    assert.equal(db.meta.complete,true);
    assert.equal(db.games.length,3);
    assert.deepEqual(db.games.find(g=>g.gameId===originalGame.gameId).starters,originalGame.starters);
    assert.equal(db.meta.checkedThrough,'2026-12-11');
    assert.deepEqual(db.meta.errors,[]);
    assert.deepEqual(coverage.meta,db.meta);
    assert.equal(coverage.dates.length,2);
    assert.match(result.output,/SUCCESS 3 games verified through 2026-12-11/);
   }else{
    for(const [file,content] of Object.entries(originalFiles))assert.equal(fs.readFileSync(path.join(root,file),'utf8'),content,current.name+' changed '+file);
    assert.doesNotMatch(result.output,/SUCCESS /);
    if(current.code===75)assert.match(result.output,/DEFERRED\..*previous model and coverage preserved/);
    else{
     assert.match(result.output,/INCOMPLETE\./);
     assert.doesNotMatch(result.output,/DEFERRED\./);
     assert.match(result.output,current.sourceError?/HTTP 503/:/Conflicting NHL first-period results/);
    }
   }
   assert.equal(fs.readFileSync(path.join(root,'index.html'),'utf8'),originalFiles['index.html']);
   console.log('PASS: '+current.name);
  }finally{fs.rmSync(root,{recursive:true,force:true});}
 }
}finally{
 await new Promise(resolve=>server.close(resolve));
}
