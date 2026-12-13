'use strict';
// Animation time is in seconds. The Sprint root carries forward travel.
module.exports = function motion({parts,colors,frame,vector,nodes,step,pi,half,C,S,prodQ,quat,all}) {
const fps=60,N=720,{abs,atan2,min,max,acos,asin,hypot,sqrt,pow,exp}=Math
const ids=Object.fromEntries(parts.map((p,i)=>[p.name,i]))
const mix=(a,b,t)=>a+(b-a)*t,sat=x=>max(0,min(1,x)),ease=(t,a,b)=>{let q=sat((t-a)/(b-a));return q*q*(3-2*q)}
const add3=(a,b)=>a.map((q,j)=>q+b[j]),sub3=(a,b)=>a.map((q,j)=>q-b[j])
const inv=([x,y,z,w])=>[-x,-y,-z,w]
const Q=prodQ,rx=a=>quat(a),ry=a=>quat(0,a),rz=a=>quat(0,0,a),rad=pi/180
function pose(f,i){
 let o=f[i],p=o.slice(0,3),q=o.slice(3,7)
 while((i=parts[i].parent)>=0){
   let a=f[i].slice(3,7);q=Q(a,q);p=add3(f[i].slice(0,3),vector(a,p))
 }
 return [p,q]
}
function setq(f,i,q){f[i].splice(3,4,...q)}
function turn(f,i,q){
 const b=parts[i].parent
 const w=b==-1?[0,0,0,1]:pose(f,b)[1]
 setq(f,i,Q(Q(Q(inv(w),q),w),f[i].slice(3,7)))
}
function curves(t,k){
 if(t<=k[0][0])return k[0][1];if(t>=k.at(-1)[0])return k.at(-1)[1]
 let i=0;while(k[i+1][0]<t)i++;
 let [a,x,l]=k[i],[b,y,r]=k[i+1],u=(t-a)/(b-a);
 if(l==null)l=(y-k[max(i-1,0)][1])/(b-k[max(i-1,0)][0])
 if(r==null)r=(k[min(i+2,k.length-1)][1]-x)/(k[min(i+2,k.length-1)][0]-a)
 return mix(x,y,u*u*(3-2*u))+(b-a)*u*(1-u)*((1-u)*l-u*r)
}
const rest=frame(26.36)
function card(s){return ('hip thigh shin foot ankle toe wheelF carrier shoulder tail forearm fist wheelR').split(' ').map(n=>ids[n+s])}
const [hip,th,shin,foot,ank,toe]=card(-1)
let [ph,pk,pf]=[hip,th,foot].map(j=>pose(rest,j)[0])
let L1=hypot(ph[1]-pk[1],pk[2]-ph[2]),L2=hypot(pk[1]-pf[1],pf[2]-pk[2])
let A0=atan2(pk[2]-ph[2],ph[1]-pk[1]),B0=atan2(pf[2]-pk[2],pk[1]-pf[1])

const samples=[]
for(const i of [ank,toe]){
 let [p,q]=pose(rest,i),v=parts[i].verts
 for(let j=0;j<v.length;j+=7)samples.push(sub3(add3(p,vector(q,v.slice(j,j+3))),pf))
}
const floorAt=a=>{let y=0; for(let v of samples)y=max(y,-C(a)*v[1]+S(a)*v[2]);return y}
const boot=floorAt(0);
const speed=16.5,leave=3.55,touch=7.20
function Hips(t) {
 if(t>3.298)return curves(t,[[3.298,3.752,-4.0],[3.396,3.24,0],[3.495,3.62,6.7],[3.55,4.01,7.9]])
 const u=(t+6.0000001)%.30
 return curves(u,[[0,3.744,-4.1],[.072,3.477,0],[.160,3.706,4.6],[.224,3.915,0],[.30,3.744,-4.1]])
}
function support(u,hh,final=false){
 const a=final?curves(u,[[0,-.035,1],[.04,.0,0],[.116,.03,.6],[.25,.79,8]]):curves(u,[[0,-.035,1],[.04,0,0],[.109,.019,.57],[.197,.40,7]])
 const h=floorAt(a),z=1.14-u*speed+1.275*(1-C(a))+boot*S(a)
 const d=hh-h,len=hypot(d,z),theta=atan2(z,d)
 const ang=acos(max(-1,min(1,(len*len-L1*L1-L2*L2)/(2*L1*L2))))
 const A=theta+atan2(L2*S(ang),L1+L2*C(ang))
 return [A,A-ang,a]
}
const pre=support(0,Hips(0)),after=support(.197,Hips(.197)),launch=support(.25,4.01,true)

function stride(u,hh,s,t){
 if(s==1 && t>=3.299)return support(max(0,t-3.30),hh,true)
 if(u<=.197)return support(u,hh)
 return [
  curves(u,[[.197,after[0],-5.9],[.238,-.388,0],[.306,-.182,5.65],[.408,.667,7.75],[.499,.992,0],[.56,.838,-4.68],[.6,pre[0],-5.36]]),
  curves(u,[[.197,after[1],-5.1],[.246,-1.33,-6.45],[.31,-1.705,0],[.399,-.987,11.62],[.502,.06,6.7],[.57,.175,0],[.6,pre[1],-4.75]]),
  curves(u,[[.197,after[2],7],[.304,1.43,0],[.371,1.155,-7.6],[.513,-.102,0],[.6,pre[2],1]])]
}
let times=[],travel=[],frames=[]
const rate=t=>1-.779*(ease(t,3.535,4.145)-ease(t,6.614,7.218))
const mph=t=>speed+23.4*ease(t,7.24,9.4)+24.35*ease(t,9.52,11.46)
for(let i=0;i<=N;i++){
 const t=(i-.5)/fps;times.push(i?times[i-1]+rate(t)/fps:0);travel.push(i?travel[i-1]+rate(t)*mph(t)/fps:0)
}
const tf=times[432]-times[213]
function phase(t){return curves(t,[[3.52,26.36,0],[3.935,25.47,-4],[4.2,24,-6.1],[4.51,22.5,-7.3],[4.96,19.5,-7.1],[5.24,18,-6.6],[5.59,15,-9.3],[5.94,12,-10],[6.38,8.97,-7.8],[6.76,6.02,-7.3],[6.993,3.13,0]])}
function wave(u,a,b){return Math.sin(pi*sat((u-a)/(b-a)))**2}

// unit stroke of a servo with cosine ease into & out of the drive section
function stroke(x,a,b,r=.26) {
 const u=sat((x-a)/(b-a));
 let v=u<.5?u:1-u
 const area=v<r?.5*(v-r/pi*S(pi*v/r)):v-.5*r
 return u<.5?area/(1-r):1-area/(1-r)
}
// One clock per mechanical drive. The two sides follow one another.
const schedule={
 2:[3.62,4.25],3:[4.115,4.88],5:[5.04,5.39],6:[5.27,5.736],
 7:[5.045,5.51],8:[5.184,5.637],9:[5.345,5.848],10:[5.565,6.225],
 11:[5.677,6.19],12:[5.955,6.536],13:[6.383,6.822],14:[6.49,6.866],15:[6.703,7.026]
}
function transformPose(t){
 if(t<=3.46)return frame(26.36)
 if(t>=7.098)return frame(3.13)
 return nodes.map(({p,fn,name})=>{
   const sign=name.endsWith('-1')?-1:name.endsWith('1')?1:0
   const lag=sign*.046
   function m(id,a=.095,b=.895){
     if(id===4)return 1-stroke(t,4.484+lag,5.264+lag)
     let [lo,hi]=schedule[id]
     const lagSec=id===2?lag:id===3?0:id===5?lag*.49:id===7||id===8?-lag:id===11?-lag:id>=12?lag*(id===15?0:.88):0
     const v=t-lagSec
     const custom=(a!==.095||b!==.895)
     let p=custom?(a-.095)/.8:0,q=custom?(b-.095)/.8:1
     if(id===2&&a===.006||id===12&&a===.046||id===13&&a===.045)p=0,q=1
     return 1-stroke(v,mix(lo,hi,1-q),mix(lo,hi,1-p),.27)
   }
   const jointTime=curves(t-lag,[[3.44,26.36,0],[3.895,25.45],[4.365,22.51],[4.49,22.398,-3.15],[4.702,21.472,-3.97],[4.887,20.866,-3.7],[5.087,20.36,-3.74],[5.286,19.526,-3.4],[5.449,18.67],[5.70,16.661],[7.3,3.1,0]])
   const [a,b,c,x=0,y=0,z=0]=fn(m,name==='body'?phase(t):jointTime)
   return [p[0]+x,p[1]+y,p[2]+z,...quat(a,b,c),1]
 })
}
const weights=require('./mass.json')
function massCenter(f){
 let center=[0,0,0]
 for(let k=0;k<weights.length;k++){
  let [w,...g]=weights[k], [p,q]=pose(f,k)
  center=add3(center, add3(p,vector(q,g)).map(a=>w*a))
 }
 return center
}

let spin=0
for(let i=0;i<=N;i++){
 const t=i/fps,ts=phase(t),f=transformPose(t),e=(a,b)=>ease(t,a,b)
 const u0=1-e(3.65,4.39)
 const h=Hips(t),beat=(min(leave,t)+.00000001)% .60, osc=2*pi*(beat-.035)/.6
 const windup=wave(t,3.275,3.60)
 let lean=.270+.043*C(osc*2-1.07)+.212*windup+.068*e(1.35,3.25)
 let torsoYaw=.19*C(osc+.46),side=.031*S(osc+.17)
 if(t<5.73){
  for(const s of [-1,1]){
   const [hip,knee,shin,foot,an,toe,w,link,arm,tail,elbow,fist]=card(s)
   const phaseLeg=(min(leave,t)+(s===1?.3:0)+.000000001)% .6
   let [A,B,F]=stride(phaseLeg,h,s,min(leave,t)); const up=wave(phaseLeg,.29,.505)*(1+.6*windup); A+=.157*up; B-=.158*up; F-=.104*up
   let pump=.875*C(2*pi*phaseLeg/.6+.435)+.164
   let elbowBend=1.077-.409*C(2*pi*phaseLeg/.6+.16)
   let swing=pump, wing=.205+.11*wave(t,3.276,3.545), flare=0
   if(t>leave){
    // Break the sprint's scissor pose by driving the leading knee up first.
    const forward=s===-1
    if(forward){
     A=curves(t,[[leave,A,-3.1],[3.625,.665,1.3],[3.91,1.171,0],[4.155,1.10,-2.3],[4.396,.425,-2.05],[4.575,A0,0]])
     B=curves(t,[[leave,B,.25],[3.77,-.666,-3.46],[4.035,-.976,0],[4.338,-.465,2.3],[4.585,B0,0]])
     F=curves(t,[[leave,F,-.25],[3.80,.66,2.4],[4.023,1.025,0],[4.386,.48,-2.1],[4.633,0,0]])
     swing=curves(t,[[leave,pump,1.23],[3.759,1.366,0],[3.98,1.05,-2.18],[4.36,.224,-1.15],[4.743,-.083,0],[5.095,0,0]])
     elbowBend=curves(t,[[leave,elbowBend,-1.53],[3.85,.447,0],[4.203,1.118,0],[4.615,.58,-1.4],[5.174,0,0]])
     wing=curves(t,[[leave,.205,0],[3.92,.609,1.16],[4.247,.99,0],[4.628,.666,-1.57],[4.949,.284,-.575],[5.538,0,0]])
    }else{
     A=curves(t,[[leave,A,-1.4],[3.67,-.76,0],[3.95,-.107,4.23],[4.195,.87,1.19],[4.29,.958,0],[4.637,A0,0]])
     B=curves(t,[[leave,B,-4.7],[3.822,-1.883,0],[4.109,-1.35,2.41],[4.368,-.779,2.515],[4.66,B0,0]])
     F=curves(t,[[leave,F,4.45],[3.773,1.436,0],[4.205,1.051,-.782],[4.693,0,0]])
     swing=curves(t,[[leave,pump,-1],[3.823,-1.392,0],[4.083,-.993,2.605],[4.333,.20,3.326],[4.595,.614,0],[4.925,.266,-1.36],[5.378,0,0]])
     elbowBend=curves(t,[[leave,elbowBend,1.22],[3.665,1.512,0],[3.995,.65,-1.9],[4.305,.388,0],[4.586,.73,0],[5.344,0,0]])
     wing=curves(t,[[leave,.205,0],[3.864,.420,1.66],[4.249,1.036,0],[4.618,.806,-1.07],[5.11,.155,-.5],[5.666,0,0]])
    }
    flare=.088*wave(t,3.57,4.52)
   }
   if(s===-1) A-=.12*wave(t,3.372,3.736)
   const a=A0-A,b=B0-B
   turn(f,foot,rx(F-b))
   turn(f,knee,rx(b-a))
   turn(f,hip,Q(rz(-s*flare),rx(a)))
   turn(f,elbow,rx(-elbowBend))
   wing*=1-(s===1?.40:.18)*wave(t,3.56,5.01)
   wing*=1-.27*wave(t,3.55,3.98)
   turn(f,arm,Q(ry(-s*.35*wave(t,3.67,5.19)),Q(rz(-s*wing),rx(swing))))

  }
  const brace= e(3.55,3.94)-e(4.036,4.515)
  f[ids.helmet][2]-=.089*u0;f[ids.helmet][1]-=.04*u0;
  turn(f,ids.helmet,Q(ry(-torsoYaw*u0*.92-.108*brace),rx(-lean*.86*u0+.395*brace)))
  const tilt=Q(ry(torsoYaw*u0-.296*wave(t,3.55,4.534)),Q(rz(side*u0-.112*wave(t,3.62,4.657)),rx(lean*u0+.17*brace-.409*wave(t,3.386,4.48))))
  turn(f,ids.waist,inv(tilt))
  f[ids.waist][2]+=.124*step(t,3.248,3.565)*(1-step(t,4.022,4.397))
  turn(f,0,tilt)
 }
 const fly=sat((times[i]-times[213])/tf)
 const air=fly*(1-fly)
 const baseY=4.01-.16
 let y=t<=leave?h-.16:mix(baseY,.72,fly)+14.9*air
 // The head leads and the legs follow. Accelerate while tucked, decelerate on extension.
 const angle=K=>curves(t,K)*rad
 const pitchDrive=angle([[3.50,0,0],[3.77,7,37],[4.049,25,121],[4.336,75,209],[4.697,145,171],[4.975,185,113],[5.298,215,72],[5.833,238,31],[6.173,249,43],[6.56,270,77],[6.847,286,0],[7.18,270,0]])
 const bank=angle([[3.50,0,0],[3.893,-10,-33],[4.313,-27,0],[4.884,-7,66],[5.36,16,15],[5.768,11,-28],[6.432,-8,0],[6.89,-1,7],[7.2,0,0]])
 const yaw=angle([[3.55,0,0],[3.945,-7,0],[4.47,23,67],[4.924,34,0],[5.417,12,-76],[6.11,-13,0],[6.84,7,0],[7.245,0,0]])-.048*wave(t,7.2,8.27)
 const barrel=angle([[3.66,0,0],[4.21,17,56],[4.815,60,0],[5.43,25,-121],[5.96,-19,0],[6.49,-14,55],[6.848,15,0],[7.197,0,0]])
 const hit= t>=touch ? t-touch : 0
 const landing=.031*wave(t,7.109,7.228)-.016*wave(t,7.218,7.443)+.004*wave(t,7.413,7.69)
 const pitch=pitchDrive+.356*wave(t,3.386,4.48)+landing+half*(1-step(ts,15.25,19.2))
 turn(f,0,Q(ry(yaw),Q(rz(bank),Q(rx(pitch),rz(barrel)))))
 let q=f[0].slice(3,7)
 let center=vector(q,[0,.72,0])
 if(t<=leave+.0001){
   const old=pose(f,ids.waist)[0],orig=pose(f,0)[0]
   let d=sub3([0,h+.39,0],sub3(old,orig))
   f[0].splice(0,3,...d)
 }else{
   const fix=sub3([0,.55,0],vector(q,[0,0,-.55]))
   f[0].splice(0,3,...sub3([0,y,0],center).map((v,k)=>v+fix[k]*u0))
 }
 const hitSink=.06*wave(t,7.2,7.371)+.017*wave(t,7.371,7.626)
 if(t>=6.9)f[0][1]+=Math.abs(landing)*1.99*e(6.9,7.15)-hitSink
 if(t>leave&&t<touch){
   const c=massCenter(f),origin=massCenter(frames[213]),prev=massCenter(frames[212])
   const dt=t-leave, headroom=dt*exp(-dt/.074)
   let target=[mix(origin[0],-.001,fly),mix(origin[1],.802,fly)+14.9*air,mix(origin[2],-.298,fly)]
   const vo=[-origin[0]/tf,(.802-origin[1]+14.9)/tf,(-.298-origin[2])/tf]
   for(let k=0;k<3;k++)target[k]+=(60*(origin[k]-prev[k])-vo[k])*headroom
   y=target[1]+.021-.101*fly
   // Gravity acts through the center of the castings rather than the waist pivot.
   const blend=1-step(t,6.86,7.184)
   for(let k=0;k<3;k++)f[0][k]+=blend*(target[k]-c[k])
 }


 spin+=(i?(travel[i]-travel[i-1]):0)/.514*e(6.15,7.21)
 for(let j=0;j<parts.length;j++){
   if(parts[j].name.startsWith('wheel')){
    setq(f,j,rx(spin))
    if(hit>0)f[j][1]+=hitSink
   }
 }
 if(t<3.61||t>7.141){
  let ground=Infinity
  for(let j=0;j<parts.length;j++){
   if(!(t<=leave?/^(shin|toe|ankle|wheelF|foot)/:/^wheel/).test(parts[j].name))continue
   const [p,q]=pose(f,j),d=vector(inv(q),[0,1,0]),v=parts[j].verts
   for(let k=0;k<v.length;k+=7)ground=Math.min(ground,d[0]*v[k]+d[1]*v[k+1]+d[2]*v[k+2]+p[1])
  }
  if(t>=touch|| (t<=leave && ((t+.000001)%.30<=.197||t>3.3)))f[0][1]-=ground
  else if(ground<0)f[0][1]-=ground
 }
 if(i>0)for(let j=0;j<f.length;j++){
   let q=f[j].slice(3,7)
   if(q.reduce((z,v,l)=>z+v*frames[i-1][j][l+3],0)<0)setq(f,j,q.map(x=>-x))
 }
 frames.push(f)
}

return {frames,travel,fps}
}
