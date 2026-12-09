// Original procedural animation poses, using the existing articulated meshes.
class PlayerMotion {
 static smooth(t){t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)}
 static sample(keys,t){let i=1;while(i<keys.length-1&&t>keys[i][0])i++;let a=keys[i-1],b=keys[i],f=this.smooth((t-a[0])/(b[0]-a[0]));return a.slice(1).map((v,j)=>v+(b[j+1]-v)*f)}
 static pose(r,p,a,c){
  let q=Math.min(1,c.elapsed/c.duration()),walk=Math.min(1,a.speed/5),phase=a.phase*2,breath=Math.sin(performance.now()*.002)*.025;
  r.body.rotation.set(walk*.12,0,Math.sin(phase)*.035*walk);r.body.position.set(0,(p.mounted?1.1:0)+breath+Math.abs(Math.sin(phase))*.035*walk,0);
  r.arms[0].rotation.set(Math.sin(phase)*.48*walk,0,.12);r.arms[1].rotation.set(-.28-Math.sin(phase)*.23*walk,0,-.18);r.elbows[0].rotation.set(-.25,0,0);r.elbows[1].rotation.set(-.65,0,0);
  if(p.mounted)return;
  if(p.jumps){for(let {leg,shin} of r.legs){leg.rotation.x=-.5;shin.rotation.x=1.0}}
  if(c.state==='dodge'){
   let tuck=this.sample([[0,0],[.18,1],[.72,1],[1,0]],q)[0],angle=2*Math.PI*this.smooth((q-.12)/.76),h=1-.40*tuck;
   // Rotate around the pelvis rather than the feet, keeping the roll near ground.
   r.body.rotation.set(angle,0,0);r.body.position.set(0,h-Math.cos(angle),-Math.sin(angle));
   for(let i=0;i<2;i++){r.legs[i].leg.rotation.x=-1.65*tuck;r.legs[i].shin.rotation.x=2.05*tuck;r.arms[i].rotation.set(-1.1*tuck,0,i?-.12:.12);r.elbows[i].rotation.x=-1.5*tuck;}
   r.cape.forEach(j=>j.rotation.x=.65*tuck);return;
  }
  if(c.state==='light'||c.state==='heavy'||c.state==='parry'){
   let heavy=c.state==='heavy',parry=c.state==='parry';
   // time, torso yaw, torso pitch, shoulder pitch/yaw/roll, elbow pitch, crouch
   let keys=heavy?[[0,0,0,-.28,0,-.18,-.65,0],[.38,-.65,-.12,-2.5,-.55,-.45,-1.1,.12],[.58,.8,.28,-.8,1.0,-.7,-.25,.20],[.76,.45,.18,.25,.65,-.35,-.5,.12],[1,0,0,-.28,0,-.18,-.65,0]]:parry?[[0,0,0,-.28,0,-.18,-.65,0],[.22,-.2,.08,-1.2,.7,-.5,-1.1,.08],[.55,.2,.05,-1.1,-.6,-.4,-.6,.05],[1,0,0,-.28,0,-.18,-.65,0]]:[[0,0,0,-.28,0,-.18,-.65,0],[.28,-.55,-.06,-.65,-.85,-1.15,-.85,.08],[.53,.7,.16,-1.0,1.0,-.75,-.25,.13],[.72,.4,.08,-.55,.65,-.35,-.55,.06],[1,0,0,-.28,0,-.18,-.65,0]];
   let [yaw,pitch,ax,ay,az,ex,crouch]=this.sample(keys,q);r.body.rotation.set(pitch,yaw,0);r.body.position.y=-crouch;r.arms[1].rotation.set(ax,ay,az);r.elbows[1].rotation.x=ex;r.arms[0].rotation.set(-.3-yaw*.4,0,.25);for(let i=0;i<2;i++){r.legs[i].leg.rotation.x=-crouch*2+(i?1:-1)*yaw*.24;r.legs[i].shin.rotation.x=crouch*3;}
  }
 }
}
