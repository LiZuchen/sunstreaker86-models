'use strict';
// Geometry, materials and hinge locations shared by both rigs.
// Action mode gives the feet and wheels their own transforms.
module.exports = function makeRig(action = true) {
// ── mesh ──
const pi=Math.PI,C=Math.cos,S=Math.sin,parts=[],colors={};
function mat(c,m,r){colors[c]=[(c>>16)/255,(c>>8&255)/255,(c&255)/255,m,r];return c}
const R=mat(0xda0b22,.085,.255),U=mat(0xb5091b,.1,.29),D=mat(0x710515,.08,.35),B=mat(0x18358d,.10,.27),L=mat(0x0c1f62,.08,.32),A=mat(0xe3e7ed,.74,.252),M=mat(0x9ba1ae,.62,.32),K=mat(0x262832,.3,.4),T=mat(0x121319,.02,.63),F=mat(0x14132a,.29,.112),G=mat(0xffb113,.28,.27),W=mat(0xece9e0,.11,.325);
function joint(p,name,x=0,y=0,z=0){let i=parts.length;parts.push({name,parent:p?p.i:-1,position:[x,y,z],verts:[],indices:[]});return {i,t:(x,y,z)=>[x,y,z],r:(x,y,z)=>[x,y,z]}}
function group(g,x,y,z,a=0,b=0,c=0){let ca=C(a),sa=S(a),cb=C(b),sb=S(b),cc=C(c),sc=S(c);
function rot(i,j,k){let h=j*ca-k*sa,q=j*sa+k*ca,m=i*cb+q*sb;return [cc*m-sc*h,sc*m+cc*h,q*cb-i*sb]}
return {i:g.i,t:(i,j,k)=>{let [a,b,c]=rot(i,j,k);return g.t(x+a,y+b,z+c)},r:(i,j,k)=>g.r(...rot(i,j,k))}}
function vert(g,c,p,n){let v=parts[g.i].verts,i=v.length/7;v.push(...g.t(...p),...g.r(...n),c);return i}
function quad(g,a,b,c,d){parts[g.i].indices.push(a,b,c,a,c,d)}
function box(g,c,x,y,z,w,h,d,r=.02){
if(!colors[c]) throw Error([c,x,y,z]);let half=[w/2,h/2,d/2],p=[x,y,z];r=Math.min(Math.max(r,.00001),w*.496,h*.496,d*.496);
let steps=r>.024?3:r>.008?2:1;
for(let k=0;k<3;k++)for(let s of [-1,1]){
let i=(k+1)%3,j=(k+2)%3,grid=[];
for(let a=0;a<2*steps+2;a++){let row=[];grid.push(row);
for(let b=0;b<2*steps+2;b++){
let q=p.slice(),n=[0,0,0];n[k]=s;
function set(h,l){let sign=l<=steps?-1:1;q[h]+=sign*(half[h]-r);n[h]=sign*Math.tan(pi/4*(l<=steps?steps-l:l-steps-1)/steps)}
set(i,a);set(j,b);q[k]+=s*(half[k]-r);let len=Math.hypot(...n);for(let u=0;u<3;u++){n[u]/=len;q[u]+=n[u]*r}
row.push(vert(g,c,q,n));if(a&&b){let prev=grid[a-1];if(s>0)quad(g,prev[b-1],row[b-1],row[b],prev[b]);else quad(g,prev[b-1],prev[b],row[b],row[b-1])}
}}}}
function cyl(g,c,x,y,z,r,len,axis=0,N=24,v=.008){
let f=group(g,x,y,z,axis==1?-pi/2:0,axis==0?pi/2:0),prev=null;
v=Math.min(r*.45,len*.49,v);let steps=v>.014?3:v>.004?2:1;
for(let s of [-1,1]){let mid=vert(f,c,[0,0,s*len/2],[0,0,s]);
for(let k=0;k<=steps;k++){let a=s<0?-pi*.5+pi*.5*k/steps:pi*.5*k/steps,ring=[];
for(let j=0;j<N;j++){let b=2*pi*j/N,rr=r-v+v*C(a);ring.push(vert(f,c,[C(b)*rr,S(b)*rr,s*(len*.5-v)+v*S(a)],[C(a)*C(b),C(a)*S(b),S(a)]))}
for(let j=0;j<N;j++){let l=(j+1)%N;if(prev)quad(f,prev[j],prev[l],ring[l],ring[j]);if(!prev)parts[f.i].indices.push(mid,ring[l],ring[j]);if(s==1&&k==steps)parts[f.i].indices.push(mid,ring[j],ring[l])}
prev=ring}}}
function sphere(g,c,x,y,z,w,h,d){let N=w>.15?36:w>.035?16:10,prev;for(let a=0;a<=N/2;a++){let ring=[],f=pi*(2*a/N-.5);
for(let j=0;j<N;j++){let b=pi*2*j/N,i=C(b)*C(f),k=S(b)*C(f),l=S(f),r=Math.hypot(i/w,k/h,l/d);ring.push(vert(g,c,[x+w*i,y+h*k,z+d*l],[i/w/r,k/h/r,l/d/r]))}
if(prev)for(let j=0;j<N;j++)quad(g,prev[j],prev[(j+1)%N],ring[(j+1)%N],ring[j]);prev=ring}}
function plate(g,c,pts,z,d,r=.01){
let n=pts.length; r=Math.min(r,d*.48);
let edges=pts.map(([x,y],i)=>{let [a,b]=pts[(i+1)%n],len=Math.hypot(b-y,a-x);return [(b-y)/len,(x-a)/len]});
let inner=pts.map(([x,y],i)=>{let [a,b]=edges[i],[h,k]=edges[(i+n-1)%n],t=r/Math.max(.45,1+a*h+b*k);return [x-(a+h)*t,y-(b+k)*t]})
for(let s of [-1,1]){
let front=inner.map(([x,y])=>vert(g,c,[x,y,z+s*d*.5],[0,0,s]));
for(let i=2;i<n;i++)parts[g.i].indices.push(front[0],front[s<0?i:i-1],front[s<0?i-1:i])}
for(let i=0;i<n;i++){let [x,y]=edges[i],j=(i+1)%n,last;
for(let [f,q,k] of [[1,-1,0],[0,-1,1],[0,1,1],[1,1,0]]){
let ii=[i,j].map(l=>vert(g,c,[...(f?inner:pts)[l],z+q*(d/2-r*k)],f?[0,0,q]:[x,y,0]));
if(last)quad(g,last[0],last[1],ii[1],ii[0]);last=ii}}
}

// ── base ──
const Y=mat(0xffa720,.053,.245),H=mat(0xffb730,.075,.241),O=mat(0xe48b11,.04,.31),E=mat(0xb0660c,.02,.33),cut=mat(0xa66217,.005,.39);
const glass=mat(0x61abe9,.134,.247),blue=mat(0x347ebc,.163,.23),decal=mat(0xcb1c32,.06,.31),J=mat(0x313644,.24,.302),Navy=mat(0x454957,.27,.29),dark=mat(0x171b27,.18,.33),Silver=mat(0xcbd0dc,.76,.206),lamp=mat(0xe9ecff,.34,.163);
const nodes=[],all=[-1,1],half=pi*.5
function rig(parent,name,center,motion){
 const o=parent?parent.center:[0,0,0],j=joint(parent,name,...center.map((v,i)=>v-o[i]));
 let g=group(j,...center.map(v=>-v));g.center=center;
 nodes.push({name,p:parts[j.i].position,fn:motion||(()=>[])});return g
}
function quat(a=0,b=0,c=0){
 let i=S(a*.5),j=S(b*.5),k=S(c*.5),h=C(a*.5),m=C(b*.5),n=C(c*.5)
 return [i*m*n-h*j*k,h*j*n+i*m*k,h*m*k-i*j*n,h*m*n+i*j*k]
}
function step(t,a,b){let r=Math.min(1,Math.max(0,(t-a)/(b-a)));return r*r*r*(10+r*(6*r-15))}
function frame(t){
 const turn=(id,a=.095,b=.895)=>{const at=3+1.5*(15-id+(id<4?1:0)),d=id===4?3:1.5;return step(t,at+a*d,at+b*d)}
 const list=nodes.map(({p,fn,name})=>{
 const [a,b,c,x=0,y=0,z=0]=fn(turn,t);
 return [p[0]+x,p[1]+y,p[2]+z,...quat(a,b,c),1]
 })
 return action ? list : positionTrim(list,t)
}
function ccw(pts){
 let area=pts.reduce((sum,[x,y],i)=>{let [a,b]=pts[(i+1)%pts.length];return sum+x*b-y*a},0)
 return area<0?pts.slice().reverse():pts
}
function side(g,s,c,pts,x,d=.016,r=.003){
 let f=group(g,0,0,0,0,s*half)
 plate(f,c,ccw(pts.map(([z,y])=>[-s*z,y])),x,d,r)
}
function top(g,c,pts,y,d=.02,r=.004){
 plate(group(g,0,0,0,-half),c,ccw(pts.map(([x,z])=>[x,-z])),y,d,r)
}
function decalOn(g,c,p,xy,n,d=.01,r=.002){plate(g,c,ccw(p.map(([x,y])=>[x+xy[0],y+xy[1]])),n,d,r)}
function face3(g,c,points,out){
 let [a,b,d]=points;let [i,j,k]=a.map((q,h)=>b[h]-q),[l,m,n]=a.map((q,h)=>d[h]-q)
 let norm=[j*n-k*m,k*l-i*n,i*m-j*l],len=Math.hypot(...norm)
 if(len<1e-7)return
 if(out&&norm.reduce((v,a,j)=>v+a*out[j],0)<0){points=points.slice().reverse();norm=norm.map(q=>-q)}
 norm=norm.map(q=>q/len);
 let v=points.map(p=>vert(g,c,p,norm));
 for(let i=2;i<v.length;i++)parts[g.i].indices.push(v[0],v[i-1],v[i])
}
function loft(g,c,sections){
 // Z stations with convex contours, wound CCW looking from +Z.
 let prev=null
 for(let [z,pts] of sections){
  let line=ccw(pts).map(([x,y])=>[x,y,z])
  if(!prev)face3(g,c,line,[0,0,-1])
  else for(let i=0;i<line.length;i++){
   let j=(i+1)%line.length;
   face3(g,c,[prev[i],prev[j],line[j],line[i]])
  }prev=line
 }
 face3(g,c,prev,[0,0,1])
}
function fair(g,s,c,rows,b=.027){
 loft(g,c,rows.map(([z,x0,x1,y0,y1,bevel=b])=>[z,[[x0+bevel,y0],[x1-bevel,y0],[x1,y0+bevel],[x1,y1-bevel],[x1-bevel,y1],[x0+bevel,y1],[x0,y1-bevel],[x0,y0+bevel]].map(([x,y])=>[x*s,y])]))
}
function slot(g,s,pts,c,x,w=.01,r=.002){side(g,s,c,pts,x,w,r)}
function stud(g,x,y,z,a=1,sz=.055,col=M){
 cyl(g,col,x,y,z,sz,.024,a,18,.003)
 cyl(g,K,x+(a===0?.014:0),y+(a===1?.014:0),z+(a===2?.014:0),sz*.55,.006,a,6,.001)
}
function logo(g,x,y,z,w,s){
 // Printed in two halves on either side of the crease.
 let piece=(pts,col=decal,h=0)=>top(g,col,pts.map(([u,v])=>[x+s*u*w,z+v*w]),y+h,.004,.0006);
 piece([[.019,-.466],[.44,-.389],[.31,-.262],[.019,-.158]])
 piece([[.026,-.106],[.514,-.313],[.469,-.076],[.19,.075],[.131,-.058],[.028,-.028]])
 piece([[.025,.026],[.115,.023],[.118,.323],[.02,.317]])
 piece([[.146,.129],[.45,-.004],[.41,.328],[.173,.509]])
 piece([[.01,.36],[.143,.364],[.144,.508],[.02,.506]])
 piece([[.044,-.38],[.273,-.353],[.039,-.225]],Y,.003)
 piece([[.20,-.104],[.441,-.229],[.396,-.135],[.235,-.046]],Y,.003)
 piece([[.206,.166],[.378,.07],[.342,.291],[.214,.391]],Y,.003)
}
function pin(g,x,y,z,s,d=.20,r=.115){
 cyl(g,O,x,y,z,r,d,0,24,.011)
 cyl(g,Navy,x+s*d/2,y,z,r*.76,.022,0,24,.005)
 cyl(g,A,x+s*(d*.5+.014),y,z,r*.5,.018,0,24,.005)
}
function rim(g,x,y,z,r,inside,h,c,inner=dark){
 // polished open sleeve on +Y
 let n=32;for(let j=0;j<n;j++){
  let a=2*pi*j/n,b=2*pi*(j+1)/n
  let p=(w,s,t)=>[x+w*C(t),y+s,z+w*S(t)]
  face3(g,c,[p(r,0,b),p(r,0,a),p(r,h,a),p(r,h,b)])
  face3(g,c,[p(r,h,b),p(r,h,a),p(inside,h,a),p(inside,h,b)],[0,1,0])
  face3(g,inner,[p(inside,h,b),p(inside,h,a),p(inside,0,a),p(inside,0,b)])
 }
 cyl(g,inner,x,y,z,inside,.008,1,28,.001)
}


// Keep the trim geometrically rigid, switching its reference frame via a rigid
// world-space composition.  A zero-size visibility key only while out of shot.
const prodQ=([x,y,z,w],[a,b,c,d])=>[w*a+x*d+y*c-z*b,w*b+y*d+z*a-x*c,w*c+z*d+x*b-y*a,w*d-x*a-y*b-z*c]
function positionTrim(list,t){
 const id=27
 const add=(v,w)=>v.map((x,k)=>x+w[k])
 const world=i=>{
  let l=list[i],p=l.slice(0,3),q=l.slice(3,7),j=parts[i].parent
  if(j<0)return [p,q]
  let [r,s]=world(j)
  return [add(r,vector(s,p)),prodQ(s,q)]
 }
 if(t<1.04)return list
 const [deck,rot]=world(26),inv=[-rot[0],-rot[1],-rot[2],rot[3]]
 let p,orientation,shown=1
 if(t<3){
  const lift=step(t,1.04,1.81),out=step(t,1.58,2.82)
  p=[-1.8*out,1.343+1.04*lift+5.72*out,-2.5-.124*lift-.36*out]
  orientation=quat(.045*lift-.16*out,.37*out,-.15*out)
  if(t>2.76)shown=.00001
 }else if(t<25.9){
  p=[0,9.4,-2.55];orientation=[0,0,0,1];shown=.00001
 }else{
  const [hand,r]=world(24),inbound=1-step(t,26.13,27.49),place=1-step(t,27.32,28.02)
  const target=prodQ(r,prodQ([.5,.5,.5,.5],quat(.092,0,0)))
  const pivot=add(hand,vector(r,[.275,-.147,.338+.82*place]))
  orientation=prodQ(quat(.21*inbound,-.52*inbound,.39*inbound),target)
  p=add(add(pivot,vector(orientation,[0,-.01,-.527])),[-9.3*inbound,.34*inbound+.53*S(pi*inbound),1.1*inbound])
  if(t<26.06)shown=.00001
 }
 list[id]=[...vector(inv,p.map((a,k)=>a-deck[k])),...prodQ(inv,orientation),shown]
 return list
}

// ── head ──
// Neck pivot at (0,0,0), +Z towards the nose. Geometry in the neck's frame.
function sunHead(g) {
  const cap=mat(0x343945,.31,.244), rim=mat(0x414653,.36,.22),
        edge=mat(0x232933,.23,.26), seam=mat(0x10151f,.17,.32),
        face=mat(0xdde1e3,.49,.30), cheek=mat(0xbfc7ce,.46,.32),
        mouth=mat(0x616672,.32,.37), eyes=mat(0x83eaf5,.059,.186),
        glint=mat(0xc9faff,.07,.23), yellow=mat(0xffb619,.10,.247);
  const unit=a=>{let n=Math.hypot(...a);return a.map(q=>q/n)};
  function facet(c,p,s=1) {
    if(s<0)p=p.map(([x,y,z])=>[-x,y,z]).reverse();
    let [x,y,z]=p[0], [a,b,h]=p[1], [l,m,k]=p[2];
    a-=x;b-=y;h-=z;l-=x;m-=y;k-=z;
    let n=unit([b*k-h*m,h*l-a*k,a*m-b*l]);
    const vs=p.map(q=>vert(g,c,q,n));
    for(let i=2;i<vs.length;i++)parts[g.i].indices.push(vs[0],vs[i-1],vs[i]);
  }
  function mirror(p,s,c,pts,z,d,r=.003) {
    const xy=pts.map(([x,y])=>[s*x,y]);
    if(s<0)xy.reverse();
    plate(p,c,xy,z,d,r);
  }
  // Curved lower helmet. The recess in the nape sits just above the neck ring.
  cyl(g,edge,0,.062,-.038,.185,.094,1,32,.009);
  cyl(g,rim,0,.121,-.034,.225,.049,1,40,.009);
  const collars=[
    [.123,.189,.198,-.033],[.152,.247,.25,-.045],
    [.189,.254,.262,-.053],[.373,.263,.282,-.054],
    [.404,.27,.283,-.056],[.409,.279,.29,-.055],
    [.423,.282,.29,-.055],[.478,.29,.289,-.052],[.492,.283,.28,-.048]
  ];
  function rimBand(c,rows,minA,maxA,n) {
    let last;
    for(let i=0;i<rows.length;i++) {
      let [y,w,d,z]=rows[i], r=[];
      let [dy,dx,dz,dd]=rows[i?i-1:i].map((x,k)=>rows[i+1<rows.length?i+1:i][k]-x);
      for(let j=0;j<=n;j++) {
        let a=minA+(maxA-minA)*j/n;
        r.push(vert(g,c,[w*S(a),y,z+d*C(a)],unit([d*S(a)*dy,-d*S(a)*S(a)*dx-w*C(a)*(dd+C(a)*dz),w*C(a)*dy])));
        if(j&&last)quad(g,last[j-1],last[j],r[j],r[j-1]);
      }
      last=r;
    }
  }
  rimBand(cap,collars,0,pi*2,56);
  rimBand(rim,[[.402,.271,.284,-.056],[.410,.284,.293,-.052],[.464,.294,.296,-.053],[.483,.29,.295,-.052],[.49,.285,.291,-.052]],0,2*pi,56);
  for(const s of [-1,1])for(let k=0;k<2;k++){
    let y=.268+.066*k;
    let r=[[y,.265,.28,-.054],[y+.009,.269,.286,-.054],[y+.024,.269,.288,-.054],[y+.029,.265,.28,-.054]];
    rimBand(seam,r,pi+(s>0?.337:-.974),pi+(s>0?.974:-.337),18);
  }
  cyl(g,cap,0,.477,-.055,.274,.083,1,44,.009);
  cyl(g,cap,0,.464,-.082,.248,.09,1,44,.007);
  rimBand(cap,[[.464,.24,.258,-.07],[.488,.262,.273,-.071],[.518,.26,.273,-.065],[.548,.259,.272,-.061],[.559,.236,.265,-.055]],0,pi*2,56);
  // Compound dome with two recessed mould lines running fore to aft.
  const profile=[0,.125,.25,.375,.50,.625,.74,.79,.818,.833,.853,.872,.899,.96,1.07,1.18,1.29,1.4,1.49,1.566];
  const arcs=[...profile.slice(1).reverse().map(x=>-x),...profile];
  let last;
  for(let j=0;j<=28;j++) {
    let r=[],b=pi*j/28;
    for(let i=0;i<arcs.length;i++){
      const a=arcs[i], grooved=Math.abs(a)>=.833&&Math.abs(a)<=.853;
      const v=grooved?.96:1;
      let point=[.287*S(a),.479+.325*C(a)*S(b)*v,-.026+.31*C(a)*C(b)*v];
      let normal=unit([S(a)/.287,C(a)*S(b)/.325,C(a)*C(b)/.31]);
      r.push(vert(g,grooved?seam:cap,point,normal));
      if(last&&i)quad(g,last[i-1],last[i],r[i],r[i-1]);
    }
    last=r;
  }
  // Raised central crest swept over the crown. A tapered nose overlaps the visor.
  const linBack=t=>Math.min(1,Math.max(0,t-1));
  let prev;
  for(let j=0;j<=34;j++) {
    let b=-.082+3.02*j/34;
    let row=[],endcap=[];
    for(let [x,h,n] of [[-.053,-.043,-1],[-.052,.011,-1],[-.043,.020,-.7],[-.034,.026,-.1],[.034,.026,.1],[.043,.020,.7],[.052,.011,1],[.053,-.043,1]]){
      let a=1-.224*Math.min(1,b/2.9);
      let q=[x*a,.479+(.325+h)*S(b),-.026+(.313+h+.020*Math.exp(-b*b*11)-.006*linBack(b))*C(b)];
      endcap.push(q);
      let m=Math.sqrt(Math.max(0,1-n*n));
      row.push(vert(g,rim,q,[n,m*S(b),m*C(b)]));
      let i=row.length-1;
      if(prev&&i)quad(g,prev[i-1],prev[i],row[i],row[i-1]);
    }
    if(j===0)facet(rim,[[-.053,.452,.237],[.053,.452,.237],[.046,.452,.317],[-.046,.452,.317]]);
    if(j===34)facet(rim,endcap.reverse());
    prev=row;
  }
  box(g,rim,0,.466,.294,.102,.052,.063,.008);
  box(g,edge,0,.469,.326,.052,.014,.005,.002);
  // Cross sections define the cheek planes and jaw. Keep the hard faceted highlights.
  const cuts=[
    [.037,.081,.272,.267,.227,.115],[.059,.112,.299,.295,.241,.101],
    [.121,.143,.305,.299,.245,.097],[.159,.147,.301,.297,.245,.095],
    [.186,.148,.301,.298,.247,.096],[.259,.155,.30,.295,.248,.098],
    [.32,.182,.304,.288,.242,.099],[.371,.193,.307,.29,.235,.10],
    [.428,.194,.306,.287,.231,.102],[.454,.166,.294,.273,.214,.126]];
  const jaw=cuts.map(([y,w,n,a,b,c])=>[[0,y,n],[w*.53,y,a],[w,y,b],[w*.93,y,c],[0,y,c]]);
  for(let s of [-1,1]){
    for(let j=1;j<jaw.length;j++){
      let a=jaw[j-1],b=jaw[j];
      for(let i=0;i<4;i++){
        const color=i>1?cheek:face;
        facet(color,[a[i],a[i+1],b[i+1],b[i]],s)
      }
    }
    facet(cheek,jaw[0].slice().reverse(),s);
    // Forehead guard is deeper at the nose and rakes up towards the ears.
    const brow=group(g,0,0,.299,0,s*.353);
    mirror(brow,s,cap,[[-.004,.399],[.086,.405],[.254,.458],[.277,.491],[.261,.519],[0,.502]],-.037,.115,.008);
    mirror(brow,s,edge,[[0,.403],[.102,.41],[.26,.457],[.254,.474],[.092,.432],[0,.428]],.019,.008,.002);
    for(let j=0;j<2;j++)cyl(brow,edge,s*(.2+j*.027),.465+.006*j,.022,.008,.006,2,12,.001);
    // Recessed split eye band. Outer corners are higher than inner corners.
    const lens=group(g,0,0,.324,0,s*.324);
    mirror(lens,s,seam,[[.036,.347],[.145,.353],[.213,.426],[.189,.463],[.036,.413]],-.011,.034,.005);
    mirror(lens,s,eyes,[[.052,.357],[.136,.369],[.184,.409],[.053,.387]],.006,.007,.002);
    mirror(lens,s,glint,[[.057,.37],[.136,.384],[.161,.397],[.057,.385]],.010,.003,.001);
    mirror(lens,s,edge,[[.015,.407],[.189,.454],[.177,.466],[.014,.443]],.009,.012,.003);
    // Slender bridge, chin spur and slight break along the mouth.
    facet(face,[[0,.213,.354],[.022,.219,.349],[.031,.388,.333],[0,.406,.331]],s);
    facet(cheek,[[.022,.219,.349],[.041,.224,.297],[.045,.411,.303],[.031,.388,.333]],s);
    facet(cheek,[[0,.213,.354],[0,.207,.293],[.041,.224,.297],[.022,.219,.349]],s);
    facet(mouth,[[0,.166,.312],[.064,.163,.303],[.073,.167,.30],[.023,.176,.31],[0,.176,.312]],s);
    facet(face,[[0,.141,.309],[.04,.145,.305],[.064,.163,.303],[0,.166,.312]],s);
    facet(face,[[0,.029,.333],[.042,.033,.331],[.033,.102,.311],[0,.103,.31]],s);
    facet(cheek,[[.042,.033,.331],[.05,.039,.263],[.032,.104,.292],[.033,.102,.311]],s);
    facet(cheek,[[0,.029,.333],[0,.036,.244],[.05,.039,.263],[.042,.033,.331]],s);
    facet(cheek,[[0,.103,.31],[.033,.102,.311],[.034,.103,.284],[0,.104,.284]],s);
    // Ear surround and inset yellow vanes. Each vane sits in its own open recess.
    const wing=group(g,s*.161,0,.183,0,s*.407);
    const shape=[[0,.103],[.028,.096],[.274,.215],[.287,.242],[.302,.674],[.279,.68],[.205,.57],[.05,.492],[.004,.321]];
    mirror(wing,s,cap,shape,-.017,.13,.011);
    mirror(wing,s,rim,[[.008,.121],[.033,.111],[.263,.223],[.28,.263],[.292,.662],[.278,.661],[.203,.558],[.027,.464]],.046,.022,.006);
    mirror(wing,s,seam,[[.043,.153],[.248,.247],[.26,.552],[.245,.573],[.054,.467]],.057,.014,.005);
    const blades=[
      [[.055,.183],[.211,.251],[.055,.219]],
      [[.054,.236],[.232,.271],[.236,.321],[.055,.289]],
      [[.055,.302],[.238,.337],[.239,.384],[.056,.354]],
      [[.056,.370],[.24,.400],[.243,.452],[.056,.421]],
      [[.057,.436],[.245,.466],[.246,.531],[.058,.458]]];
    for(let [j,b] of blades.entries())mirror(wing,s,yellow,b,.066,.015,.003);
    mirror(wing,s,edge,[[.042,.151],[.248,.246],[.256,.558],[.047,.46]],-.084,.014,.005);
    mirror(wing,s,rim,[[.062,.184],[.225,.257],[.232,.515],[.062,.444]],-.093,.008,.003);
    mirror(wing,s,cap,[[.078,.207],[.211,.269],[.219,.49],[.078,.434]],-.099,.007,.003);
    // Cheek uprights overlap the inner edge of the ear fins.
    mirror(g,s,cap,[[.142,.096],[.176,.084],[.209,.113],[.214,.442],[.198,.453],[.151,.287]],.187,.14,.011);
    mirror(g,s,rim,[[.16,.103],[.189,.102],[.201,.396],[.18,.336],[.159,.273]],.254,.023,.006);
    cyl(g,edge,s*.246,.35,.053,.118,.055,0,24,.009);
  }
}

// ── shin ──
// Sunstreaker shin, relief drafted in local panel coordinates.
function sunShin(g,s){
  const u=.00190, X=x=>(x-259)*u*s, Y0=y=>(440-y)*u;
  const gold=mat(0xf4b722,.29,.28), lip=mat(0xf8c744,.30,.30),
        amber=mat(0xa9620d,.18,.40), dark=mat(0x151a23,.22,.39),
        gun=mat(0x394151,.42,.31), ridge=mat(0x414a59,.41,.30),
        channel=mat(0x222834,.24,.36), piston=mat(0x485163,.50,.26);
  function shape(c,px,b,t,r=.005){
    const q=px.map(([x,y])=>[X(x),Y0(y)]);
    const dir=q.reduce((sum,[x,y],i)=>{let [xx,yy]=q[(i+1)%q.length];return sum+x*yy-y*xx},0);
    plate(g,c,dir>0?q:q.reverse(),(b+t)/2,t-b,r)
  }
  function rect(c,x,y,w,h,b,t,r=.005){
    box(g,c,X(x),Y0(y),(b+t)/2,u*w,u*h,t-b,r)
  }
  function disk(c,x,y,r,b,t,n=16){
    cyl(g,c,X(x),Y0(y),(b+t)/2,u*r,t-b,2,n,.003)
  }
  // Chamfered recesses with a narrow moulded edge.
  function slot(x1,y1,x2,y2,width,z){
    const dx=x2-x1,dy=y2-y1,len=Math.hypot(dx,dy),a=-s*Math.atan2(dy,dx);
    let f=group(g,X((x1+x2)*.5),Y0((y1+y2)*.5),z,0,0,a);
    box(f,ridge,0,0,-.001,u*(len+6),u*(width+6),.007,.003);
    box(f,dark,0,0,.002,u*len,u*width,.005,.0024)
  }
  // The outer rim has one long dark rail and an ochre hinge on its inner edge.
  shape(Y,[[31,125],[92,44],[448,44],[494,88],[494,863],[31,863]],0,.027,.01);
  rect(channel,291,503,398,716,.02,.040,.006);
  shape(gold,[[45,94],[82,46],[93,46],[93,861],[45,861]],.022,.079,.008);
  shape(gold,[[84,49],[361,48],[445,48],[495,79],[495,155],[83,155]],.023,.076,.007);
  shape(gold,[[350,59],[382,32],[445,32],[487,75],[350,75]],.032,.075,.004);
  shape(lip,[[344,72],[423,72],[442,88],[344,88]],.074,.079,.003);
  shape(amber,[[344,71],[419,71],[429,77],[344,77]],.077,.081,.001);
  rect(gun,474,539,50,636,.037,.082,.006);
  rect(channel,474,776,47,19,.078,.085,.002);
  for(let y of [126,194]){
    if(y===126)rect(gold,442,159,107,153,.043,.093,.009);
    disk(amber,442,y,27,.092,.097);
    disk(lip,442,y,23,.095,.106);
    disk(gold,442,y,17,.105,.108);
  }
  // Cap above the kneecap, two charcoal tread tabs and three narrow ribs.
  shape(gun,[[111,32],[352,29],[340,119],[123,121]],.028,.092,.007);
  rect(dark,231,79,217,7,.088,.095,.003);
  for(let x of [197,265])rect(ridge,x,57,52,82,.088,.128,.008);
  disk(dark,313,100,5,.092,.094,10);
  for(let x of [239,269,299])rect(lip,x,139,11,36,.065,.089,.005);
  // Ribbed yellow hinge along the inside.
  shape(gold,[[15,394],[47,348],[52,455],[15,455]],.014,.070,.004);
  disk(amber,36,405,9,.069,.072,10);
  cyl(g,gold,X(36),Y0(653),.045,.037,414*u,1,12,.004);
  for(let y of [467,500,615,644,744,772]){
    cyl(g,amber,X(36),Y0(y),.045,.039,4*u,1,12,.002);
    cyl(g,lip,X(36),Y0(y+11),.045,.040,14*u,1,12,.003)
  }
  for(let y of [560,691,829])rect(gold,44,y,60,65,.032,.089,.006);
  // Side cylinders, including turned collars and tapered end caps.
  function strut(x){
    let f=group(g,X(x),0,.062),last=null;
    let profile=[[703,19],[693,31],[657,31],[649,23],[638,21],[627,22],[621,26],
      [615,26],[611,32],[492,32],[479,24],[467,23],[461,32],[446,31],[405,18],[395,12]];
    for(let i=0;i<profile.length;i++){
      let [y,r]=profile[i], ring=[];
      let [a,b]=profile[Math.max(0,i-1)],[c,d]=profile[Math.min(profile.length-1,i+1)];
      let slope=(d-b)/(a-c),inv=1/Math.hypot(slope,1);
      for(let j=0;j<16;j++){
        let th=j*pi/8;
        ring.push(vert(f,piston,[C(th)*u*r,Y0(y),S(th)*u*r],[C(th)*inv,-slope*inv,S(th)*inv]))
      }
      if(last)for(let j=0;j<16;j++){let k=(j+1)%16;quad(f,last[j],ring[j],ring[k],last[k])}
      if(i===0||i===profile.length-1){
        const n=[0,i===0?-1:1,0],center=vert(f,piston,[0,Y0(y),0],n), rim=[];
        for(let j=0;j<16;j++)rim.push(vert(f,piston,[C(j*pi/8)*u*r,Y0(y),S(j*pi/8)*u*r],n));
        for(let j=0;j<16;j++){
          const k=(j+1)%16;
          parts[f.i].indices.push(center,rim[i?k:j],rim[i?j:k])
        }
      }
      last=ring
    }
    rect(channel,x,526,17,39,.108,.124,.004);
  }
  strut(132);strut(416);
  // Three-stage central ram with a deep guide slot.
  function barrel(x1,x2,y1,y2,r){
    let f={i:g.i,t:(x,y,z)=>g.t(x,y,.059+z*.55),r:(x,y,z)=>{let m=Math.hypot(x,y,z/.55);return g.r(x/m,y/m,z/.55/m)}};
    cyl(f,gun,X((x1+x2)/2),Y0((y1+y2)/2),0,r*u,u*(y2-y1),1,20,.005)
  }
  barrel(231,315,324,387,43);barrel(219,327,375,508,54);
  shape(gun,[[221,503],[325,503],[291,609],[248,609]],.036,.090,.007);
  shape(ridge,[[251,495],[294,495],[283,592],[261,592]],.083,.108,.006);
  slot(272,430,272,489,10,.114);
  shape(gun,[[196,155],[346,155],[327,232],[214,232]],.034,.077,.007);
  shape(dark,[[220,155],[322,155],[308,202],[230,202]],.073,.080,.004);
  rect(channel,270,175,62,40,.077,.084,.004);
  shape(ridge,[[232,257],[314,257],[329,287],[214,287]],.038,.079,.004);
  rect(gun,271,309,116,46,.036,.100,.006);
  // Opposing diagonal castings, flanking the piston and toe latch.
  for(let d of [-1,1]){
    let at=x=>273+d*(x-273);
    let mirrored=(c,pts,b,t,r)=>shape(c,pts.map(([x,y])=>[at(x),y]),b,t,r);
    mirrored(gun,[[345,243],[449,183],[449,263],[373,309]],.038,.083,.007);
    slot(at(378),281,at(426),248,15,.083);
    mirrored(gun,[[367,356],[448,305],[448,391],[367,391]],.039,.069,.004);
    mirrored(gun,[[370,375],[392,375],[375,547],[366,546]],.039,.061,.005);
    mirrored(gun,[[333,490],[378,509],[361,570],[318,544]],.037,.072,.005);
    disk(ridge,at(356),523,11,.07,.089,12);
    mirrored(ridge,[[339,549],[378,566],[382,681],[307,645]],.034,.085,.007);
    slot(at(325),649,at(351),613,11,.085);
    mirrored(gun,[[298,770],[375,730],[447,729],[447,839],[296,861]],.032,.068,.005);
    mirrored(gun,[[299,795],[448,786],[448,860],[299,860]],.032,.060,.003);
    slot(at(315),792,at(315),842,12,.069);
    slot(at(347),778,at(402),751,11,.068);
    disk(channel,at(418),810,20,.068,.071,12);
    disk(ridge,at(418),810,16,.070,.076,12)
  }
  shape(gun,[[250,609],[290,609],[320,663],[293,686],[250,686],[223,663]],.036,.080,.006);
  rect(gun,271,709,46,62,.035,.079,.005);
  // Exposed flush steel hinge pin set into its raised boss.
  disk(gun,445,368,55,.040,.108,24);
  disk(dark,445,368,36,.106,.112,20);
  disk(M,445,368,31,.110,.122,20);
  disk(A,445,368,27,.121,.125,20)
}

// ── well ──
// Hollow calf casting. In car coordinates the back of the shin faces +Y.
function sunWell(g,s){
  const panel=(c,pts,y=.841,d=.054,r=.007)=>top(g,c,pts.map(([x,z])=>[x*s,z]),y,d,r);
  const block=(c,x,y,z,w,h,l,r=.007)=>box(g,c,s*x,y,z,w,h,l,r);
  const rod=(c,x,y,z,r,h,axis=1,n=20,b=.004)=>cyl(g,c,s*x,y,z,r,h,axis,n,b);
  // Thin lining against the gold shin trim and an angled outer web.
  block(Y,.70,.204,1.096,.926,.068,1.353,.017);
  for(let i=0;i<3;i++){
    const z=.68+.31*i;
    panel(H,[[.243,z],[1.12,z-.262],[1.12,z-.233],[.243,z+.029]],.239,.016,.003);
  }
  // Hollow side entry for the thigh and swinging yoke.
  side(g,s,Y,[[.124,.188],[1.768,.188],[1.822,.755],[1.608,.884],[.11,.884]],1.186,.073,.013);
  for(let j=0;j<3;j++) {let z=.205+j*.108;side(g,s,H,[[z,.25],[z+.04,.25],[z+.186,.805],[z+.146,.805]],1.129,.062,.005)}
  const cx=.566,cz=.785;
  rod(Y,cx,.806,cz,.168,.074);rod(O,cx,.769,cz,.102,.007);rod(cut,cx,.765,cz,.079,.007);
  // Ankle bridge. The narrow cheeks lead into the separate toe fork.
  side(g,s,Y,[[1.636,.228],[1.857,.228],[1.938,.447],[1.913,.636],[1.695,.817],[1.641,.813]],.749,.755,.014);
  for(let x of [.363,1.004]){
    side(g,s,Y,[[1.661,.24],[1.768,.248],[2.051,.448],[2.051,.574],[1.755,.783],[1.672,.756]],x,.145,.01);
    rod(Y,x,.528,1.85,.17,.154,0);
    side(g,s,H,[[1.664,.317],[1.677,.278],[1.736,.277],[1.736,.473],[1.679,.473],[1.666,.424]],x-.081,.017,.004);
  }
  rod(Y,.697,.517,1.86,.187,.53,0);
  rod(H,.659,.517,1.86,.198,.054,0);
  // Rear shell, including the taper visible below the circular socket.
  panel(Y,[[.224,.275],[.32,.211],[.32,.841],[.224,.854]]);
  panel(Y,[[.318,.211],[.355,.153],[1.079,.153],[1.079,.854],[.318,.854]]);
  panel(Y,[[.224,.851],[1.08,.851],[1.08,1.249],[.363,1.249],[.224,.976]]);
  panel(Y,[[.36,1.246],[1.08,1.246],[1.08,1.508],[.36,1.508]]);
  const line=(c,x,z,w,l,h=.023,y=.873)=>block(c,x,y,z,w,h,l,.004);
  const emboss=(c,pts,y=.874,d=.027)=>panel(c,pts,y,d,.004);
  // Recess, three small tabs and the angled ribs above the socket.
  line(H,.684,.191,.642,.041);
  for(let j=-1;j<=1;j++)line(H,.626+j*.078,.238,.029,.067);
  line(O,.645,.38,.315,.182,.023,.863);
  line(cut,.645,.38,.225,.084,.013,.875);
  line(E,.645,.408,.224,.018,.009,.884);
  for(let i of [-1,1]){
    line(H,.645,.38+i*.068,.296,.039,.045,.882);
    line(Y,.645+i*.132,.38,.036,.143,.047,.881);
  }
  for(let i=0;i<4;i++){
    const z=.328+i*.061;
    emboss(H,[[.267,z],[.444,z-.077],[.444,z-.043],[.267,z+.033]]);
  }
  emboss(H,[[.808,.422],[.926,.255],[.964,.255],[.847,.422]]);
  line(H,.645,.528,.792,.045);
  line(O,.634,.558,.773,.015,.012,.869);
  // Fine grille slots on each side, with a broader raised boss outside.
  for(let j=0;j<8;j++)line(j%2?Y:H,.32,.606+j*.042,.131,.017,.024);
  for(let j=0;j<3;j++)line(H,.928,.644+j*.101,.184,.044,.035);
  emboss(Y,[[.977,.567],[1.067,.567],[1.067,.882],[.977,.882]],.885,.045);
  // Flange and cylindrical accessory socket. Shadow is recessed below the lip.
  rod(Y,cx,.881,cz,.221,.05,1,32,.006);
  rim(g,s*cx,.904,cz,.198,.136,.086,Y,O);
  rod(cut,cx,.917,cz,.132,.006,1,28,.001);
  rod(E,cx,.921,cz,.102,.006,1,28,.001);
  // Two lower bays and the zigzag gusset by the inner chamfer.
  line(H,.646,1.214,.04,.473);
  line(O,.614,1.214,.015,.471,.011,.871);
  emboss(H,[[.38,1.215],[.414,1.211],[.414,1.45],[.38,1.45]]);
  emboss(H,[[.245,.951],[.295,.951],[.414,1.214],[.376,1.238]]);
  for(let i=0;i<3;i++){
    const z=1.017+i*.059,x=.341+i*.031;
    emboss(H,[[x,z],[.559,z-.055],[.559,z-.028],[x+.014,z+.024]]);
  }
  line(H,.50,1.362,.2,.029);
  rod(Y,.509,.89,1.263,.049,.05,1,12);
  rod(H,.509,.916,1.263,.027,.012,1,12);
  emboss(O,[[.724,1.116],[.773,1.058],[.932,1.058],[.932,1.439],[.724,1.439]]);
  emboss(Y,[[.738,1.116],[.777,1.069],[.922,1.069],[.922,1.427],[.738,1.427]],.892,.031);
  line(H,.688,1.461,.613,.037);
}

// ── wheel ──
// Local Z of the rim points outboard. The three cooling slots are separate
// openings in the centre web. The five rolled rectangular pockets sit above it.
function sunWheel(g,s) {
  const f=group(g,0,0,0,0,s*pi/2);
  const tire=mat(0x30303b,.024,.455), bead=mat(0x24242d,.04,.415),
        rim=mat(0xc2c2c7,.75,.255), lip=mat(0xe4e4e9,.8,.195),
        inset=mat(0x646370,.58,.35), well=mat(0x3a3943,.42,.44),
        metal=mat(0xb4b2af,.61,.32), inside=mat(0x79431b,.14,.54);
  // Turned cross sections. Rows list radius, offset, normal tilt and
  // material of the next band. Axis is always local Z.
  function turn(profile,count=60) {
    for(let j=1;j<profile.length;j++){
      const lo=profile[j-1], hi=profile[j];
      if(lo[3]==null)continue;
      const ring=([r,z,tilt])=>Array.from({length:count},(_,i)=>{
        const a=i*2*pi/count, n=tilt*pi/180;
        return vert(f,lo[3],[r*C(a),r*S(a),z],[C(n)*C(a),C(n)*S(a),S(n)]);
      });
      const l=ring(lo),h=ring(hi);
      for(let i=0;i<count;i++){const k=(i+1)%count;quad(f,l[i],l[k],h[k],h[i])}
    }
  }
  turn([
    [.364,-.092,-177,bead],[.38,-.122,-131,tire],[.398,-.131,-103,tire],
    [.468,-.1325,-86,tire],[.492,-.127,-59,tire],[.507,-.111,-31,tire],
    [.513,-.09,-9,tire],[.514,-.066,0,tire],[.514,.066,0,tire],
    [.512,.084,10,tire],[.506,.101,29,tire],[.493,.116,54,tire],
    [.469,.125,78,tire],[.449,.126,92,tire],[.422,.12,110,bead],
    [.407,.113,129,bead],[.402,.105,171,bead],[.401,.091,180,bead],
    [.38,.076,163,bead],[.364,-.092,183]
  ]);
  // Recessed back of the wheel, moulded hub and six inner webs.
  turn([[.088,-.102,-53,bead],[.123,-.029,-11,bead],[.128,-.02,-89,bead],
        [.351,-.02,-90,bead],[.357,-.023,-158,bead],[.367,-.1,-174,bead],
        [.379,-.117,-129,bead],[.391,-.119,-81]],36);
  cyl(f,bead,0,0,-.069,.087,.123,2,24,.004);
  cyl(f,well,0,0,-.128,.067,.009,2,16,.002);
  cyl(f,T,0,0,-.131,.041,.003,2,16,.001);
  for(let i=0;i<6;i++)box(group(f,0,0,0,0,0,pi*i/3),bead,.23,0,-.037,.267,.017,.058,.005);
  turn([[.373,-.079,0,inset],[.406,.081,0,inset],[.403,.105,31,lip],
        [.397,.115,65,lip],[.39,.116,105,rim],[.382,.11,145,rim],
        [.376,.097,96,rim],[.2,.097,90]]);
  // Circular openings with curved ends and shadowed gold behind the hub.
  cyl(f,inside,0,0,.018,.222,.02,2,36,.003);
  turn([[.2,.097,90,rim],[.196,.091,180,well],[.196,.026,180],
        [.114,.026,0,well],[.114,.092,10,inset],[.11,.097,90]]);
  // For the inner web, use winding on every radial strip so the deep
  // casting remains readable at grazing angles.
  for(let k=0;k<3;k++){
    const twist=.37+2*pi*k/3;
    const p=group(f,0,0,0,0,0,twist);
    const start=.428, end=2*pi/3-start;
    for(let i=0;i<13;i++){
      const a=start+(end-start)*i/13,b=start+(end-start)*(i+1)/13;
      function corner(r,t,z){return vert(p,rim,[r*C(t),r*S(t),z],[0,0,1])}
      quad(p,corner(.109,a,.09725),corner(.201,a,.09725),corner(.201,b,.09725),corner(.109,b,.09725));
    }
    for(let [a,sgn] of [[start,1],[end,-1]]){
      const n=[S(a)*sgn,-C(a)*sgn,0],pts=[[.114,.028],[.196,.028],[.199,.097],[.115,.097]];
      if(sgn<0)pts.reverse();
      quad(p,...pts.map(([r,z])=>vert(p,well,[r*C(a),r*S(a),z],n)));
    }
  }
  cyl(f,rim,0,0,.079,.113,.036,2,48,.003);
  const polygon=(n,r)=>Array.from({length:n},(_,i)=>[r*C(2*pi*i/n),r*S(2*pi*i/n)]);
  plate(f,inset,polygon(6,.091),.097,.014,.003);
  plate(f,metal,polygon(5,.079),.109,.022,.005);
  // Five stepped sockets. Outer edge flows into the disc, concave walls
  // return to a darker metallic floor. Softly chamfered rectangular corners.
  for(let i=0;i<5;i++){
    const p=group(f,0,0,0,0,0,.011+2*pi*i/5);
    const path=[
      [.094,.104,.055,.096,84,rim],
      [.089,.097,.052,.105,38,rim],
      [.086,.094,.050,.122,21,lip],
      [.080,.089,.047,.130,59,lip],
      [.075,.083,.043,.1325,100,rim],
      [.068,.078,.040,.127,148,inset],
      [.063,.073,.037,.105,179,well],
      [.060,.070,.035,.099,138,metal],
      [.055,.066,.031,.0986,90]
    ];
    const count=20;
    function loop([w,h,r,z,tilt],color){
      const t=tilt*pi/180;
      return Array.from({length:count},(_,j)=>{
        let k=Math.floor(j/5),a=k*pi/2+(j%5)*pi/8;
        const x=.288+(k===0||k===3?w-r:r-w)+r*C(a),
              y=(k<2?h-r:r-h)+r*S(a);
        return vert(p,color,[x,y,z],[C(a)*C(t),S(a)*C(t),S(t)]);
      });
    }
    for(let j=1;j<path.length;j++){
      const col=path[j-1][5],l=loop(path[j-1],col),h=loop(path[j],col);
      for(let u=0;u<count;u++){
        const v=(u+1)%count;quad(p,l[u],l[v],h[v],h[u]);
      }
    }
    const center=vert(p,metal,[.288,0,.0986],[0,0,1]);
    const edge=loop(path[path.length-1],metal);
    for(let j=0;j<count;j++)parts[p.i].indices.push(center,edge[j],edge[(j+1)%count]);
  }
}

// ── joint ──
// Dimensions are expressed in the neutral vehicle frame. Both hinge pins are
// parallel to Y (normal to the gold/graphite shin plate). The shaft centres
// stay coincident with their respective bearing halves for the entire take.
const AX=.995, BX=1.0554, AZ=1.5045, BZ=.8365, pinHeight=.535;
const throwAngle=2*Math.atan2(AZ-BZ,BX-AX);
function kneeAngles(t){
 const open=step(t,19.53,20.50),reach=step(t,20.42,21.47),seat=step(t,21.47,22.40);
 // First swing to the side. The shin lags, then lines up with the lever,
 // then the two seated pieces return inboard as one.
 let drive=throwAngle*.5*open+(throwAngle*.5-.232)*reach+.232*seat;
 let swing=(.117*step(t,19.61,20.37)+.115*step(t,20.48,21.33)-.232*seat);
 return [-drive,drive+swing];
}
function kneeAssembly(hip,s){
 const pad=(p,c,x,y,z,w,h,l,r=.01)=>box(p,c,s*x,y,z,w,h,l,r);
 const bearing=(p,c,x,z,y,r,h,n=28)=>cyl(p,c,s*x,y,z,r,h,1,n,.006);
 const stamp=(p,c,ps,y,d=.021,b=.005)=>top(p,c,ps.map(([x,z])=>[s*x,z]),y,d,b);
 // Squared telescoped thigh ending at the inboard side of the knee clevis.
 pad(hip,O,.585,.559,.048,.409,.385,.472,.038);
 pad(hip,Y,.57,.537,.422,.568,.478,.558,.05);
 pad(hip,O,.572,.54,.702,.52,.437,.05);
 pad(hip,Y,.572,.535,.937,.549,.471,.476,.038);
 pad(hip,Y,.573,.536,1.262,.401,.371,.28,.024);
 for(let y of [.318,.759]){
   pad(hip,H,.577,y,.864,.259,.027,.232);
   pad(hip,Y,.566,y,.399,.326,.026,.337,.012);
   pad(hip,O,.576,y,.581,.261,.018,.026,.005);
 }
 for(let x of [.325,.821])for(let z of [.467,.585])pad(hip,O,x,.53,z,.022,.25,.039,.005);
 bearing(hip,Y,.599,-.035,.521,.212,.445);
 bearing(hip,O,.599,-.035,.287,.102,.04);bearing(hip,M,.599,-.035,.26,.065,.021);
 // Moulded open-backed clevis and three raised ribs on the rear edge.
 pad(hip,Y,.606,.525,1.421,.476,.425,.291,.031);
 pad(hip,H,.596,.518,1.566,.544,.469,.061,.015);
 stamp(hip,O,[[.426,1.356],[.725,1.356],[.773,1.517],[.426,1.517]],.308);
 stamp(hip,Y,[[.461,1.374],[.705,1.374],[.742,1.486],[.462,1.486]],.303,.025);
 for(let j=0;j<3;j++)pad(hip,H,.584,.746,1.323+j*.082,.451,.059,.038,.008);
 // Nested cheeks retain a single rigid, offset connecting rod.
 for(let y of [.338,.732]){
   pad(hip,Y,.828,y,1.478,.359,.117,.265,.018);
   bearing(hip,Y,AX,AZ,y,.143,.117);
 }
 bearing(hip,O,AX,AZ,pinHeight,.085,.538);
 for(let y of [.258,.813])bearing(hip,Silver,AX,AZ,y,.070,.024);
 const link=rig(hip,'thigh'+s,[s*AX,pinHeight,AZ],(m,t)=>[0,s*kneeAngles(t)[0]]);
 let v=group(link,s*(AX+BX)*.5,pinHeight,(AZ+BZ)*.5,0,-s*Math.atan2(BX-AX,AZ-BZ));
 const len=Math.hypot(BX-AX,AZ-BZ);
 box(v,Y,0,0,0,.23,.219,len,.021);
 for(let u of [-1,1]){
   box(v,O,0,.105*u,0,.139,.014,len-.238,.005);
   box(v,H,0,.113*u,0,.077,.02,len-.33,.006);
   box(v,H,.099*u,0,.014,.037,.254,len-.14,.009)
 }
 for(let x of [[AX,AZ],[BX,BZ]]){
   bearing(link,Y,...x,.535,.143,.247);
   bearing(link,H,...x,.536,.15,.052)
 }
 const shin=rig(link,'shin'+s,[s*BX,pinHeight,BZ],(m,t)=>[0,s*kneeAngles(t)[1]]);
 // Lower spindle runs from the silver pivot on the dark panel into the back wall.
 bearing(shin,M,BX,BZ,.536,.077,.674);
 for(let y of [.311,.75]){
   bearing(shin,Y,BX,BZ,y,.132,.159);
   bearing(shin,O,BX,BZ,y,.141,.033)
 }
 return shin;
}

// ── feet ──
// Front fenders become rear heel paddles. Each is a single molded part;
// the separate blue glazing stays on the back of the calf.
function feet(shin,s) {
 const lean=(m,t)=>-s*(.222*m(5)-.185*m(3)+.005*step(t,25.58,27.57))
 const x0=.69*s
 const arch=rig(shin,"ankle"+s,[x0,.833,2.067],(m,t)=>[half*m(7),lean(m,t)])
 const heel=(c,pts,h,d,r=.006)=>top(arch,c,pts.map(([x,z])=>[x*s,z]),h,d,r)
 // Short inner deck, diagonal cut back around the window and a wide
 // outer spur. Contours below follow the curved crown of the fender.
 const rows=[
  // x, rear, forward, outer drop
  [.016,1.862,2.221,.014],[.036,1.836,2.239,.001],[.072,1.833,2.242,0],
  [.691,1.833,2.242,0],[.776,1.827,2.242,0],[.813,1.81,2.242,0],
  [1.109,1.56,2.242,0],[1.137,1.511,2.241,0],[1.15,1.404,2.24,0],
  [1.184,1.37,2.24,.001],[1.223,1.359,2.237,.002],[1.25,1.365,2.203,.003],
  [1.323,1.371,2.163,.006],[1.431,1.387,2.151,.012],
  [1.462,1.391,2.124,.018],[1.484,1.421,2.037,.024],
  [1.493,1.458,1.873,.039],[1.498,1.492,1.78,.059]
 ]
 const skin=group(arch,0,0,0,0,s*half)
 loft(skin,Y,rows.map(([x,a,b,dr])=>{
  let p=(z,h)=>{let w=Math.max(0,Math.min(1,(x-1.22)*30))*Math.max(0,Math.min(1,(z-1.85)*4));return [-s*z,1.17-dr-(.49-.26*w)*Math.pow(Math.max(0,z-1.78),2)-h*(1-.55*w)]}
  let u=a+.023,v=b-.024,mid=q=>u+(v-u)*q
  let ring=[p(a,.05),p(a,.024),p(a+.007,.009),p(u,0)]
  for(let i=1;i<=8;i++)ring.push(p(mid(i/8),0))
  ring.push(p(b-.006,.008),p(b,.02),p(b,.054),p(b-.016,.071))
  for(let i=8;i>=0;i--)ring.push(p(mid(i/8),.077))
  ring.push(p(a+.008,.067))
  return [x,ring]
 }))
 // Underside includes the fixing ribs and small triangular reliefs that
 // are visible from behind once the heel is horizontal.
 heel(Y,[[.051,1.852],[.319,1.852],[.279,1.94],[.075,1.94]],1.078,.043)
 heel(H,[[.085,1.873],[.267,1.873],[.219,1.917],[.098,1.917]],1.055,.017)
 heel(Y,[[.935,1.75],[1.196,1.523],[1.296,1.523],[1.296,1.899],[1.021,1.917]],1.085,.041)
 heel(O,[[1.003,1.741],[1.216,1.565],[1.262,1.565],[1.262,1.867],[1.039,1.884]],1.062,.01)
 heel(Y,[[1.008,1.743],[1.218,1.574],[1.257,1.574],[1.257,1.856],[1.043,1.875]],1.055,.008)
 cyl(arch,Y,s*1.159,1.051,1.721,.062,.016,1,20,.005)
 box(arch,Y,s*1.318,1.064,1.711,.036,.06,.585,.011)
 for(let x of [.268,.616,.878]) {
  side(arch,s,Y,[[1.841,1.09],[2.185,1.021],[2.181,.889],[2.078,.783],[1.999,.799],[1.91,.968]],x,.046,.009)
 }
 // Interleaved hinge knuckles. Pin axis does not move with the glass.
 for(let i=0;i<5;i++){
  let x=.355+i*.136,part=i%2?shin:arch
  cyl(part,i%2?O:Y,s*x,.833,2.067,.099,.132,0,26,.009)
  if(i%2)box(part,Y,s*x,.777,1.944,.11,.184,.246,.024)
  else box(part,Y,s*x,.927,2.067,.111,.262,.188,.022)
 }
 cyl(shin,O,s*.626,.833,2.067,.049,.709,0,24,.004)
 for(let a of all)cyl(shin,M,s*(.626+a*.36),.833,2.067,.038,.013,0,18,.004)
 // The bottom strip of windshield belongs to the calf, not the foot.
 let lowerWindow=group(shin,0,1.177,1.363,.018)
 let pane=[[.014,.003],[1.092,.003],[1.106,.036],[1.106,.155],[.787,.436],[.043,.436],[.014,.408]].map(([x,z])=>[x*s,z])
 top(lowerWindow,Y,pane,-.049,.107,.014)
 top(lowerWindow,glass,pane,.007,.016,.005)
 box(shin,Y,s*.7,.99,1.473,.715,.225,.226,.032)
 for(let x of [.356,.785,1.033])box(shin,Y,s*x,.948,1.524,.06,.286,.308,.012)
 // Lower return linkage at the shin guard.
 box(shin,Y,s*.659,.186,1.752,1.063,.182,.172,.023)
 box(shin,H,s*.655,.098,1.738,1.048,.05,.081,.011)
 cyl(shin,O,s*.249,.091,1.83,.071,.011,1)
 cyl(shin,E,s*.249,.085,1.83,.052,.009,1)
 const toe=rig(shin,"toe"+s,[x0,.628,1.812],(m,t)=>[1.183*m(8)-.05*m(7),lean(m,t)])
 // Toe is a double skin around a hollow body. The badge flips down
 // while the second row of lamps on the underside becomes visible.
 const bonnet=z=>1.055-(z-2.263)*.469, sole=z=>.17+.305*(z-2.286)
 const arc=Math.atan(.469)
 const fwd=[[2.263,1.415],[2.308,1.446],[2.391,1.46],[2.505,1.438],[2.754,1.373],[3.005,1.236],[3.103,1.136]]
 fair(toe,s,Y,fwd.map(([z,x])=>[z,.01,x,bonnet(z)-Math.min(.072,.014+(z-2.263)*.414),bonnet(z),Math.min(.019,.004+(z-2.263)*.146)]),.019)
 fair(toe,s,Y,[[2.27,1.107],[2.302,1.147],[2.489,1.151],[2.506,1.434],[2.754,1.373],[3.005,1.236],[3.103,1.136]].map(([z,x])=>[z,.01,x,sole(z),sole(z)+.068]),.015)
 fair(toe,s,Y,[[2.158,1.367,1.427,1.123,1.139],[2.168,1.350,1.431,1.109,1.131],[2.197,1.296,1.432,1.09,1.118],[2.237,1.258,1.428,1.062,1.082],[2.267,1.233,1.416,1.039,1.053]],.005)
 // Inner wall inset slightly from the centre seam, with a circular boss and stop tab.
 const wedge=[[2.4,.23],[3.083,.422],[3.083,.632],[2.645,.838],[2.439,.656]]
 side(toe,s,Y,wedge,.117,.128,.013)
 side(toe,s,Y,[[2.395,.225],[2.42,.49],[2.516,.569],[2.68,.535],[2.919,.382],[2.867,.343]],.068,.083,.011)
 cyl(toe,O,s*.024,.417,2.536,.098,.016,0,28,.005)
 cyl(toe,E,s*.017,.417,2.536,.078,.011,0,28,.005)
 for(let i=1;i<4;i++)side(toe,s,Y,[[2.38,.25],[3.075,.44],[3.09,.617],[2.433,.925]],.165+.254*i,.049,.011)
 box(toe,Y,s*.732,.545,2.985,.937,.239,.176,.025)
 // Wheel cutout continues from upper to lower skin, with an arced trailing lip.
 fair(toe,s,Y,[[2.381,1.123,1.451,.921,.966],[2.411,1.123,1.45,.875,.945],[2.458,1.126,1.441,.785,.92],[2.487,1.129,1.434,.69,.907],[2.502,1.129,1.434,.512,.903],[2.516,1.129,1.431,.282,.896],[2.754,1.115,1.373,.338,.817],[3.005,1.038,1.236,.402,.699],[3.096,.987,1.142,.431,.643]],.019)
 // Nose rolled edge and the two sets of lamps.
 fair(toe,s,J,[[3.061,.009,1.178,.403,.654],[3.119,.009,1.142,.434,.638],[3.156,.009,1.102,.465,.582]],.016)
 let ramp=group(toe,0,bonnet(2.414),2.414,arc)
 logo(ramp,0,.006,.347,.45,s)
 let light=group(toe,0,bonnet(2.895),2.895,arc)
 for(let [dx,dy,dep,c] of [[.246,-.009,.02,O],[.208,.002,.019,lamp]]){
  top(light,c,[[.688,.001],[1.245,.001],[1.147,dx*.63],[.705,dx*.63]].map(([x,z])=>[s*x,z]),dy,dep,.003)
 }
 let bottom=group(toe,0,sole(2.74),2.74,-Math.atan(.305))
 box(bottom,O,s*.985,.007,.126,.414,.026,.276,.014)
 box(bottom,lamp,s*.985,-.008,.126,.359,.017,.232,.011)
 box(toe,J,s*.556,.419,3.093,1.091,.056,.11,.018)
 // Pivot yoke, paired hollow-cheek hinge, steel pin and visible low return barrel.
 for(let i of all){
  let x=.69+i*.197
  side(toe,s,Y,[[1.791,.548],[2.003,.529],[2.347,.529],[2.438,.612],[2.441,.714],[1.973,.717],[1.812,.761]],x,.111,.016)
  cyl(toe,Y,s*x,.628,1.812,.133,.143,0,26,.014)
  cyl(toe,M,s*(x+i*.076),.628,1.812,.052,.013,0,22,.004)
 }
 box(toe,Y,s*.69,.668,2.336,.611,.370,.115,.023)
 for(let i=-2;i<=2;i++)cyl(toe,i%2?H:Y,s*(.69+i*.115),.613,2.407,.067,.111,0,20,.01)
}

// ── lower ──
function lower(body){
 let waist=rig(body,'waist',[0,.72,-.55],m=>[0,0,pi*m(3)])
 box(waist,Y,0,.715,-.33,1.46,.819,.372,.052)
 box(waist,O,0,.72,-.316,1.56,.53,.3,.024)
 cyl(waist,O,0,.72,-.547,.403,.21,2,30,.013)
 box(waist,H,0,.28,-.378,1.41,.106,.237,.016)
 box(waist,Y,0,.274,-.149,.538,.259,.732,.065)
 top(waist,Y,[[-.212,-.535],[.212,-.535],[.276,-.033],[.176,.226],[-.176,.226],[-.276,-.033]],.137,.061,.015)
 for(let sign of all){
  box(waist,Y,.534*sign,.349,-.206,.499,.286,.523,.071)
  cyl(waist,H,.537*sign,.213,-.118,.175,.058,1,12,.021)
  cyl(waist,O,.537*sign,.174,-.118,.060,.032,1,20,.005)
  cyl(waist,Silver,.537*sign,.159,-.118,.042,.021,1,20,.003)
 }
 for(let s of all){

  box(waist,O,s*.169,.14,-.229,.065,.012,.231,.005)
  box(waist,O,s*.507,.245,-.41,.228,.039,.03,.012)
  cyl(waist,Y,s*.602,.684,-.14,.249,.418,0)
  let thigh=rig(waist,'hip'+s,[.584*s,.72,-.16],(m,t)=>[0,s*(.222*m(5)-.185*m(3)+.005*step(t,25.58,27.57)),0,s*.065*step(t,16.79,17.38)])
  const shin=kneeAssembly(thigh,s)
  sunWell(shin,s)
  sunShin(group(shin,s*.702,.172,.973,-half,0,pi),-s)
  cyl(shin,O,s*1.175,.514,1.86,.16,.462,0)
  if(action) sunWheel(group(rig(shin,'wheelF'+s,[s*1.395,.514,2.004]),s*1.395,.514,2.004),s)
  else sunWheel(group(shin,s*1.395,.514,1.86),s)
  // Door skin and sill with swept shoulder line, leading edge clears front tyre.
  fair(shin,s,Y,[[-.55,1.142,1.5,.17,1.24],[-.20,1.134,1.522,.17,1.217],[.71,1.12,1.52,.17,1.196],[1.125,1.125,1.514,.17,1.18],[1.285,1.12,1.504,.538,1.172],[1.341,1.12,1.5,.828,1.16],[1.349,1.14,1.499,1.021,1.153]])
  fair(shin,s,Y,[[-.55,1.124,1.487,1.018,1.262],[-.26,1.108,1.514,1.011,1.26],[.666,1.114,1.51,1.014,1.203],[1.349,1.114,1.48,1.019,1.165]])
  // The two light blue window panes are painted on the upper bevel.
  // Side glass and door top use the same swept surface.
  let rows=[[-.552,1.013,1.56,1.49,1.254],[-.45,1.017,1.56,1.498,1.25],[.29,1.034,1.558,1.493,1.231],[.388,1.039,1.555,1.489,1.229],[.55,1.059,1.535,1.487,1.217],[.68,1.082,1.475,1.478,1.211],[1.043,1.142,1.325,1.454,1.19],[1.324,1.18,1.176,1.415,1.161]]
  loft(shin,Y,rows.map(([z,x,y,a,b])=>[z,[[Math.max(x,1.21),1.123],[a,1.123],[a,b-.018],[a-.019,b],[x+.02,y],[x,y-.012]].map(([u,v])=>[s*u,v])]))
  for(let i=1;i<6;i++){
    let uv=(j,f)=>{let [z,x,y,a,b]=rows[j];return [s*(x+.025+f*(a-x-.039)),y+f*(b-y)+.009,z]}
    let strip=(p,q,r,l)=>{let f=[uv(i,p),uv(i,q),uv(i+1,r),uv(i+1,l)];face3(shin,glass,[f[0],f[1],f[2]],[s,.8,0]);face3(shin,glass,[f[2],f[3],f[0]],[s,.8,0])}
    let lo=[0,.28,.28,.28,.3,.26,.20],hi=[0,.706,.706,.706,.705,.665,.613];
    if(i<4)strip(.008,.092,.092,.008);
    if(i===5){let u=uv(i,lo[i]),w=uv(i,hi[i]),k=uv(i+1,hi[i+1]),q=uv(i+1,lo[i+1]);q[1]+=.031;k[1]+=.027;face3(shin,glass,[u,w,k],[s,1,0]);face3(shin,glass,[u,k,q],[s,1,0])}else strip(lo[i],hi[i],hi[i+1],lo[i+1]);
  }
  let div=group(shin,1.273*s,1.392,.324,-.039,0,-s*.615)
  top(div,Y,[[-.131,.243],[.125,-.179],[.127,-.076],[-.126,.338]].map(([x,z])=>[s*x,z]),.007,.039,.006)
  for(let q of [0,1]){
    let skin=group(shin,0,0,0)
    slot(skin,s,[[1.311,1.128],[1.208,.821],[.947,.51],[-.033,.51],[-.468,.96],[-.459,1.131]],q?Y:cut,1.513+q*.008,.015,.004)
  }
  slot(shin,s,[[.514,.939],[-.54,1.05],[-.54,.62],[-.333,.699],[.093,.886]],O,1.531,.009)
  slot(shin,s,[[1.22,.213],[-.5,.213],[-.53,.19],[1.211,.19]],H,1.502,.021)
  for(let i=0;i<3;i++)box(shin,Y,s*1.122,.247,-.31+i*.09,.112,.082,.042,.01)
  feet(action ? rig(shin,'foot'+s,[.69*s,.697,1.988]) : shin,s)
 }
}

// ── arms ──
// Shoulder hinge centres in the unposed vehicle frame. The bearing in the
// torso (A) and outer trunnion (B) are both fixed points of the same casting.
function arm(upper,s){
 const ax=.836, ay=.688, az=-2.138, bx=1.205, bz=-1.520;
 const rest=Math.atan2(bx-ax,bz-az), L=Math.hypot(bx-ax,bz-az);
 const D=pi/180;
 function sweep(m){
  // #13 turn the link out of its recess; #12 turn the arm over.
  // In front elevation #02 goes clockwise on the screen-right side.
  return (100*D-rest)*m(13,.045,.947)+40*D*m(12,.47,.956)-(140-70.42)*D*m(2,.006,.981)
 }
 let carrier=rig(upper,'carrier'+s,[s*ax,ay,az],m=>[0,s*sweep(m),0])
 // Stationary clevis in the shoulder blade. Two lips straddle the moving web.
 box(upper,Y,s*.687,.682,az,.192,.792,.51,.053)
 for(let sign of [-1,1]){
  let y=ay+sign*.226
  box(upper,Y,s*.739,y,az,.266,.153,.419,.031)
  cyl(upper,H,s*ax,y,az,.202,.154,1,38,.013)
  cyl(upper,O,s*ax,ay+sign*.312,az,.134,.026,1,36,.004)
  cyl(upper,Y,s*ax,ay+sign*.326,az,.1,.016,1,36,.004)
  cyl(upper,M,s*ax,ay+sign*.338,az,.06,.012,1,28,.002)
 }
 cyl(upper,E,s*ax,ay,az,.082,.551,1,28)
 // Rigid dogbone casting. The bridge runs from A to B along its local Z.
 let web=group(carrier,s*ax,ay,az,0,s*rest)
 cyl(web,O,0,0,0,.17,.28,1,36,.01)
 box(web,Y,0,0,L*.495,.231,.237,L*.98,.043)
 for(let sign of [-1,1]){
  box(web,H,0,.104*sign,L*.498,.206,.061,L*.79,.023)
  box(web,O,0,.135*sign,L*.51,.134,.009,L*.46,.004)
  box(web,Y,0,.141*sign,L*.51,.099,.008,L*.387,.003)
  box(web,H,.109*sign,0,L*.494,.044,.094,L*.513,.017)
 }
 for(let u of [.215,.282,.762])box(web,H,0,0,L*u,.256,.261,.035,.01)
 cyl(web,Y,0,0,L,.184,.284,1,36,.019)
 sphere(web,H,0,0,L,.165,.174,.165)
 // Opposed rotation at B separates the quarter panel from the dashboard.
 // All six local offsets of the two joints are constant, including at seating.
 let shoulder=rig(carrier,'shoulder'+s,[s*bx,ay,bz],(m,t)=>{
  let k=m(12,.046,.888),q=m(2,.006,.981),v=step(t,25.8,27.35)
  // Let each forearm clear its shin during the double-hinge sweep.
  const clearance=.16*(step(t,18.8,19.73)-step(t,20.73,21.65))
  const spread=clearance-.092*(m(13,.11,.89)-m(12,.03,.42))+.374*m(12,.39,.92)-.03*m(2,.03,.595)-.199*m(2,.45,.963)+.003*v+.16*(m(12,.25,.633)-m(10,.61,.99))
  return [pi*k+.058*q,s*(spread-sweep(m)),0]
 })
 let g=shoulder
 for(let sign of [-1,1]){
  let y=ay+sign*.235
  cyl(g,Y,s*bx,y,bz,.19,.141,1,36,.017)
  box(g,H,s*bx,y,bz,.26,.153,.444,.023)
  cyl(g,O,s*bx,ay+sign*.318,bz,.132,.041,1,32,.006)
  cyl(g,H,s*bx,ay+sign*.338,bz,.11,.019,1,28,.006)
  cyl(g,M,s*bx,ay+sign*.354,bz,.066,.016,1,28,.005)
 }
 cyl(g,H,s*bx,.287,bz,.119,.272,1,28,.017)
 cyl(g,Y,s*bx,ay,bz,.098,.515,0,28,.009)
 box(g,H,s*1.15,.711,-2.091,.306,.283,.341,.039)
 box(g,Y,s*1.276,.696,-1.585,.135,.744,1.612,.033)
 box(g,O,s*1.053,.349,-1.883,.254,.244,1.263,.018)
 box(g,Y,s*1.108,.268,-1.704,.367,.233,1.178,.053)
 pin(g,s*1.159,.526,-1.96,s,.391,.18)
 if(action) sunWheel(group(rig(g,'wheelR'+s,[s*1.395,.514,-1.96]),s*1.395,.514,-1.96,.49),s)
 else sunWheel(group(g,s*1.395,.514,-1.96,.49),s)
 // Arcuate cut-out in the rear quarter above the wheel.
 let rr=[[-2.563,.573,1.251],[-2.51,.67,1.26],[-2.382,.875,1.286],[-2.21,1.003,1.314],[-2.09,1.05,1.327],[-1.96,1.061,1.33],[-1.816,1.049,1.33],[-1.63,.96,1.319],[-1.497,.819,1.307],[-1.407,.618,1.289],[-1.391,.175,1.283],[-.57,.174,1.242]]
 fair(g,s,Y,rr.map(([z,lo,h])=>[z,1.188,1.505,lo,h]),.027)
 fair(g,s,Y,[[-2.556,.682,1.365,1.073,1.261],[-2.017,.791,1.461,1.077,1.343],[-1.201,.842,1.471,1.057,1.42],[-.727,.944,1.483,1.09,1.417],[-.562,.982,1.479,1.049,1.346]])
 let detail=group(g,0,1.285,-2.52,-.104)
 // Dark L-shaped marking and three angled vents.
 function stripe(c,pts,h=.017,dep=.029){top(detail,c,pts.map(([a,z])=>[s*a,z]),h,dep,.004)}
 stripe(Navy,[[1.167,-.035],[1.467,-.035],[1.467,.481],[1.024,.709],[.88,.63],[.894,.436],[1.16,.269]],.022,.047)
 stripe(Navy,[[.851,.509],[1.044,.483],[1.043,.913],[.893,1.002],[.842,.97]],.023,.046)
 for(let i=0;i<3;i++){
  let t=.471+.209*i
  stripe(O,[[1.027,t+.244],[1.432,t+.013],[1.432,t+.212],[1.026,t+.421]],.017,.025)
  stripe(H,[[1.03,t+.262],[1.43,t+.037],[1.43,t+.198],[1.03,t+.401]],.043,.049)
 }
 for(let d of [-1,1])box(g,H,s*(1.15+d*.14),1.374,-.765,.046,.063,.324,.01)
 box(g,Y,s*1.15,1.379,-.776,.254,.068,.237,.016)
 box(g,H,s*1.15,1.409,-.674,.138,.032,.086,.009)
 for(let a of [0,1])box(g,H,s*1.288,1.315,-.718-a*.145,.32,.028,.073,.009)
 side(g,s,O,[[-.574,.611],[-.911,.615],[-1.181,1.031],[-.572,.987]],1.512,.018)
 side(g,s,Y,[[-.583,.623],[-.738,.623],[-1.062,1.01],[-.582,1.019]],1.521,.018)
 for(let j=0;j<3;j++)box(g,Y,s*1.127,.178,-1.053+j*.09,.246,.112,.054,.008)
 cyl(g,Silver,s*bx,.146,bz,.093,.027,1)
 box(g,O,s*1.094,.742,-2.533,.379,.41,.849,.033)
 for(let j=0;j<6;j++)box(g,H,s*1.107,.754,-2.686+j*.063,.399,.418,.028,.009)
 // Rear bumper folds out on independent left and right pivots.
 let elbow=rig(g,'tail'+s,[s*1.129,.751,-2.841],m=>[0,-s*half*m(15),0,0,0,-.092*S(pi*m(15))])
 cyl(elbow,Y,s*1.129,.749,-2.756,.138,.574,1)
 cyl(elbow,H,s*1.131,1.052,-2.762,.079,.022,1)
 let fore=rig(elbow,'forearm'+s,[s*1.129,.749,-2.855],(m,t)=>[-half*m(14)+.032*m(2),0,s*(-.047*m(12)-.052*m(2)-.058*step(t,25.85,27.79))])
 // Housing side walls leave space for the yellow fist.
 box(fore,J,s*.881,.739,-2.877,.411,.706,.493,.043)
 box(fore,J,s*.478,.955,-2.868,.707,.277,.491,.032)
 box(fore,J,s*.49,.589,-3.127,.982,.531,.063,.012)
 box(fore,J,s*.49,.589,-2.591,.982,.531,.046,.008)
 box(fore,Navy,s*.989,.41,-2.86,.285,.179,.502,.025)
 let finish=group(fore,0,0,0)
 top(finish,Silver,[[.048,-3.143],[.668,-3.143],[.81,-3.036],[1.334,-3.043],[1.421,-2.622],[.048,-2.622]].map(([x,z])=>[s*x,z]),1.106,.101,.015)
 top(finish,M,[[.643,-3.128],[.814,-3.104],[1.364,-3.099],[1.429,-2.627],[.76,-2.628]].map(([x,z])=>[s*x,z]),1.165,.086,.016)
 box(fore,T,s*.396,1.135,-2.848,.692,.076,.559,.013)
 box(fore,M,s*.363,1.176,-2.856,.663,.038,.548,.008)
 rim(fore,s*.362,1.195,-2.854,.209,.143,.074,Silver,T)
 stud(fore,s*1.196,1.206,-2.789,1,.066)
 for(let j=0;j<4;j++){
  box(fore,Navy,s*(.47+.112*j),.715,-3.15,.084,.619,.067,.009)
  box(fore,K,s*(.703+.082*j),.391,-2.86,.032,.057,.474,.004)
 }
 box(fore,J,s*1.187,.786,-3.071,.456,.595,.156,.019)
 box(fore,J,s*1.379,.785,-2.862,.096,.6,.52,.018)
 for(let a of [0,1]){
  box(fore,Navy,s*(.297+a*.895),.596,-3.139,.213,.27,.069,.012)
  cyl(fore,Silver,s*(.203+a*.944),.744,-3.18,.054,.035,2,16,.004)
 }
 box(fore,J,s*1.037,.666,-2.855,.108,.53,.46,.021)
 for(let l=0;l<3;l++)box(fore,Navy,s*(.254+l*.137),.778,-2.585,.046,.594,.054,.007)
 box(fore,Navy,s*.89,.711,-2.604,.263,.566,.071,.013)
 box(fore,J,s*.885,.717,-2.564,.173,.478,.026,.012)
 cyl(fore,Silver,.176*s,.738,-2.547,.044,.017,2,22,.004)
 for(let j=0;j<3;j++)box(fore,K,s*(.49+.274*j),.714,-2.549,.022,.632,.018,.004)
 for(let j=0;j<3;j++)box(fore,Navy,s*(.833+.042*j),.718,-2.532,.016,.604,.028,.005)
 for(let j=0;j<2;j++)box(fore,Navy,s*(.129+j*.075),.724,-2.536,.034,.584,.022,.006)
 cyl(fore,Navy,s*.692,.961,-2.533,.083,.112,2,21,.008)
 box(fore,J,s*.383,.745,-2.55,.173,.198,.057,.012)
 box(fore,Navy,s*.397,.733,-2.519,.118,.109,.022,.004)
 cyl(fore,M,s*.215,.737,-2.535,.042,.053,2,16,.004)
 cyl(fore,Navy,s*.127,.68,-2.856,.060,.51,2,24,.007)
 // Latch hinges swivel the stowed fist out of its U-shaped box.
 let hand=rig(fore,'fist'+s,[s*.127,.68,-2.856],m=>[0,0,-s*pi*m(11)])
 let fist=group(hand,s*.402,.533,-2.853)
 // Annular grip with a faceted outer edge and an open bore along the hand.
 const point=(a,z,r)=>[C(a)*r,S(a)*r,z];
 for(let i=0;i<40;i++){
  let seq=a=>{let w=Math.min(.255/Math.abs(C(a)),.259/Math.abs(S(a)),.295);return [[w-.022,-.228],[w,-.206],[w,.206],[w-.022,.228],[.143,.228],[.121,.206],[.121,-.206],[.143,-.228]].map(([r,z])=>point(a,z,r))}
  let a=seq(pi*i/20),b=seq(pi*(i+1)/20);for(let k=0;k<8;k++){let j=(k+1)%8;face3(fist,k==5?E:k==3||k==7?H:Y,[a[k],b[k],b[j],a[j]])}
 }
 for(let j=0;j<4;j++)box(fist,Y,s*(.189-j*.126),j===3?-.146:-.189,-.009,.121,j===3?.122:.171,.432,.031)
 box(fist,Y,-s*.011,-.229,.164,.315,.128,.124,.036)
 cyl(hand,O,s*.127,.68,-2.856,.101,.373,2,22,.012)
}

// ── torso ──
function cabin(body){
 // Gripping the roof by two short rocker arms keeps the windshield face outward.
 let link=rig(body,'chestLink',[0,1.164,-.552],m=>[-(pi+.105)*m(6)])
 box(link,Y,0,1.24,-.097,.79,.142,.77,.029)
 box(link,O,0,1.184,-.093,.63,.058,.581,.018)
 for(let i of all)box(link,H,i*.092,1.165,-.103,.06,.046,.48,.014)
 for(let s of all){
  box(link,O,s*.579,1.224,-.073,.158,.13,.958,.021)
  pin(link,s*.576,1.22,-.552,s,.154,.071)
  pin(link,s*.576,1.22,.398,s,.154,.082)
 }
 let roof=rig(link,'canopy',[0,1.245,.398],m=>[(pi+.105)*m(6),0,0,0,-.341*m(6),-.052*m(6)])
 let p=[[-.539,1.069,1.574,1.005],[.402,1.076,1.573,1.03],[.561,1.132,1.54,1.053],[1.354,.976,1.175,1.112]]
 loft(roof,Y,p.map(([z,l,h,x])=>[z,[[-x+.04,l],[x-.04,l],[x,l+.035],[x,h-.062],[x-.064,h],[-x+.064,h],[-x,h-.062],[-x,l+.035]]]))
 box(roof,O,0,1.061,-.021,1.704,.064,.93,.019)
 let f=group(roof,0,1.541,.563,.431)
 top(f,blue,[[-.857,0],[.857,0],[1.084,.81],[1.064,.842],[-1.064,.842],[-1.084,.81]],.005,.011,.005)
 top(f,glass,[[-.825,.003],[.825,.003],[.848,.027],[1.078,.81],[1.063,.843],[-1.063,.843],[-1.078,.81],[-.848,.027]],.012,.016,.005)
 top(roof,J,[[-.197,-.542],[.197,-.542],[.145,-.235],[-.145,-.235]],1.58,.019,.005)
 for(let s of all){
  side(roof,s,glass,[[-.47,1.348],[.38,1.337],[.457,1.519],[-.449,1.508]],1.024,.023,.003)
  logo(roof,0,1.582,.108,.441,s)
  box(roof,Y,s*.912,1.187,-.237,.155,.146,.48,.029)
  for(let i=0;i<5;i++)box(roof,O,s*.864,1.056,.286-i*.14,.056,.031,.078,.007)
 }
}
function torso(body){
 let upper=rig(body,'upper',[0,.72,-.576],m=>[0,0,-pi*m(10),0,0,-.111*(m(10,.01,.22)-m(6))])
 cyl(upper,O,0,.72,-.577,.351,.391,2,32,.009)
 box(upper,Y,0,.669,-.819,1.671,.93,.484,.05)
 box(upper,Y,0,.699,-1.053,1.641,.834,.34,.048)
 box(upper,O,0,.963,-1.701,1.548,.26,1.504,.038)
 box(upper,Y,0,.999,-2.309,1.625,.179,.393,.03)
 box(upper,Y,0,.697,-2.394,1.359,.167,.176,.032)
 cyl(upper,O,0,.702,-2.324,.116,1.24,0)
 for(let s of all){
  box(upper,Y,s*.567,.669,-1.78,.218,.872,1.397,.034)
  box(upper,Y,s*.67,.225,-1.663,.336,.126,1.306,.046)
  box(upper,Y,s*.614,.154,-1.764,.332,.101,.378,.052)
  box(upper,O,s*.662,.157,-2.176,.236,.035,.331,.03)
  for(let j=0;j<3;j++)box(upper,H,s*.663,.139,-1.218-.078*j,.229,.031,.041,.006)
  cyl(upper,E,s*.614,.101,-1.765,.108,.015,1,30)
  cyl(upper,M,s*.614,.099,-1.765,.081,.025,1,20)
  cyl(upper,Y,s*.638,.161,-2.297,.157,.067,1)
  box(upper,Y,s*.573,.222,-.802,.47,.141,.27,.015)
  box(upper,E,s*.567,.148,-.799,.301,.019,.134,.008)
  
  arm(upper,s)
 }
 const head=rig(upper,'helmet',[0,.679,-2.314],(m,t)=>[-pi*(1-m(9)),0,-.082*step(t,25.81,27.64)+.082*step(t,28,29.38),0,-.195*m(9),-.037*m(9)])
 cyl(head,Navy,0,.679,-2.319,.236,.211,2,24,.016)
 sunHead(group(head,0,.679,-2.314,-half,0,pi))
 // The unadorned black vent panel as in the photograph without the loose accessory.
 const back=rig(upper,'pack',[0,1.152,-2.39],()=>[])
 loft(back,Y,[[-2.574,1.287,.665],[-2.465,1.321,.808],[-1.01,1.445,.833],[-.562,1.562,.986]].map(([z,h,x])=>[z,[[-x+.043,1.089],[x-.043,1.089],[x,1.152],[x,h-.044],[x-.05,h],[-x+.05,h],[-x,h-.044],[-x,1.152]]]))
 let v=group(back,0,1.316,-2.495,-.086)
 box(v,J,0,.016,.623,1.274,.159,1.212,.022)
 box(v,Navy,0,.012,.015,1.374,.076,.114,.021)
 for(let s of all){
  pin(back,s*.628,1.132,-2.436,s,.222,.092)
  box(v,J,s*.646,.088,.691,.094,.127,1.122,.016)
  box(v,J,s*.246,.089,.691,.089,.141,1.148,.018)
  box(v,T,s*.431,.092,.71,.238,.012,1.02,.003)
  for(let i=0;i<14;i++)box(v,Navy,s*.441,.115,.241+.07*i,.246,.034,.027,.006)
  box(v,Navy,s*.111,.099,.495,.043,.045,.893,.007)
 }
 box(v,J,0,.128,1.269,1.36,.092,.079,.01)
 rim(v,0,.101,.356,.216,.143,.121,Navy,E)
 cyl(v,O,0,.123,.356,.135,.005,1,32,.002)
// Painted, non-functional paired trim. Its transform is constant in the deck frame.
const trim=rig(back,'silverTrim',[0,1.343,-2.5],()=>[])
const cast=mat(0xd2d2ce,.49,.259),edge=mat(0xb5b7bc,.37,.29),shadow=mat(0x777b84,.29,.36),highlight=mat(0xe2e4e4,.39,.267)
const dt=group(trim,0,1.326,-2.414,-.092)
box(dt,edge,0,.163,.497,.578,.125,.451,.038)
box(dt,cast,0,.248,.328,.42,.149,.291,.044)
box(dt,highlight,0,.292,.327,.387,.107,.197,.023)
box(dt,cast,0,.24,.545,.482,.108,.071,.02)
box(dt,cast,0,.206,.701,1.054,.15,.11,.02)
cyl(dt,shadow,0,.265,.621,.166,.045,1,32,.014)
cyl(dt,cast,0,.294,.621,.144,.05,1,36,.009)
cyl(dt,edge,0,.322,.621,.1,.014,1,36,.006)
for(let s of all){
 const rect=(c,x,y,z,a,b,d,r=.009)=>box(dt,c,s*x,y,z,a,b,d,r)
 const surf=(c,p,y,d,r=.009)=>top(dt,c,p.map(([x,z])=>[s*x,z]),y,d,r)
 const outline=[[.049,1.451],[.042,.738],[.068,.659],[.167,.597],[.211,.483],[.219,.167],[.731,.149],[.83,.26],[.852,.372],[.846,1.235],[.806,1.314],[.137,1.447]]
 surf(edge,outline,.146,.126,.033)
 surf(cast,outline,.201,.077,.021)
 rect(edge,.506,.252,.501,.038,.031,.432,.008)
 rect(highlight,.645,.247,.76,.269,.026,.022)
 for(let x of [.235,.493,.745])rect(cast,x,.269,.342,.08,.095,.202)
 for(let x of [.342,.56])rect(cast,x,.247,1.041,.053,.046,.197,.021)
 rect(cast,.471,.252,.721,.622,.112,.087,.019)
 for(let x of [.148,.684])rect(highlight,x,.252,.721,.083,.131,.141,.024)
 for(let k=0;k<3;k++){
   let x=.341+k*.164
   rect(cast,x,.246,.13,.16,.21,.429,.022)
   rect(highlight,x,.311,.224,.157,.12,.221,.021)
 }
 let fin=group(dt,.504*s,.381,.053,.53)
 box(fin,cast,0,0,0,.474,.109,.329,.017)
 for(let i=0;i<6;i++)box(fin,highlight,0,.058,.009+.026*i,.423,.023,.016,.006)
 box(fin,edge,0,.055,-.083,.122,.018,.096,.008)
 box(fin,cast,0,.064,-.083,.102,.012,.073,.006)
}
cyl(dt,Navy,0,.02,.44,.117,.208,1,22,.01)
cyl(dt,Navy,0,.089,.44,.175,.115,1,22,.008)


 let stripe=group(back,0,1.562,-.56,-.251)
 top(stripe,J,[[-.19,0],[.19,0],[.264,-.632],[-.264,-.632]],.009,.018,.004)
}

// ── scene ──
let body=rig(null,'body',[0,0,0],(m,t)=>{
 let a=half*step(t,15.25,19.2)
 return [a,0,0,0,.72*S(a),-.72*S(a)]
})
box(body,O,0,.72,-.552,.886,.631,.138,.04)
cyl(body,J,0,.72,-.552,.357,.299,2,34,.009)
lower(body)
cabin(body)
torso(body)


// Calibrate the rigid castings once, before any poses are sampled.
const extension=.144
for(const p of parts){
 const v=p.verts, leg=/^shin/.test(p.name),head=p.name==='helmet',shoulder=/^shoulder/.test(p.name)
 const clamp01=x=>Math.max(0,Math.min(x,1))
 if(/^(ankle|toe)/.test(p.name))p.position[2]+=extension
 for(let n=0;n<v.length;n+=7){
  const z=v[n+2], y=v[n+1], x=v[n]
  if(/^forearm/.test(p.name) && y>.323)v[n+1]=.323+(y-.323)*.65
  if(head){v[n]*=.917;v[n+1]*=.953;v[n+2]*=.887}
  if(p.name==='canopy')v[n]*=.962
  if(leg){
    const w=z+.8365
    if(y<-.29 && Math.abs(x)<.857 && w<1.16 && w>.01)v[n+2]-=.243*clamp01((.725-w)/.446)
    if(y>.48 && Math.abs(x+.75)<3 && w>=1.359 && w<=1.82 && Math.abs(x)<1.056 && Math.abs(x+Math.sign(p.name.endsWith('-1')?-1:1)*1.0554)<1.116){
     v[n+2]+=extension*clamp01((w-1.36)/.454)
    }else v[n+2]+=extension*clamp01((w-1.061)/.277)
  }
  if(shoulder){
    const w=z-1.520
    if(y>.320 && w<-1.986)v[n+2]+=.14*clamp01((-1.986-w)/.54)
  }
 }
}
function vector(q,v){let [x,y,z,w]=q,[a,b,c]=v,t=2*(y*c-z*b),h=2*(z*a-x*c),k=2*(x*b-y*a);return [a+w*t+(y*k-z*h),b+w*h+(z*t-x*k),c+w*k+(x*h-y*t)]}
return {parts,colors,frame,vector,nodes,step,pi,half,C,S,prodQ,quat,all}
}
