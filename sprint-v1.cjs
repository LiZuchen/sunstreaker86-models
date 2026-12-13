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
let spin=0
for(let i=0;i<=N;i++){
 const t=i/fps,ts=phase(t),f=frame(ts),e=(a,b)=>ease(t,a,b)
 const s0=1-e(3.55,4.37),u0=1-e(3.56,4.13)
 const h=Hips(t),beat=(min(leave,t)+.00000001)% .60, osc=2*pi*(beat-.035)/.6
 const windup=wave(t,3.275,3.60)
 let lean=.270+.043*C(osc*2-1.07)+.212*windup+.068*e(1.35,3.25)
 let torsoYaw=.19*C(osc+.46),side=.031*S(osc+.17)
 const dive=step(t,3.73,6.12)
 if(t<=4.39){
  for(const s of [-1,1]){
   const [hip,knee,shin,foot,an,toe,w,link,arm,tail,elbow,fist]=card(s)
   const phaseLeg=(min(leave,t)+(s===1?.3:0)+.000000001)% .6
   let [A,B,F]=stride(phaseLeg,h,s,min(leave,t)); const up=wave(phaseLeg,.29,.505)*(1+.6*windup); A+=.157*up; B-=.158*up; F-=.104*up
   if(t>leave){
    let forward=s===-1
    const p=e(leave,3.883)
    A=mix(A,forward?1.144:-.20,p)
    B=mix(B,forward?-.415:-1.44,p)
    F=mix(F,forward?.49:1.13,p)
   }
   const a=A0-A,b=B0-B
   turn(f,foot,rx((F-b)*s0))
   turn(f,knee,rx((b-a)*s0))
   turn(f,hip,rx(a*s0))
   let pump=.875*C(2*pi*phaseLeg/.6+.435)+.164
   let elbowBend=1.077-.409*C(2*pi*phaseLeg/.6+.16)
   let swing=mix(pump,s===1?1.18:-.86,e(3.54,3.85))
   elbowBend=mix(elbowBend,s===1?.54:.755,e(3.52,3.884))
   const amp=1-e(3.785,4.375)
   turn(f,elbow,rx(-elbowBend*amp))
   turn(f,arm,Q(rz(-s*(.205*amp+.374*wave(t,3.64,4.413))),rx(swing*amp)))

  }
  f[ids.helmet][2]-=.089*u0;f[ids.helmet][1]-=.04*u0;
  turn(f,ids.helmet,Q(ry(-torsoYaw*u0*.92),rx(-lean*.86*u0)))
  const tilt=Q(ry(torsoYaw*u0),Q(rz(side*u0),rx(lean*u0)))
  turn(f,ids.waist,inv(tilt))
  turn(f,0,tilt)
 }
 const fly=sat((times[i]-times[213])/tf)
 const air=fly*(1-fly)
 const baseY=4.01-.16
 let y=t<=leave?h-.16:mix(baseY,.72,fly)+14.9*air
 const bank=-.487*wave(t,3.55,5.53)+.319*wave(t,4.98,6.87)
 const yaw=.304*wave(t,3.65,5.371)-.315*wave(t,5.3,7.21)-.048*wave(t,7.2,8.27)
 const hit= t>=touch ? (t-touch) : 0
 const landing= - .225*wave(t,5.60,7.224)+.033*wave(t,7.08,7.241)-.010*wave(t,7.2,7.54)
 const pitch=2*pi*dive +landing
 turn(f,0,Q(ry(yaw),Q(rz(bank),rx(pitch))))
 let q=f[0].slice(3,7)
 let center=vector(q,[0,.72,0])
 if(t<=leave+.0001){
   const old=pose(f,ids.waist)[0],orig=pose(f,0)[0]
   let d=sub3([0,h+.39,0],sub3(old,orig))
   f[0].splice(0,3,...d)
 }else{
   const p=pose(f,ids.waist)[0],fix=sub3([0,.55,0],vector(q,[0,0,-.55]))
   f[0].splice(0,3,...sub3([0,y,0],center).map((v,k)=>v+fix[k]*u0))
 }
 const hitSink= .048*wave(t,7.20,7.415)+.032*wave(t,7.415,7.623)
 if(t>=6.9){ f[0][1]+=Math.abs(landing)*1.99*e(6.9,7.15)-hitSink}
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
