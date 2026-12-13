'use strict';
const assert = require('node:assert/strict');
const {check} = require('./codec.cjs');

const identity=[0,0,0,1];
const normalized=q=>q.map(a=>a/Math.hypot(...q));
const len=q=>Math.hypot(...q);
const dot=(a,b)=>a.reduce((s,k,j)=>s+k*b[j],0);
const blend=(a,b,h)=>a.map((v,i)=>v*(1-h)+b[i]*h);
function prepare(base,travel) {
 const {fps=60,parts,frames,colors}=base;
 assert.ok(Number.isFinite(fps)&&fps>0);
 assert.ok(frames.length>1&&frames.length===travel.length,'Travel count differs from frame count');
 assert.ok(travel.every(Number.isFinite)&&Math.abs(travel[0])<1e-6);
 assert.ok(travel.at(-1)>travel[0]);
 const names=new Set(['Sprint']);
 const links=parts.map((p,i)=>{
   assert.ok(!names.has(p.name)&&p.name,'Needs unique names: '+p.name);
   names.add(p.name);
   const parent=p.parent??-1;
   assert.ok(Number.isInteger(parent)&&parent>=-1&&parent<i,'Mismatched parent '+p.name);
   return {...p,parent:parent+1};
 });
 return {fps,colors,parts:[{name:'Sprint',position:[0,0,0],parent:-1},...links],
   frames:frames.map((v,k)=>{
     assert.equal(v.length,parts.length);
     return [[0,0,travel[k],...identity,1],...v];
   })};
}
function sample(t,v,n,q,s){
 let l=0, r=t.length-1;
 if(s<=t[0]) return Array.from(v.subarray(0,n));
 if(s>=t[r]) return Array.from(v.subarray(n*r,n*r+n));
 while(r-l>1){
  const m=(r+l)>>1;
  if(s>=t[m]) l=m; else r=m;
 }
 const u=(s-t[l])/(t[r]-t[l]);
 const a=Array.from(v.subarray(n*l,n*l+n)),b=Array.from(v.subarray(n*r,n*r+n));
 if(!q) return blend(a,b,u);
 const d=dot(a,b); assert(d>=-2e-7,'Discontinuous quaternion');
 if(d>.9995) return normalized(blend(a,b,u));
 const theta=Math.acos(d),st=Math.sin(theta);
 return a.map((k,j)=>(k*Math.sin(theta*(1-u))+b[j]*Math.sin(theta*u))/st);
}
function compare(file,raw){
 const {doc,views}=check(file);
 assert.deepEqual(doc.scenes[0].nodes,[0]);
 assert.equal(doc.nodes.length,raw.parts.length);
 assert.equal(doc.nodes[0].name,'Sprint');assert.equal(doc.nodes[0].mesh,undefined);
 assert.equal(doc.buffers.length,1);assert.equal(doc.buffers[0].uri,undefined);
 assert.equal(doc.images,undefined);assert.equal(doc.animations.length,1);
 const anim=doc.animations[0],tracks=doc.nodes.map(()=>({}));
 const duration=(raw.frames.length-1)/raw.fps;
 const angular={}; let maxDistance=0, maxAngle=0, samples=0;
 for(const c of anim.channels){
  const {node,path}=c.target;
  const s=anim.samplers[c.sampler],t=views[s.input],v=views[s.output],q=path==='rotation',n=q?4:3;
  assert.equal(s.interpolation,'LINEAR');assert.equal(t[0],0);assert(Math.abs(t.at(-1)-duration)<1e-6);
  assert.equal(doc.accessors[s.input].type,'SCALAR');
  assert.equal(doc.accessors[s.output].type,q?'VEC4':'VEC3');
  assert.equal(tracks[node][path],undefined);
  if(q){
   let max=0;
   for(let j=4;j<v.length;j+=4){
    const d=dot(v.subarray(j,j+4),v.subarray(j-4,j));assert(d>=-2e-7);
    max=Math.max(max,2*Math.acos(Math.min(1,d))*180/Math.PI);
   }
   angular[doc.nodes[node].name]=+max.toFixed(3);
  }
  tracks[node][path]=u=>sample(t,v,n,q,u);
 }
 assert.deepEqual(Object.keys(tracks[0]),['translation']);
 doc.nodes.forEach((node,i)=>{
  const p=raw.parts[i];assert.equal(node.name,p.name);
  if(i) assert(doc.nodes[p.parent].children.includes(i),'Parent mismatch '+node.name);
  if(p.indices?.length) assert.equal(doc.meshes[node.mesh].name,node.name);
  const trans=tracks[i].translation||(()=>node.translation);
  const rot=tracks[i].rotation||(()=>node.rotation);
  const scl=tracks[i].scale||(()=>node.scale);
  raw.frames.forEach((f,k)=>{
   const s=k/raw.fps,ref=f[i],sc=Math.max(ref[7]??1,1e-5);
   const a=normalized(rot(s)),b=normalized(ref.slice(3,7));
   const angle=2*Math.acos(Math.min(1,Math.abs(dot(a,b))));
   const dist=len(trans(s).map((q,j)=>q-ref[j]));
   const scaleError=Math.max(...scl(s).map(q=>Math.abs(q-sc)));
   maxDistance=Math.max(maxDistance,dist);maxAngle=Math.max(maxAngle,angle);
   assert(dist<.00050&&angle<.0005&&scaleError<.0001,
    [node.name,k,dist,angle,scaleError].join(' / '));
   samples++;
  });
 });
 const fastest=Object.entries(angular).sort((a,b)=>b[1]-a[1]).slice(0,6);
 return {duration,fps:raw.fps,nodes:doc.nodes.length,meshes:doc.meshes.length,
  materials:doc.materials.length,tracks:anim.channels.length,samples,maxDistance,maxAngle,
  fastest,travel:raw.frames.at(-1)[0][2]};
}

module.exports={prepare,compare};
