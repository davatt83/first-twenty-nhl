/** Network-free regression checks for validated-commit persistence and races. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';

const script=fileURLToPath(new URL('./persist.mjs',import.meta.url));
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'first-twenty-persist-'));
function git(cwd,...args){
  const r=spawnSync('git',args,{cwd,encoding:'utf8'});
  assert.equal(r.status,0,r.stderr||r.stdout);
  return r.stdout.trim();
}
const realGit=spawnSync('which',['git'],{encoding:'utf8'}).stdout.trim();
function fixture(name){
  const root=path.join(temp,name),remote=path.join(root,'remote.git'),work=path.join(root,'work'),peer=path.join(root,'peer');
  fs.mkdirSync(root);
  git(root,'init','--bare','--initial-branch=main',remote);
  git(root,'clone',remote,work);
  git(work,'config','user.email','fixture@example.invalid');
  git(work,'config','user.name','Fixture');
  fs.mkdirSync(path.join(work,'data'));
  for(const file of ['data/games-20262027.json','data/coverage.json','data/upcoming.json','index.html'])fs.writeFileSync(path.join(work,file),'original\n');
  git(work,'add','.');git(work,'commit','-m','baseline');git(work,'push','origin','main');
  git(root,'clone',remote,peer);
  git(peer,'config','user.email','fixture@example.invalid');git(peer,'config','user.name','Fixture');
  return {root,remote,work,peer,baseline:git(work,'rev-parse','HEAD')};
}
function run(f,extra={}){
  const output=path.join(f.root,'output'),summary=path.join(f.root,'summary');
  const r=spawnSync(process.execPath,[script],{cwd:f.work,encoding:'utf8',env:{...process.env,GITHUB_OUTPUT:output,GITHUB_STEP_SUMMARY:summary,...extra}});
  return {...r,output:fs.existsSync(output)?fs.readFileSync(output,'utf8'):'',summary:fs.existsSync(summary)?fs.readFileSync(summary,'utf8'):''};
}
function changed(f){fs.writeFileSync(path.join(f.work,'index.html'),'verified new model\n');}
function peerCommit(f){fs.writeFileSync(path.join(f.peer,'README.md'),'newer source\n');git(f.peer,'add','README.md');git(f.peer,'commit','-m','newer source');return git(f.peer,'rev-parse','HEAD');}
function remote(f){return git(f.remote,'rev-parse','refs/heads/main');}

try{
  let f=fixture('normal');changed(f);let r=run(f);
  assert.equal(r.status,0,r.stderr);assert.match(r.output,/ready=true\nreason=committed/);
  assert.equal(remote(f),git(f.work,'rev-parse','HEAD'));assert.notEqual(remote(f),f.baseline);
  assert.equal(git(f.remote,'show','main:index.html'),'verified new model');

  f=fixture('unchanged');r=run(f);
  assert.equal(r.status,0,r.stderr);assert.match(r.output,/ready=true\nreason=unchanged/);assert.equal(remote(f),f.baseline);

  f=fixture('already-moved');changed(f);let newer=peerCommit(f);git(f.peer,'push','origin','main');r=run(f);
  assert.equal(r.status,0,r.stderr);assert.match(r.output,/ready=false\nreason=superseded/);assert(r.summary.length>0);
  assert.equal(remote(f),newer);assert.equal(git(f.work,'rev-parse','HEAD'),f.baseline);
  assert.equal(fs.readFileSync(path.join(f.work,'index.html'),'utf8'),'verified new model\n');

  f=fixture('push-race');changed(f);newer=peerCommit(f);
  const bin=path.join(f.root,'bin');fs.mkdirSync(bin);
  fs.writeFileSync(path.join(bin,'git'),'#!/bin/sh\nif [ "$1" = "push" ] && [ ! -e "$FT_RACE_MARKER" ]; then\n  touch "$FT_RACE_MARKER"\n  "$FT_REAL_GIT" -C "$FT_RACE_PEER" push --quiet origin main || exit 1\nfi\nexec "$FT_REAL_GIT" "$@"\n',{mode:0o755});
  r=run(f,{PATH:bin+path.delimiter+process.env.PATH,FT_RACE_MARKER:path.join(f.root,'raced'),FT_RACE_PEER:f.peer,FT_REAL_GIT:realGit});
  assert.equal(r.status,0,r.stderr);assert.match(r.output,/ready=false\nreason=superseded/);assert.equal(remote(f),newer);
  assert.equal(git(f.remote,'show','main:index.html'),'original');

  f=fixture('server-rejection');changed(f);
  fs.writeFileSync(path.join(f.remote,'hooks/pre-receive'),'#!/bin/sh\necho "fixture server policy rejected push" >&2\nexit 1\n',{mode:0o755});
  r=run(f);assert.equal(r.status,1);assert.doesNotMatch(r.output,/ready=true|reason=superseded/);
  assert.match(r.stderr,/fixture server policy rejected push/);assert.equal(remote(f),f.baseline);
  console.log('PASS: persistence, unchanged snapshot, newer branch, push race, and real server rejection');
}finally{fs.rmSync(temp,{recursive:true,force:true});}
