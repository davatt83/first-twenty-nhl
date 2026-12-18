/**
 * Two first-period chance models with the same pre-outcome inputs.
 * Team xG uses every non-empty-net, unblocked attempt. A goalie's expected
 * goals allowed uses a separate fit conditional on a shot reaching the net.
 * The caller supplies ONLY completed training seasons before the test season.
 */
const features = [
  'intercept','distance/20','beyond20/20','beyond50/20',
  'angle/45','beyond45deg/45','distanceAngle',
  'extraSkaters','fewerSkaters','rebound','reboundAngleChange/90',
  'rushProxy','turnover','slap','snap','backhand','tipOrDeflection','wrap'
];
const K=features.length, penalty=8, danger=.20;
const missing=s=>!Number.isFinite(s[2])||!Number.isFinite(s[3])||s[2]<0||s[3]<0;
const cap=(x,m)=>Math.max(0,Math.min(m,x));
const sigmoid=x=>1/(1+Math.exp(-x));

// Fixed knots avoid learning preprocessing from future seasons. A record
// without coordinates receives midrange geometry and remains counted as missing.
// Unclassified shots use the wrist-shot reference. No outcome, shot-on-target
// flag, player, team, venue, or game score is part of a shot's feature vector.
function design(s) {
  const unknown=missing(s);
  const d=unknown?32:cap(s[2],100),a=unknown?35:cap(s[3],110);
  const type=String(s[4]||'').toLowerCase().replace(/[-_ ]/g,'');
  const adv=Number.isFinite(s[5])?s[5]:0;
  const rebound=+!!s[6];
  return [
    1,d/20,Math.max(0,d-20)/20,Math.max(0,d-50)/20,
    a/45,Math.max(0,a-45)/45,(d/40)*(a/45),
    cap(adv,2),cap(-adv,2),rebound,
    rebound&&Number.isFinite(s[9])?cap(Math.abs(s[9]),180)/90:0,
    +!!s[7],+!!s[8],+(type==='slap'),+(type==='snap'),+(type==='backhand'),
    +(['tip','tipin','deflection','deflected'].includes(type)),+(type==='wraparound')
  ];
}
function dot(x,w){
  let z=0;
  for(let i=0;i<K;i++)z+=x[i]*w[i];
  return z;
}

// Cholesky solve for a positive definite Hessian, storing its lower triangle.
function solve(h,b){
  for(let i=0;i<K;i++){
    for(let j=0;j<=i;j++){
      let v=h[i][j];
      for(let k=0;k<j;k++)v-=h[i][k]*h[j][k];
      h[i][j]=i===j?Math.sqrt(v):v/h[j][j];
    }
    for(let j=0;j<i;j++)b[i]-=h[i][j]*b[j];
    b[i]/=h[i][i];
  }
  for(let i=K-1;i>=0;i--){
    for(let j=i+1;j<K;j++)b[i]-=h[j][i]*b[j];
    b[i]/=h[i][i];
  }
  return b;
}
function fitOne(samples){
  const n=samples.length,goals=samples.reduce((sum,s)=>sum+s.y,0);
  if(!n||!goals||goals===n)throw Error('Shot training requires both goals and non-goals');
  let weights=Array(K).fill(0);
  weights[0]=Math.log(goals/(n-goals));
  // Penalized negative log likelihood and its Newton step. Penalize every
  // coefficient except the intercept, preserving calibration of the total.
  function loss(w){
    let total=0;
    for(let j=1;j<K;j++)total+=penalty*w[j]*w[j]/2;
    for(const {x,y} of samples){
      const z=dot(x,w);
      total+=Math.max(0,z)-y*z+Math.log1p(Math.exp(-Math.abs(z)));
    }
    return total;
  }
  let value=loss(weights);
  for(let iteration=0;iteration<25;iteration++){
    const h=Array.from({length:K},()=>new Float64Array(K));
    const b=new Float64Array(K);
    for(let j=1;j<K;j++){
      h[j][j]=penalty;
      b[j]=-penalty*weights[j];
    }
    for(const {x,y} of samples){
      const p=sigmoid(dot(x,weights)),variance=p*(1-p);
      for(let j=0;j<K;j++){
        if(!x[j])continue;
        b[j]+=(y-p)*x[j];
        const v=variance*x[j],row=h[j];
        for(let k=0;k<=j;k++)row[k]+=v*x[k];
      }
    }
    const step=solve(h,b);
    if(!step.every(Number.isFinite))throw Error('Non-finite shot-model fit');
    if(step.every(v=>Math.abs(v)<1e-8))break;
    let accepted=false;
    for(let scale=1;scale>=1/1024;scale/=2){
      const next=weights.map((w,j)=>w+scale*step[j]),candidate=loss(next);
      if(candidate<value){
        value=candidate;weights=next;accepted=true;break;
      }
    }
    if(!accepted)break;
  }
  return {n,goals,weights};
}
export function fit(rows){
  const all=[],target=[];
  for(const row of rows){
    for(const s of row.shots){
      if(![0,1].includes(s[10])||![0,1].includes(s[11])||s[11]>s[10])
        throw Error('Invalid shot outcome in '+row.id);
      const sample={x:design(s),y:s[11]};
      all.push(sample);
      if(s[10])target.push(sample);
    }
  }
  return {version:1,features:features.slice(),penalty,games:rows.length,
    unblocked:fitOne(all),onTarget:fitOne(target)};
}
export function probability(models,shot,onTarget=false){
  return sigmoid(dot(design(shot),onTarget?models.onTarget.weights:models.unblocked.weights));
}
function side(id){
  const goalie=Number.isSafeInteger(id)&&id>0?{id,sa:0,ga:0,x:0,hd:0,hdga:0,hdx:0}:null;
  return {x:0,n:0,hd:0,reb:0,missing:0,goalie};
}
export function score(models,row,starters=row.starters){
  const home=side(starters?.home?.id),away=side(starters?.away?.id);
  for(const s of row.shots){
    const attack=s[0]?home:away,goalie=(s[0]?away:home).goalie;
    const x=design(s),p=sigmoid(dot(x,models.unblocked.weights)),high=p>=danger;
    attack.x+=p;attack.n++;
    if(missing(s))attack.missing++;
    if(high)attack.hd++;
    if(s[6])attack.reb++;
    // Classify danger by the same pre-outcome threshold as the attack.
    // Only the actual starter's shots on goal enter individual totals.
    if(!goalie||s[1]!==goalie.id||!s[10])continue;
    const expected=sigmoid(dot(x,models.onTarget.weights));
    goalie.sa++;goalie.ga+=s[11];goalie.x+=expected;
    if(high){goalie.hd++;goalie.hdga+=s[11];goalie.hdx+=expected;}
  }
  return {home,away};
}
