// Deterministic terrain generation; bounded active chunks and persistent encounter state.
class WorldStreamer {
  config={chunkSize:48,detailRadius:2,viewRadius:4,loadBudget:3,dayLength:240,weatherInterval:45};
  chunks=new Map(); saved=new Map(); time=.27; weather=0; targetWeather=0; clock=0;
  height(x,z){return 2.2*Math.sin(x*.075)*Math.cos(z*.063)+1.3*Math.sin((x+z)*.12)+.45*Math.cos(z*.34);}
  surface(x,z){let h=this.height(x,z);return h< -1.7?'water':h<-.5?'mud':'stone';}
  slope(x,z){return Math.atan(Math.hypot(this.height(x+.2,z)-this.height(x-.2,z),this.height(x,z+.2)-this.height(x,z-.2))/.4);}
  random(x,z){let a=Math.sin(x*127.1+z*311.7)*43758.5453;return a-Math.floor(a);}
  update(p,dt){
    const c=this.config; this.time=(this.time+dt/c.dayLength)%1;this.clock+=dt;
    if(this.clock>c.weatherInterval){this.clock=0;this.targetWeather=(this.targetWeather+1)%3;}
    this.weather+=(this.targetWeather-this.weather)*Math.min(1,dt*.4);
    let cx=Math.floor(p.x/c.chunkSize),cz=Math.floor(p.z/c.chunkSize),want=[];
    for(let i=-c.viewRadius;i<=c.viewRadius;i++)for(let j=-c.viewRadius;j<=c.viewRadius;j++)want.push({x:cx+i,z:cz+j,d:Math.max(Math.abs(i),Math.abs(j))});
    want.sort((a,b)=>a.d-b.d);
    let count=0;
    for(let q of want){let k=q.x+','+q.z;if(!this.chunks.has(k)&&count<c.loadBudget){this.chunks.set(k,this.make(q));count++;}let chunk=this.chunks.get(k);if(chunk)chunk.detail=q.d<=c.detailRadius;}
    for(let [k,v] of this.chunks)if(Math.max(Math.abs(v.x-cx),Math.abs(v.z-cz))>c.viewRadius+1){this.saved.set(k,v.enemies.map(e=>({id:e.id,hp:e.hp})));this.chunks.delete(k);}
  }
  make(q){let s=this.config.chunkSize,k=q.x+','+q.z,objects=[],enemies=[];
    for(let n=0;n<12;n++){let x=(q.x+this.random(q.x+n*7,q.z))*s,z=(q.z+this.random(q.z+n*11,q.x))*s;objects.push({x,z,type:n===0?'ruin':'tree',broken:false});}
    if(this.random(q.x,q.z)>.35){let id=k+'-0',hp=this.saved.get(k)?.find(e=>e.id===id)?.hp??45;enemies.push({id,x:(q.x+.5)*s,z:(q.z+.5)*s,hp,maxHP:45,phase:0,homeX:(q.x+.5)*s,homeZ:(q.z+.5)*s});}
    return {...q,objects,enemies,detail:false};
  }
  get night(){return this.time<.22||this.time>.78;}
}
