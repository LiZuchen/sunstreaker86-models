'use strict';
// node build.cjs           regenerate in ./build (no writes to the originals)
// node build.cjs --verify  regenerate in memory and compare to the archive
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const makeRig = require('./geometry.cjs');
const { encode, check } = require('./codec.cjs');
const { encodeSkin, audit } = require('./skin.cjs');
const { prepare, compare } = require('./tracks.cjs');
const verify = process.argv.includes('--verify');
const output = path.join(__dirname, 'build');
if (!verify) fs.mkdirSync(output, {recursive:true});

function finish(suffix, file) {
  const name = 'Sunstreaker86-' + suffix + '.glb';
  const {doc} = check(file);
  const hash = crypto.createHash('sha256').update(file).digest('hex');
  if (verify) {
    const ref = fs.readFileSync(path.join(__dirname, name));
    assert(file.equals(ref), name+' differs from archived version, new SHA-256 '+hash);
  } else {
    fs.writeFileSync(path.join(output, name), file);
  }
  console.log(verify?'MATCH':'WROTE',name,doc.meshes.length,'meshes,',doc.animations[0].channels.length,'tracks,',hash);
}

function bake(rig, motion) {
  // Keep the original six-place geometry sampling and JSON number precision.
  const {parts, colors} = rig;
  for (const p of parts) p.verts = p.verts.map(v => Math.round(v*1e6)/1e6);
  return JSON.parse(JSON.stringify({parts, colors, ...motion}));
}

function action(v2) {
  const rig = makeRig(true);
  const sample = v2 ? require('./flight-v2.cjs') : require('./sprint-v1.cjs');
  const {travel,...motion} = sample(rig);
  const scene = prepare(bake(rig, motion),travel);
  const {file} = encode(scene,v2?'Flight V2':'Sprint');
  compare(file,scene);
  if (v2) finish('Flight-V2-Rigid',file);
  const skinned = encodeSkin(file,v2?'Flight V2':'Armature');
  const result = audit(skinned);
  assert.equal(result.joints,35);
  finish(v2?'Flight-V2':'Sprint-V1',skinned);
}

function manual() {
  const rig = makeRig(false);
  const fps = 60;
  const frames = Array.from({length:30*fps+1},(_,i)=>rig.frame(i/fps));
  const {file} = encode(bake(rig, {frames, fps}),null);
  finish('Manual-V4.2',file);
}

action(true);
action(false);
manual();
