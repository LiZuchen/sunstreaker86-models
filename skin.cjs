'use strict';
/* Convert the rigid parent-child animation to a Blender-importable glTF skin.
   Each body mesh is weighted to one joint only. No vertex averages between
   neighboring metal parts. The top bone Sprint carries world motion only. */
const {check}=require('./codec.cjs');
const assert=require('node:assert/strict');
const align=x=>4*Math.ceil(x/4);
const dot=(a,b)=>a.reduce((sum,k,i)=>sum+k*b[i],0);
const unit=q=>q.map(x=>x/Math.hypot(...q));
const transpose=rows=>rows[0].map((_,j)=>rows.map(r=>r[j]));
const mul=(a,b)=>a.map(row=>transpose(b).map(col=>dot(row,col)));
function rigid({rotation,translation,scale}){
 const [x,y,z,w]=unit(rotation);
 assert(scale.every(x=>x===1),'Expected rigid unit scale for rest pose');
 return [
  [1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w),translation[0]],
  [2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w),translation[1]],
  [2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y),translation[2]],
  [0,0,0,1]
 ];
}
function inverse(A){
 const rows=transpose(A.slice(0,3).map(r=>r.slice(0,3))),tr=A.slice(0,3).map(r=>r[3]);
 return [...rows.map(r=>[...r,-dot(r,tr)]),[0,0,0,1]];
}
function encodeSkin(source, name='Flight V2'){
 const {doc,views}=check(source);
 assert.equal(doc.scenes[0].nodes.length,1);assert.equal(doc.nodes[0].name,'Sprint');
 const start=28+source.readUInt32LE(12);
 const bin=Buffer.from(source.buffer,source.byteOffset+start,source.length-start);
 const chunks=[bin],world=[];
 let size=bin.length;
 const original=doc.nodes.length;
 const skin={name:'Sunstreaker | '+name,skeleton:0,joints:doc.nodes.map((_,i)=>i)};
 doc.skins=[skin];
 doc.asset.generator='Sunstreaker Studio | Rigid armature';
 doc.asset.extras={animationFPS:60,forwardAxis:'+Z',upAxis:'+Y',singleJointWeights:true};
 function add(a,type,count,normalized=false){
  assert.equal(size%4,0);assert.equal(a.byteLength%4,0);
  const view={buffer:0,byteOffset:size,byteLength:a.byteLength};
  if(type!=='MAT4')view.target=34962;
  const bufferView=doc.bufferViews.push(view)-1;
  const accessor={bufferView,componentType:a instanceof Float32Array?5126:5121,type,count};
  if(normalized)accessor.normalized=true;
  chunks.push(Buffer.from(a.buffer,a.byteOffset,a.byteLength));size+=a.byteLength;
  return doc.accessors.push(accessor)-1;
 }
 function visit(j,parent){
  const n=doc.nodes[j],local=rigid(n);
  const A=world[j]=parent?mul(parent,local):local;
  for(const i of n.children||[])visit(i,A);
 }
 visit(0,null);
 assert.equal(world.length,original);assert(original<=255);
 const inv=new Float32Array(world.flatMap(A=>transpose(inverse(A)).flat()));
 skin.inverseBindMatrices=add(inv,'MAT4',original);
 const converted=new Set();
 for(let j=0;j<original;j++){
  const n=doc.nodes[j],A=world[j];
  if(n.mesh===undefined) continue;
  // Root-level skinned mesh nodes with no TRS, per glTF 2.0.
  const mesh=doc.meshes[n.mesh];
  const me=doc.nodes.push({name:n.name+' | Shell',mesh:n.mesh,skin:0})-1;
  doc.scenes[0].nodes.push(me);
  delete n.mesh;
  for(const {attributes:att} of mesh.primitives){
   assert(!converted.has(att.POSITION),'Shared position stream');
   converted.add(att.POSITION);
   const p=views[att.POSITION],normal=views[att.NORMAL],count=p.length/3;
   const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
   const joints=new Uint8Array(count*4),weights=new Uint8Array(count*4);
   for(let i=0;i<count;i++){
    const u=3*i;
    const x=[p[u],p[u+1],p[u+2],1],b=[normal[u],normal[u+1],normal[u+2],0];
    for(let k=0;k<3;k++){
     p[u+k]=dot(A[k],x);
     normal[u+k]=dot(A[k],b);
     lo[k]=Math.min(lo[k],p[u+k]);hi[k]=Math.max(hi[k],p[u+k]);
    }
    joints[i*4]=j;weights[i*4]=255;
   }
   Object.assign(doc.accessors[att.POSITION],{min:lo,max:hi});
   att.JOINTS_0=add(joints,'VEC4',count);
   att.WEIGHTS_0=add(weights,'VEC4',count,true);
  }
 }
 doc.buffers[0].byteLength=size;
 const json=Buffer.from(JSON.stringify(doc)),len=align(json.length);
 const h=Buffer.alloc(28+len,32);
 h.write('glTF');h.writeUInt32LE(2,4);h.writeUInt32LE(h.length+size,8);
 h.writeUInt32LE(len,12);h.write('JSON',16);json.copy(h,20);
 h.writeUInt32LE(size,20+len);h.write('BIN\0',24+len);
 return Buffer.concat([h,...chunks]);
}
function audit(file){
 const {doc,views}=check(file),s=doc.skins[0];
 let weighted=0;
 assert.equal(doc.skins.length,1);
 assert.equal(s.joints.length*16,views[s.inverseBindMatrices].length);
 assert.equal(doc.animations.length,1);
 assert(doc.animations[0].channels.every(a=>s.joints.includes(a.target.node)));
 assert.equal(doc.nodes.length,doc.meshes.length+s.joints.length);
 for(const node of doc.nodes){
  if(node.mesh===undefined)continue;
  assert.equal(node.skin,0);
  for(const {attributes:a} of doc.meshes[node.mesh].primitives){
   const v=views[a.POSITION],j=views[a.JOINTS_0],w=views[a.WEIGHTS_0];
   assert.equal(j.length*3,v.length*4);assert.equal(j.length,w.length);
   assert(doc.accessors[a.WEIGHTS_0].normalized);
   assert.equal(node.name,doc.nodes[s.joints[j[0]]].name+' | Shell');
   for(let i=0;i<j.length;i++)assert((i%4===0)?(j[i]===j[0]&&w[i]===255):(j[i]===0&&w[i]===0));
   weighted+=v.length/3;
  }
 }
 return {bytes:file.length,joints:s.joints.length,meshes:doc.meshes.length,weighted,animations:doc.animations.length,tracks:doc.animations[0].channels.length};
}

module.exports={encodeSkin,audit};
