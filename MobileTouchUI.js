class MobileTouchUI {
 constructor(){this.keys=new Set();this.pressed=new Set();this.x=0;this.z=0;this.yaw=0;this.pitch=.38;this.charge=0;this.heavyDown=0;
 for(const el of document.querySelectorAll("#actions, #actions button, #stick, #stick span")){el.style.userSelect="none";el.style.webkitUserSelect="none";el.style.webkitTouchCallout="none";el.addEventListener("contextmenu",e=>e.preventDefault());el.addEventListener("selectstart",e=>e.preventDefault());el.addEventListener("touchstart",e=>e.preventDefault(),{passive:false});}
 const down=k=>{if(!this.keys.has(k))this.pressed.add(k);this.keys.add(k)},up=k=>{this.keys.delete(k);if(k==='k'&&this.heavyDown){this.charge=Math.min(1,(performance.now()-this.heavyDown)/900);this.pressed.add('heavy-release');this.heavyDown=0}};
 addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(['w','a','s','d','shift','j','k','l','q','e','f','m',' '].includes(k)){e.preventDefault();if(k==='k'&&!this.keys.has(k))this.heavyDown=performance.now();down(k)}});addEventListener('keyup',e=>up(e.key.toLowerCase()));
 for(const el of document.querySelectorAll('[data-key]')){let k=el.dataset.key;el.onpointerdown=e=>{e.preventDefault();el.setPointerCapture(e.pointerId);if(k==='k')this.heavyDown=performance.now();down(k)};el.onpointerup=()=>up(k);el.onlostpointercapture=el.onpointercancel=()=>{this.keys.delete(k);this.heavyDown=0};}
 const j=document.querySelector('#stick'),knob=j.firstElementChild;let id=null,ox=0,oz=0;
 j.onpointerdown=e=>{id=e.pointerId;j.setPointerCapture(id);ox=e.clientX;oz=e.clientY;knob.style.transform='translate(0,0)'};
 j.onpointermove=e=>{if(e.pointerId!==id)return;let dx=e.clientX-ox,dz=e.clientY-oz,r=Math.max(1,Math.hypot(dx,dz)/45);this.x=dx/r/45;this.z=dz/r/45;knob.style.transform='translate('+dx/r+'px,'+dz/r+'px)'};
 j.onpointerup=j.onpointercancel=()=>{id=null;this.x=this.z=0;knob.style.transform='none'};
 const canvas=document.querySelector('canvas');let pointer=null;
 canvas.onpointerdown=e=>{pointer=e.pointerId;canvas.setPointerCapture(pointer)};canvas.onpointermove=e=>{if(pointer===e.pointerId){this.yaw-=e.movementX*.006;this.pitch=Math.max(.12,Math.min(.85,this.pitch+e.movementY*.004))}};canvas.onpointerup=canvas.onpointercancel=()=>pointer=null;
 addEventListener('blur',()=>{this.keys.clear();this.pressed.clear();this.x=this.z=0;this.heavyDown=0});
 document.querySelector('#size').oninput=e=>document.documentElement.style.setProperty('--control-scale',e.target.value);
 }
 movement(){let x=this.x+Number(this.keys.has('d'))-Number(this.keys.has('a')),z=this.z+Number(this.keys.has('s'))-Number(this.keys.has('w'));return {x:x*Math.cos(this.yaw)+z*Math.sin(this.yaw),z:-x*Math.sin(this.yaw)+z*Math.cos(this.yaw),sprint:this.keys.has('shift')||Math.hypot(this.x,this.z)>.88,jump:this.pressed.has(' ')}}
 pulse(ms=25){try{navigator.vibrate?.(ms)}catch{}}
}
