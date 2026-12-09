// Distance-scaled AI with telegraphs, mounted counterattacks and destructible props.
class OpenWorldBossAI {
 config={aggro:19,ambientRange:65,bossAggro:34,patrolSpeed:1.2,chaseSpeed:3.4,bossSpeed:5,attackRange:2.6,nightBossHP:240};
 boss={id:'warden',x:18,z:35,homeX:18,homeZ:35,hp:240,maxHP:240,phase:0,boss:true};targets=[];
 update(p,w,combat,dt){
   let c=this.config;this.targets=[];
   for(let chunk of w.chunks.values())if(chunk.detail)for(let e of chunk.enemies)this.targets.push(e);
   if(w.night&&this.boss.hp>0)this.targets.push(this.boss);
   for(let e of this.targets){if(e.hp<=0)continue;
     let dx=p.x-e.x,dz=p.z-e.z,d=Math.hypot(dx,dz),aggro=e.boss?c.bossAggro:c.aggro;e.phase+=dt;
     if(d>aggro){e.mode='patrol';e.wind=0;e.x=e.homeX+Math.sin(e.phase*.5)*4;e.z=e.homeZ+Math.cos(e.phase*.5)*4;continue;}
     let reach=e.boss?(p.mounted?7:4):c.attackRange;
     if(e.wind>0){e.mode='windup';e.wind-=dt;if(e.wind<=0){e.mode='strike';if(d<reach+1&&!combat.invulnerable)p.hp=Math.max(0,p.hp-(e.boss?24:9));if(e.boss){for(let chunk of w.chunks.values())for(let o of chunk.objects)if(o.type==='ruin'&&Math.hypot(o.x-e.x,o.z-e.z)<9)o.broken=true;}e.cool=e.boss?1.3:1.1;}continue;}
     e.cool=Math.max(0,(e.cool||0)-dt);
     if(d>reach){e.mode='chase';let v=e.boss?c.bossSpeed:c.chaseSpeed;if(e.boss&&p.mounted)v*=1.5;e.x+=dx/d*v*dt;e.z+=dz/d*v*dt;}
     else if(!e.cool){e.wind=e.boss?.85:.55;e.mode='windup';}
   }
 }
}
