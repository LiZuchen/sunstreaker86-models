'use strict';
const assert = require('node:assert/strict');
const F32=5126, U16=5123, U32=5125, VERT=34962, INDX=34963;
const arity = {SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16};
const ctor = {[F32]:Float32Array,[U16]:Uint16Array,[U32]:Uint32Array,5121:Uint8Array};
const aligned = n => 4*Math.ceil(n/4);
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=a=>{const n=Math.hypot(...a); assert(n>1e-15 && Number.isFinite(n),'Invalid normal or quaternion');return a.map(x=>x/n)};
const clamp=x=>Math.min(1,Math.max(0,x));
const srgb=x=>x<=.04045?x/12.92:Math.pow((x+.055)/1.055,2.4);
function encode(scene, version='Flight V2'){
 const {parts,frames=[],colors={},fps=60}=scene;
 assert(parts.length && fps>0);
 const doc={asset:{version:'2.0',generator:'Sunstreaker Studio'},scene:0,scenes:[{name:'Sunstreaker 86'+(version?' | '+version:''),nodes:[]}],nodes:[],meshes:[],materials:[],accessors:[],bufferViews:[],buffers:[{}]};
 const stats={triangles:0,discarded:0,rewound:0,mixedColors:0,vertices:0,frames:frames.length};
 const bin=[];let offset=0;
 function accessor(arr,type,componentType=F32,target,range=false){
  const n=arity[type];assert(arr.length>0 && arr.length%n===0);
  const data=new ctor[componentType](arr), bytes=Buffer.from(data.buffer,data.byteOffset,data.byteLength);
  const acc={bufferView:doc.bufferViews.length,componentType,count:arr.length/n,type};
  if(range){
   const lo=new Array(n).fill(Infinity),hi=new Array(n).fill(-Infinity);
   for(let j=0;j<data.length;j++){lo[j%n]=Math.min(lo[j%n],data[j]);hi[j%n]=Math.max(hi[j%n],data[j])}
   assert([...lo,...hi].every(Number.isFinite));acc.min=lo;acc.max=hi;
  }
  doc.bufferViews.push({buffer:0,byteOffset:offset,byteLength:bytes.length,target});
  bin.push(bytes);offset+=bytes.length;
  if(offset%4){bin.push(Buffer.alloc(aligned(offset)-offset));offset=aligned(offset)}
  return doc.accessors.push(acc)-1;
 }
 const materialByColor=new Map(),gradients=new Map();
 function albedo(color){
  return colors[color]||[(color>>>16&255)/255,(color>>>8&255)/255,(color&255)/255,0,.29];
 }
 function material(color){
  if(materialByColor.has(color))return materialByColor.get(color);
  const rgba=gradients.get(color)||albedo(color);
  const [r,g,b,m=0,a=.29]=rgba;assert([r,g,b,m,a].every(Number.isFinite));
  const baseColorFactor=[...([r,g,b].map(x=>srgb(clamp(x)))),1];
  const name=gradients.has(color)?'Gradient | '+color:(m>.45?'Metal':'Finish')+' #'+(color&0xffffff).toString(16).toUpperCase().padStart(6,'0');
  const id=doc.materials.push({name,pbrMetallicRoughness:{baseColorFactor,metallicFactor:clamp(m),roughnessFactor:clamp(a)}})-1;
  materialByColor.set(color,id);return id;
 }
 function mesh(part){
  const v=part.verts||[],ids=part.indices||[],count=v.length/7;
  if(!ids.length)return;
  assert(Number.isInteger(count)&&ids.length%3===0,part.name+' bad buffer lengths');
  const groups=new Map(),unresolved=new Map();
  for(let j=0;j<ids.length;j+=3){
   let a=ids[j],b=ids[j+1],c=ids[j+2];
   assert([a,b,c].every(x=>Number.isInteger(x)&&x>=0&&x<count),part.name+' bad triangle index');
   const va=v.slice(7*a,7*a+7),vb=v.slice(7*b,7*b+7),vc=v.slice(7*c,7*c+7);
   const normal=cross(sub(vb,va),sub(vc,va));
   if(dot(normal,normal)<1e-27){stats.discarded++;continue}
   const avg=[3,4,5].map(i=>va[i]+vb[i]+vc[i]);
   if(dot(normal,avg)<0){[b,c]=[c,b];for(let k=0;k<3;k++)normal[k]*=-1;stats.rewound++}
   let color=va[6];assert(Number.isInteger(color));
   if(va[6]!==vb[6]||va[6]!==vc[6]){
     stats.mixedColors++;
     // Use COLOR_0 for the helmet's two-tone rings. glTF cannot interpolate
     // roughness and metalness directly, so use their mean per triangle.
     const rgb=[va[6],vb[6],vc[6]].sort((a,b)=>a-b);
     color=rgb.map(x=>x.toString(16).padStart(6,'0')).join('-');
     const avg=k=>rgb.reduce((sum,x)=>sum+albedo(x)[k],0)/3;
     gradients.set(color,[1,1,1,avg(3),avg(4)]);
   }
   if(!groups.has(color))groups.set(color,{p:[],n:[],ids:[],map:new Map(),rgb:[]});
   const h=groups.get(color);
   for(const old of [a,b,c]){
    let index=h.map.get(old);
    if(index===undefined){
     index=h.map.size;h.map.set(old,index);h.p.push(...v.slice(7*old,7*old+3));
     if(gradients.has(color))h.rgb.push(...albedo(v[7*old+6]).slice(0,3).map(srgb));
     const nn=v.slice(7*old+3,7*old+6);
     if(dot(nn,nn)>1e-26){h.n.push(...unit(nn))}
     else{h.n.push(0,0,0);unresolved.set(old,{h,idx:3*index,sum:[0,0,0],fallback:normal})}
    }
    const u=unresolved.get(old);if(u)for(let k=0;k<3;k++)u.sum[k]+=normal[k];
    h.ids.push(index);
   }
   stats.triangles++;
  }
  for(const {h,idx,sum,fallback} of unresolved.values()){
   const n=unit(dot(sum,sum)>1e-26?sum:fallback);for(let k=0;k<3;k++)h.n[idx+k]=n[k];
  }
  const primitives=[];
  for(const [color,h] of groups){
   stats.vertices+=h.map.size;
   const POSITION=accessor(h.p,'VEC3',F32,VERT,true),NORMAL=accessor(h.n,'VEC3',F32,VERT);
   const indices=accessor(h.ids,'SCALAR',h.map.size<65536?U16:U32,INDX);
   const attributes={POSITION,NORMAL};
   if(h.rgb.length){assert.equal(h.rgb.length,h.p.length);attributes.COLOR_0=accessor(h.rgb,'VEC3',F32,VERT);}
   primitives.push({attributes,indices,material:material(color),mode:4});
  }
  if(primitives.length)return doc.meshes.push({name:part.name,primitives})-1;
 }
 const clip=version===null ? {name:'Sports car to robot',samplers:[],channels:[]} : {name:version+' | Run to car',samplers:[],channels:[],extras:{sourceFPS:fps,frames:frames.length,forward:'+Z',up:'+Y',travelNode:'Sprint'}};
 const timeline=new Map();
 function track(index,path,values){
  if(values.length<2)return;
  const same=(i,j)=>values[i].every((x,k)=>Math.abs(values[j][k]-x)<1e-8);
  if(values.every((_,i)=>same(i,0)))return;
  const times=[],data=[];
  for(let i=0;i<values.length;i++){
   if(i>0&&i<values.length-1&&same(i,i+1)&&same(i,i-1))continue;
   times.push(i/fps);data.push(...values[i]);
  }
  const key=times.join(',');
  if(!timeline.has(key))timeline.set(key,accessor(times,'SCALAR',F32,undefined,true));
  const output=accessor(data,path==='rotation'?'VEC4':'VEC3');
  const sampler=clip.samplers.push({input:timeline.get(key),output,interpolation:'LINEAR'})-1;
  clip.channels.push({sampler,target:{node:index,path}});
 }
 for(let i=0;i<parts.length;i++){
  const p=parts[i],trans=[],rots=[],scales=[];
  for(const f of frames){
   const v=f[i];assert(v&&v.length>=7&&v.slice(0,7).every(Number.isFinite),p.name+' invalid pose');
   const q=unit(v.slice(3,7)),prev=rots.at(-1);
   if(prev&&dot(q,prev)+q[3]*prev[3]<0)for(let k=0;k<4;k++)q[k]*=-1;
   const scale = v[7] ?? 1;
   assert(Number.isFinite(scale)&&scale>=0,p.name+' invalid scale');
   trans.push(v.slice(0,3));rots.push(q);scales.push(Array(3).fill(Math.max(1e-5,scale)));
  }
  doc.nodes.push({name:p.name,translation:trans[0]||p.position||[0,0,0],rotation:rots[0]||[0,0,0,1],scale:scales[0]||[1,1,1],mesh:mesh(p)});
  track(i,'translation',trans);track(i,'rotation',rots);track(i,'scale',scales);
 }
 for(let i=0;i<parts.length;i++){
  const parent=parts[i].parent;
  if(parent===-1||parent==null)doc.scenes[0].nodes.push(i);
  else{assert(parent>=0&&parent<parts.length&&parent!==i);(doc.nodes[parent].children??=[]).push(i)}
 }
 if(clip.channels.length)doc.animations=[clip];
 doc.buffers[0].byteLength=offset;
 const json=Buffer.from(JSON.stringify(doc),'utf8'),n=aligned(json.length);
 const top=Buffer.alloc(20+n+8,32);
 top.write('glTF',0);top.writeUInt32LE(2,4);top.writeUInt32LE(top.length+offset,8);
 top.writeUInt32LE(n,12);top.write('JSON',16);json.copy(top,20);
 top.writeUInt32LE(offset,20+n);top.write('BIN\0',24+n);
 return {file:Buffer.concat([top,...bin]),stats};
}
function check(file){
 const int=k=>file.readUInt32LE(k);
 assert.equal(file.toString('ascii',0,4),'glTF');assert.equal(int(4),2);assert.equal(int(8),file.length);
 assert.equal(file.toString('ascii',16,20),'JSON');assert.equal(int(12)%4,0);
 const jsonEnd=20+int(12),start=jsonEnd+8,doc=JSON.parse(file.toString('utf8',20,jsonEnd));
 assert.equal(file.toString('ascii',jsonEnd+4,start),'BIN\0');
 assert.equal(file.length,start+int(jsonEnd));assert.equal(doc.buffers[0].byteLength,int(jsonEnd));
 const views=doc.accessors.map(a=>{
  const v=doc.bufferViews[a.bufferView],T=ctor[a.componentType],size=a.count*arity[a.type];
  assert.equal(v.byteOffset%4,0);assert.equal(size*T.BYTES_PER_ELEMENT,v.byteLength);assert(v.byteOffset+v.byteLength<=int(jsonEnd));
  const result=new T(file.buffer,file.byteOffset+start+v.byteOffset,size);
  if(a.componentType===F32)assert(result.every(Number.isFinite));
  return result;
 });
 const visited=new Set();
 function walk(i){assert(!visited.has(i));visited.add(i);const n=doc.nodes[i];assert(n);if(n.mesh!=null)assert(doc.meshes[n.mesh]);(n.children||[]).forEach(walk)}
 doc.scenes[0].nodes.forEach(walk);assert.equal(visited.size,doc.nodes.length);
 for(const m of doc.meshes)for(const p of m.primitives){
  const pos=views[p.attributes.POSITION],norm=views[p.attributes.NORMAL],indices=views[p.indices];
  assert(pos.length===norm.length&&indices.length%3===0&&indices.every(x=>3*x<pos.length));
  assert(doc.materials[p.material]);
  if(p.attributes.COLOR_0!==undefined){const rgb=views[p.attributes.COLOR_0];assert(rgb.length===pos.length&&rgb.every(x=>x>=0&&x<=1));}
  for(let j=0;j<norm.length;j+=3)assert(Math.abs(Math.hypot(norm[j],norm[j+1],norm[j+2])-1)<1e-5);
 }
 for(const a of doc.animations||[])for(const c of a.channels){
  const s=a.samplers[c.sampler],t=views[s.input],v=views[s.output];
  assert(doc.nodes[c.target.node]&&t.every((x,i)=>!i||x>t[i-1]));
  assert.equal(t.length*(c.target.path==='rotation'?4:3),v.length);
  if(c.target.path==='rotation')for(let j=0;j<v.length;j+=4)assert(Math.abs(Math.hypot(v[j],v[j+1],v[j+2],v[j+3])-1)<1e-5);
 }
 return {doc,views};
}

module.exports={encode,check};
