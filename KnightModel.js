import * as T from 'three';
import {GLTFLoader} from 'https://cdn.jsdelivr.net/npm/three@0.137.5/examples/jsm/loaders/GLTFLoader.js';
import {FBXLoader} from 'https://cdn.jsdelivr.net/npm/three@0.137.5/examples/jsm/loaders/FBXLoader.js';
const failures={};
const report=msg=>console.info('[Knight]',msg);
async function buildLocomotion(model){
 const pairs=[['Body_Low_01','Hips','Body_High_02','Spine'],['Body_High_02','Spine','Head_03','Neck'],['Leg_High_R_039','RightUpLeg','Leg_Low_R_040','RightLeg'],['Leg_Low_R_040','RightLeg','Foot_R_041','RightFoot'],['Leg_High_L_042','LeftUpLeg','Leg_Low_L_043','LeftLeg'],['Leg_Low_L_043','LeftLeg','Foot_L_044','LeftFoot'],['Arm_High_R_04','RightArm','Arm_Low_R_05','RightForeArm'],['Arm_Low_R_05','RightForeArm','Hnad_R_06','RightHand'],['Arm_High_L_021','LeftArm','Arm_Low_L_022','LeftForeArm'],['Arm_Low_L_022','LeftForeArm','Hand_L_023','LeftHand']];
 const bones=[];model.traverse(o=>{if(o.isBone)bones.push(o)});const base=bones.map(b=>({b,q:b.quaternion.clone(),p:b.position.clone(),s:b.scale.clone()}));
 const pos=b=>b.getWorldPosition(new T.Vector3());const direction=(a,b)=>pos(b).sub(pos(a)).normalize();
 function basis(r,l,hip,head){const x=direction(l,r),y=direction(hip,head);const z=x.clone().cross(y).normalize();y.copy(z).cross(x).normalize();return new T.Matrix4().makeBasis(x,y,z);}
 const target=n=>{const b=model.getObjectByName(n);if(!b)throw Error('Missing knight joint '+n);return b;};
 const tb=basis(target('Leg_High_R_039'),target('Leg_High_L_042'),target('Body_Low_01'),target('Head_03'));
 // Transform directions using the full inverse parent matrix, including mirrored scales.
 function alignJoint(a,c,desired){
   const inv=a.parent.matrixWorld.clone().invert();
   const current=pos(c).sub(pos(a)).transformDirection(inv);
   const goal=desired.clone().transformDirection(inv);
   const delta=new T.Quaternion().setFromUnitVectors(current,goal);
   a.quaternion.premultiply(delta).normalize();a.updateMatrixWorld(true);
 }
 report('Joint correction: full parent matrix, including mirrored bone scales; no stance clamp');
 const out={};for(const [key,file] of [['idle','Breathing Idle.fbx'],['walk','Walking.fbx'],['run','Running.fbx'],["roll", "Sprinting Forward Roll.fbx"],["combatIdle", "sword and shield idle.fbx"],["guard", "sword and shield block idle.fbx"],["attack1", "Sword And Shield Slash(1).fbx"],["parry", "sword and shield block.fbx"]]){
 try { for(const v of base){v.b.quaternion.copy(v.q);v.b.position.copy(v.p);v.b.scale.copy(v.s);}model.updateMatrixWorld(true); let src; for(let attempt=0;attempt<2;attempt++){try{src=await new FBXLoader().loadAsync('./'+encodeURIComponent(file)+'?v=10.9'+(attempt?'&retry=1':''));break;}catch(e){if(attempt)throw e;}}const source=n=>{let b;src.traverse(o=>{if(o.isBone&&o.name.replace(/^mixamorig[:_]?/i,'')===n)b=o});if(!b)throw Error('Missing FBX joint '+n);return b;};
 report(file+": "+src.animations.map(c=>c.name+" "+c.duration+"s / "+c.tracks.length).join(", "));const motion=src.animations.filter(c=>Number.isFinite(c.duration)&&c.duration>0&&c.tracks.length).sort((a,b)=>b.duration-a.duration)[0];if(!motion)throw Error('No valid animation in '+file);src.updateMatrixWorld(true);const sb=basis(source('RightUpLeg'),source('LeftUpLeg'),source('Hips'),source('Head'));const map=tb.clone().multiply(sb.clone().invert());const sm=new T.AnimationMixer(src);sm.clipAction(motion).play();const times=[],values=base.map(()=>[]);const count=Math.max(1,Math.ceil(motion.duration*30));
 const joints=pairs.map(([a,b,c,d])=>[target(a),source(b),target(c),source(d)]);
 for(let i=0;i<=count;i++){const t=i/count*motion.duration;sm.setTime(Math.min(t,motion.duration-0.00001));src.updateMatrixWorld(true);for(const v of base){v.b.quaternion.copy(v.q);v.b.position.copy(v.p);v.b.scale.copy(v.s);}model.updateMatrixWorld(true);
 for(const [a,b,c,d] of joints){
   let desired=direction(b,d).transformDirection(map);
   // Express arm directions relative to the animated torso, not the static rest frame.
   if(key==='attack1' && /Arm_/.test(a.name)){
     const liveSource=basis(source('RightArm'),source('LeftArm'),source('Hips'),source('Neck'));
     const liveTarget=basis(target('Arm_High_R_04'),target('Arm_High_L_021'),target('Body_Low_01'),target('Head_03'));
     desired=direction(b,d).transformDirection(liveTarget.clone().multiply(liveSource.clone().invert()));
   }
   alignJoint(a,c,desired);
 }
 // Wind-up only: roll the sword hand around the forearm axis to turn the blade edge.
 if(key==='attack1'){
   const u=t/motion.duration;
   const weight=Math.sin(Math.PI*Math.min(1,u/.42));
   if(u<.42){
     const hand=target('Hnad_R_06'),forearm=target('Arm_Low_R_05');
     const axis=direction(forearm,hand).transformDirection(hand.parent.matrixWorld.clone().invert());
     hand.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(axis,Math.PI/3*weight)).normalize();
     hand.updateMatrixWorld(true);
   }
 }
 times.push(t);base.forEach((v,j)=>{const q=v.b.quaternion.clone();const arr=values[j];if(arr.length){const prev=new T.Quaternion().fromArray(arr,arr.length-4);if(prev.dot(q)<0)q.set(-q.x,-q.y,-q.z,-q.w);}arr.push(...q.toArray());});}
 const tracks=[];base.forEach((v,j)=>{tracks.push(new T.QuaternionKeyframeTrack(v.b.name+'.quaternion',times,values[j]));tracks.push(new T.VectorKeyframeTrack(v.b.name+'.position',[0,motion.duration],[...v.p.toArray(),...v.p.toArray()]));tracks.push(new T.VectorKeyframeTrack(v.b.name+'.scale',[0,motion.duration],[...v.s.toArray(),...v.s.toArray()]));v.b.quaternion.copy(v.q);});out[key]=new T.AnimationClip('Mixamo '+key,motion.duration,tracks);sm.stopAllAction(); if(!out[key].validate()) {delete out[key];throw Error("Invalid retargeted tracks");} report(key+": "+motion.duration.toFixed(2)+"s, "+motion.tracks.length+" source tracks"); } catch(e){failures[key]=e.message||String(e);report(key+": "+failures[key]); } }
 for(const v of base){v.b.quaternion.copy(v.q);v.b.position.copy(v.p);v.b.scale.copy(v.s);}model.updateMatrixWorld(true);return out;
}

export async function loadKnight(){
 const g=await new GLTFLoader().loadAsync('./chess_knight.glb');
 const model=g.scene, root=new T.Group(), pivot=new T.Group(); root.add(pivot);pivot.add(model);
 const materials=new Set();model.traverse(o=>{if(o.isMesh){for(const m of [].concat(o.material)){if(m.color&&!materials.has(m)){materials.add(m);m.color.multiplyScalar(.32);}}o.frustumCulled=false;}});
 const mixer=new T.AnimationMixer(model), original=g.animations[0];
 const initial=mixer.clipAction(original);initial.setLoop(T.LoopOnce,1);initial.play();initial.paused=true;mixer.update(0);model.updateMatrixWorld(true);
 const box=new T.Box3().setFromObject(model),size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3()),s=2/Math.max(size.y,.001);
 pivot.scale.setScalar(s);pivot.position.set(-center.x*s,-box.min.y*s,-center.z*s);root.updateMatrixWorld(true);
 const clips=await buildLocomotion(model);// The GLB includes several seconds of idle after the actual swing.
 const heavyEnd=Math.min(2.5,original.duration);
 const heavyTracks=original.tracks.map(track=>{const n=track.getValueSize(),times=[],values=[],sample=track.createInterpolant();for(let i=0;i<Math.ceil(heavyEnd*30);i++){const t=i/30;times.push(t);values.push(...sample.evaluate(t));}times.push(heavyEnd);values.push(...sample.evaluate(heavyEnd));return new track.constructor(track.name,times,values,track.getInterpolation());});
 clips.originalAttack=new T.AnimationClip('Original slash trimmed',heavyEnd,heavyTracks);
 for(const key of ['idle','walk','run'])if(!clips[key])throw Error('Missing animation: '+key+' — '+(failures[key]||'unknown error'));
 const fallback={combatIdle:'idle',guard:'combatIdle',parry:'guard',roll:'idle',attack1:'idle',attack2:'attack1'};
 for(const [key,alt] of Object.entries(fallback))if(!clips[key]){clips[key]=clips[alt];report('Fallback '+key+': '+(failures[key]||'missing clip'));}
 const missing=Object.keys(failures);if(missing.length){const notice=document.getElementById('message');if(notice)notice.textContent='Animation fallback: '+missing.map(k=>k+' ('+failures[k]+')').join('; ');}
 initial.stop();const skin=[];model.traverse(o=>{if(o.isSkinnedMesh)skin.push(o);});return {root,mixer,clips,skin};
}
export class KnightModel {
 constructor(T,asset){Object.assign(this,asset);this.mode='';this.previousState='';this.action=null;}
 update(p,a,c,dt){
 this.root.position.y=p.mounted?1.1:0;
 const state=c.state;let name=state==='dodge'?'roll':state==='guard'?'guard':state==='parry'?'parry':state==='heavy'?'originalAttack':state==='light'?(c.lightClip||'attack1'):a.speed<.25?'idle':a.speed<4?'walk':'run';
 const once=['roll','parry','attack1','attack2','originalAttack'].includes(name);
 if(name!==this.mode||(once&&c.actionSerial!==this.lastSerial)){if(once||this.mode==='roll'||this.mode==='originalAttack'||this.mode==='attack1'||this.mode==='attack2')this.mixer.stopAllAction();const next=this.mixer.clipAction(this.clips[name],undefined);next.reset();next.enabled=true;next.setEffectiveWeight(1);next.setLoop(once?T.LoopOnce:T.LoopRepeat,once?1:Infinity);next.clampWhenFinished=once;next.play();if(this.action&&this.action!==next){if(once||this.mode==='roll'||this.mode==='originalAttack'||this.mode==='attack1'||this.mode==='attack2'){this.action.stop();}else{this.action.fadeOut(.12);next.fadeIn(.12);}}this.action=next;this.mode=name;}
 if(once){this.action.setEffectiveTimeScale(1);}else this.action.setEffectiveTimeScale(name==='walk'?Math.max(.65,a.speed/3):name==='run'?Math.max(.75,a.speed/6):1);
 if(once){this.action.time=Math.min(this.clips[name].duration,Math.max(0,c.elapsed));this.mixer.update(0);}else this.mixer.update(c.freeze>0&&once?0:dt);// Ground the animated mesh, not the static bind-pose bounding box.
 if(name==='roll'&&!p.mounted){
   // Refresh ancestor transforms and SkinnedMesh bind inverses before CPU skinning.
   if(this.root.parent)this.root.parent.updateWorldMatrix(true,false);
   this.root.updateMatrixWorld(true);
   const origin=this.root.getWorldPosition(new T.Vector3());let min=Infinity;
   const vertex=new T.Vector3();
   for(const mesh of this.skin){const pos=mesh.geometry.attributes.position;mesh.skeleton.update();for(let i=0;i<pos.count;i++){vertex.fromBufferAttribute(pos,i);mesh.boneTransform(i,vertex);mesh.localToWorld(vertex);min=Math.min(min,vertex.y-origin.y);}}
   // Signed correction: lower an airborne pose as well as lift a penetrating pose.
   if(Number.isFinite(min)){this.root.position.y=.015-min;this.root.updateMatrixWorld(true);}
 }
 this.previousState=state;this.lastElapsed=c.elapsed;this.lastSerial=c.actionSerial;
 }
}
