const fs=require('fs'),vm=require('vm'),assert=require('assert');
const code=['WorldStreamer','ProceduralAnimatorIK','CombatStateMachine','OpenWorldBossAI'].map(n=>fs.readFileSync(n+'.js','utf8')).join('\n');
vm.runInNewContext(code+`
const w=new WorldStreamer(),a=new ProceduralAnimatorIK(),c=new CombatStateMachine(),b=new OpenWorldBossAI();
let p={x:0,z:0,y:w.height(0,0),heading:0,hp:100,jumps:0,vy:0,mounted:false};
for(let i=0;i<60;i++)w.update(p,1/60);
assert.equal(w.chunks.size,81);
let e={id:'test',x:0,z:1,hp:100};
c.request('light',p);for(let i=0;i<45;i++)c.update(p,[e],1/60);
assert.equal(e.hp,82);
c.request('heavy',p);assert.equal(c.request('dodge',p),true);
p.mounted=true;a.update(p,{x:0,z:1,jump:true},w,1/60);assert.equal(a.feet.length,4);
a.update(p,{x:0,z:1,jump:true},w,1/60);assert.equal(p.jumps,2);
p.x=1000;for(let i=0;i<40;i++)w.update(p,1/60);assert.equal(w.chunks.size,81);
w.time=.9;b.update(p,w,c,1/60);assert.ok(b.targets.includes(b.boss));
console.log('PASS: streaming, hit deduplication, cancel, mount IK, double jump, night encounter');
`,{assert,console});
