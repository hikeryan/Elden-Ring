// Procedural gait, stance-locking feet and analytic two-bone IK.
class ProceduralAnimatorIK {
 config={walk:3,jog:5,sprint:8,mount:13,acceleration:15,ikWeight:.9,legLength:.58,gravity:18,jump:6,turnLean:.3};
 phase=0;feet=[];lean=0;lastHeading=0;speed=0;roll=0;
 static solve(hip,foot,L){let dx=foot.x-hip.x,dy=foot.y-hip.y,dz=foot.z-hip.z,d=Math.max(.001,Math.hypot(dx,dy,dz)),r=Math.min(d,L*1.999),bend=Math.sqrt(Math.max(0,L*L-r*r/4)),nx=dx/d,ny=dy/d,nz=dz/d;let px=-ny,py=nx,pz=0,plen=Math.hypot(px,py)||1;return {x:hip.x+nx*r/2+px/plen*bend,y:hip.y+ny*r/2+py/plen*bend,z:hip.z+nz*r/2+pz*bend};}
 update(p,input,w,dt){
   let c=this.config,dx=input.x,dz=input.z,m=Math.hypot(dx,dz),target=0;
   if(m&&!p.locked){dx/=m;dz/=m;let heading=Math.atan2(dx,dz),turn=Math.atan2(Math.sin(heading-p.heading),Math.cos(heading-p.heading));p.heading+=turn*Math.min(1,dt*12);this.lean+=(turn*c.turnLean-this.lean)*dt*5;target=(p.mounted?c.mount:input.sprint?c.sprint:input.walk?c.walk:c.jog)*({water:.6,mud:.78,stone:1}[w.surface(p.x,p.z)])*Math.max(.55,1-w.slope(p.x,p.z)*.5);}
   else this.lean*=Math.max(0,1-dt*5);
   this.speed+=(target-this.speed)*Math.min(1,dt*c.acceleration*.25);
   if(!p.locked){p.x+=Math.sin(p.heading)*this.speed*dt;p.z+=Math.cos(p.heading)*this.speed*dt;}
   let ground=w.height(p.x,p.z);
   if(!p.locked&&input.jump&&p.jumps<(p.mounted?2:1)){p.vy=c.jump;p.jumps++;if(p.mounted&&p.jumps===2){p.x+=Math.sin(p.heading)*3;p.z+=Math.cos(p.heading)*3;}}
   p.vy-=c.gravity*dt;p.y+=p.vy*dt;
   if(p.y<=ground){if(p.vy< -9)this.roll=.45;p.y=ground;p.vy=0;p.jumps=0;}
   this.roll=Math.max(0,this.roll-dt);this.phase+=dt*this.speed*.9;
   let n=p.mounted?4:2;
   for(let i=0;i<n;i++){let a=this.phase+i*Math.PI,side=i%2?1:-1,fore=p.mounted?(i<2?.7:-.7):0,step=Math.sin(a)*.38*Math.min(1,this.speed),lift=Math.max(0,Math.cos(a))*.26*Math.min(1,this.speed);
     let x=p.x+Math.cos(p.heading)*side*.23+Math.sin(p.heading)*(fore+step),z=p.z-Math.sin(p.heading)*side*.23+Math.cos(p.heading)*(fore+step),f=this.feet[i];
     let stance=Math.cos(a)<=0&&this.speed>.2&&!p.jumps;
     if(stance&&f&&f.stance&&Math.hypot(f.x-x,f.z-z)<.7){x=f.x;z=f.z;}
     let y=p.y+lift+(w.height(x,z)-p.y)*c.ikWeight;
     if(p.jumps)y=p.y-.15;
     let hip={x:p.x+Math.cos(p.heading)*side*.23+Math.sin(p.heading)*fore,y:p.y+(p.mounted?1.05:1),z:p.z-Math.sin(p.heading)*side*.23+Math.cos(p.heading)*fore};
     let foot={x,y,z,stance,hip};foot.knee=ProceduralAnimatorIK.solve(hip,foot,c.legLength);this.feet[i]=foot;
   }this.feet.length=n;
 }
}
