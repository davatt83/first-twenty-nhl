/** Persist the exact validated checkout, or defer if main has moved.
 * Run from the repository root after validation. Never rebase or force-push:
 * newer source must be rebuilt and tested by a subsequent run.
 */
import fs from 'node:fs';
import {spawnSync} from 'node:child_process';

const generated=['data/games-20262027.json','data/coverage.json','data/upcoming.json','index.html'];
if(fs.existsSync('data/quality-report.json'))generated.push('data/quality-report.json');
for(const year of [2023,2024,2025,2026])for(let part=1;part<=4;part++){
 const file='data/quality/'+year+'-'+part+'.ndjson';
 if(fs.existsSync(file))generated.push(file);
}
function git(args){
  const result=spawnSync('git',args,{encoding:'utf8',env:{...process.env,LC_ALL:'C'}});
  if(result.error)throw result.error;
  return result;
}
function required(args){
  const result=git(args);
  if(result.status!==0)throw Error(`git ${args[0]} failed: ${(result.stderr||result.stdout).trim()}`);
  return result.stdout.trim();
}
function remoteHead(){
  const line=required(['ls-remote','--exit-code','origin','refs/heads/main']);
  const match=line.match(/^([a-f0-9]{40,64})\s+refs\/heads\/main$/);
  if(!match)throw Error('Cannot establish the exact remote main commit; refusing publication.');
  return match[1];
}
function outcome(ready,reason,message){
  console.log(message);
  if(process.env.GITHUB_OUTPUT)fs.appendFileSync(process.env.GITHUB_OUTPUT,`ready=${ready}\nreason=${reason}\n`);
  if(!ready&&process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,
    `## Publication deferred: newer repository changes\n\n${message} The live site was not replaced by this run. A subsequent run must rebuild and validate the latest branch before publishing.\n`);
}
function superseded(){outcome(false,'superseded','Main changed after this checkout was validated. Preserving the newer repository changes and skipping this older publication.');}

try{
  const validatedHead=required(['rev-parse','HEAD']);
  if(remoteHead()!==validatedHead){
    superseded();
  }else{
    const staged=required(['diff','--cached','--name-only']).split('\n').filter(Boolean);
    if(staged.some(name=>!generated.includes(name)))throw Error('Unexpected staged source changes; refusing to commit unvalidated files.');
    required(['config','user.email','41898282+github-actions[bot]@users.noreply.github.com']);
    required(['config','user.name','github-actions[bot]']);
    required(['add','--',...generated]);
    const changes=git(['diff','--cached','--quiet']);
    if(changes.status!==0&&changes.status!==1)throw Error('Could not inspect the staged verified files.');
    if(changes.status===1){
      required(['commit','-m','Refresh verified NHL first periods and rebuild public calculator']);
      const pushed=git(['push','--porcelain','origin','HEAD:refs/heads/main']);
      if(pushed.status!==0){
        // Only the expected non-fast-forward race is a deferral. Authentication,
        // network, hooks, and other server refusals remain genuine failures.
        const rejected=/\[rejected\] \((?:fetch first|non-fast-forward)\)/.test(pushed.stdout);
        if(rejected&&remoteHead()!==validatedHead){
          superseded();
          process.exit(0);
        }
        throw Error(`Git push failed: ${(pushed.stderr+'\n'+pushed.stdout).trim()}`);
      }
    }
    const publishedHead=required(['rev-parse','HEAD']);
    if(remoteHead()!==publishedHead)superseded();
    else outcome(true,changes.status===1?'committed':'unchanged',
      changes.status===1?'Verified files committed. This validated checkout is ready for deployment.':'No verified data changes. This validated checkout is ready for deployment.');
  }
}catch(error){
  console.error(error.message);
  process.exitCode=1;
}
