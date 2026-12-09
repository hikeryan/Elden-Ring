// Fixed-timestep attack curves, one strike per target, late combo buffer.
class CombatStateMachine {
 config={maxStamina:100,regen:23,lightCost:16,heavyCost:30,dodgeCost:20,lightDuration:.55,heavyDuration:1.15,dodgeDuration:.62,dodgeDistance:3.5,hitstopFrames:4};
 lightClip='attack1';nextLight=0;actionSerial=0;stamina=100;state='idle';elapsed=0;buffer=null;freeze=0;hit=new Set();spark=[];shake=0;
 duration(){return this.config[this.state+'Duration']??1;}
 request(type,p){let c=this.config;
   if(type==='dodge'&&(this.state==='idle'||(this.state==='heavy'&&this.elapsed<this.duration()*.3)))return this.start(type);
   if(this.state==='idle')return this.start(type);
   if(this.elapsed>=this.duration()*.8&&type!=='dodge')this.buffer=type;
   return false;
 }
 start(type){let cost=this.config[type+'Cost'];if(!cost||this.stamina<cost)return false;this.stamina-=cost;this.actionSerial++;if(type==='light'){this.lightClip=this.nextLight?'attack2':'attack1';this.nextLight=1-this.nextLight;this.config.lightDuration=this.config[this.lightClip+'Duration']??this.config.lightDuration;}this.state=type;this.elapsed=0;this.hit.clear();return true;}
 update(p,targets,dt){
  if(this.freeze>0){this.freeze--;return;}
  this.shake*=.83;this.spark=this.spark.filter(s=>(s.life-=dt)>0);
  if(this.state==='idle'){this.stamina=Math.min(this.config.maxStamina,this.stamina+this.config.regen*dt);p.locked=false;return;}
  const previousElapsed=this.elapsed;this.elapsed+=dt;let q=this.elapsed/this.duration(),heavy=this.state==='heavy',dodge=this.state==='dodge';p.locked=true;
  if(dodge){
    const progress=t=>{const u=Math.max(0,Math.min(1,t/this.duration()));return u*u*(3-2*u);};
    const distance=this.config.dodgeDistance*(progress(this.elapsed)-progress(previousElapsed));
    p.x+=Math.sin(p.heading)*distance;p.z+=Math.cos(p.heading)*distance;
  }else if(!heavy&&q>.35&&q<.56){p.x+=Math.sin(p.heading)*2*dt;p.z+=Math.cos(p.heading)*2*dt;}
  if(!dodge&&q>=(heavy?.48:.32)&&q<=(heavy?.65:.53)){
    for(let e of targets){let dx=e.x-p.x,dz=e.z-p.z,d=Math.hypot(dx,dz),a=Math.atan2(dx,dz)-p.heading;if(e.hp>0&&d<(p.mounted?4:heavy?3:2.4)&&Math.cos(a)>.25&&!this.hit.has(e.id)){this.hit.add(e.id);e.hp=Math.max(0,e.hp-(heavy?36:18));this.freeze=this.config.hitstopFrames;this.shake=heavy?9:4;for(let i=0;i<12;i++)this.spark.push({x:e.x,z:e.z,angle:i*Math.PI/6,life:.3});}}
  }
  if(q>=1){this.state='idle';p.locked=false;let b=this.buffer;this.buffer=null;if(b)this.start(b);}
 }
 get invulnerable(){return this.state==='dodge'&&this.elapsed<.38;}
}
