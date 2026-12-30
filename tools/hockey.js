import {el,L,button,row} from "./ui.js?v=2";

export function hockey({show,paint,points,end,level,onPause,cleanup}){
  const canvas=el("canvas",{width:960,height:500,className:"rink"});
  const ctx=canvas.getContext("2d");
  const pads=[{color:"#54e0f8"},{color:"#ff8399"}],keys=new Set(),touch=new Map();
  const directions=[["KeyA","KeyD","KeyW","KeyS"],["ArrowLeft","ArrowRight","ArrowUp","ArrowDown"]];
  const clamp=(x,min,max)=>Math.min(max,Math.max(min,x));
  let puck,delay,frame,last,playing=false;
  const radius=[48,41,34][level],goal=[126,105,88][level];
  function serve(d){
    pads.forEach((p,i)=>Object.assign(p,{x:i?830:130,y:250,target:null}));
    puck={x:480,y:250,vx:d*(230+level*60),vy:Math.random()*260-130};
    delay=.8;
  }
  function tick(dt){
    pads.forEach((p,i)=>{
      const [l,r,u,d]=directions[i].map(code=>Number(keys.has(code)));
      const dx=p.target?p.target.x-p.x:(r-l)*940,dy=p.target?p.target.y-p.y:(d-u)*940;
      const ratio=Math.min(1,(p.target?1150:570)*dt/(Math.hypot(dx,dy)||1));
      const x=p.x,y=p.y;
      p.x=clamp(x+dx*ratio,i*480+radius+7,(i+1)*480-radius-7);
      p.y=clamp(y+dy*ratio,radius+7,493-radius);
      p.vx=(p.x-x)/dt;p.vy=(p.y-y)/dt;
    });
    if(delay>0){delay-=dt;return;}
    const b=puck;
    b.x+=b.vx*dt;b.y+=b.vy*dt;
    for(const p of pads){
      const dx=b.x-p.x,dy=b.y-p.y,dist=Math.hypot(dx,dy)||.001;
      if(dist>=radius+18)continue;
      const nx=dx/dist,ny=dy/dist;
      b.x=p.x+nx*(radius+18);b.y=p.y+ny*(radius+18);
      const v=(b.vx-p.vx)*nx+(b.vy-p.vy)*ny;
      if(v<0){
        b.vx-=2*v*nx;b.vy-=2*v*ny;
        const speed=Math.hypot(b.vx,b.vy)||1;
        const gain=clamp(speed,300,990)/speed;
        b.vx*=gain;b.vy*=gain;
      }
    }
    if(b.y<24||b.y>476){b.vy=Math.abs(b.vy)*(b.y<24?1:-1);b.y=clamp(b.y,24,476);}
    if(b.x<24||b.x>936){
      if(Math.abs(b.y-250)<goal-12){
        const i=Number(b.x<24);points[i]++;paint();
        if(points[i]===5){end();return;}
        serve(i?-1:1);
      }else{
        b.vx=Math.max(70,Math.abs(b.vx))*(b.x<24?1:-1);b.x=clamp(b.x,24,936);
      }
    }
  }
  function disk(x,y,r,fill,border){
    ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fillStyle=fill;ctx.fill();
    ctx.lineWidth=4;ctx.strokeStyle=border;ctx.stroke();
  }
  function draw(){
    ctx.fillStyle="#14263e";ctx.fillRect(0,0,960,500);
    ctx.fillStyle="#395169";ctx.fillRect(478,0,4,500);
    disk(480,250,86,"transparent","#395169");
    ctx.lineWidth=12;ctx.strokeStyle="#baf5e6";ctx.strokeRect(0,0,960,500);
    pads.forEach((p,i)=>{
      ctx.fillStyle=p.color;ctx.fillRect(i?946:0,250-goal,14,goal*2);
      disk(p.x,p.y,radius,p.color,"#fefaff");
      disk(p.x,p.y,radius*.56,"#15243460","#15243440");
    });
    disk(puck.x,puck.y,17,"#ffd656","#fff7ae");
  }
  function loop(ms){
    let dt=Math.min(.05,(ms-last)/1000);last=ms;
    while(playing&&dt>0){const step=Math.min(dt,1/160);tick(step);dt-=step;}
    draw();if(playing)frame=requestAnimationFrame(loop);
  }
  const play=button(L("Oyna","Play"),()=>{
    if(playing){pause();return;}
    playing=true;last=performance.now();play.replaceChildren(L("Duraklat","Pause"));frame=requestAnimationFrame(loop);
  },true);
  function pause(){
    playing=false;keys.clear();touch.clear();pads.forEach(p=>p.target=null);
    cancelAnimationFrame(frame);play.replaceChildren(L("Oyna","Play"));
  }
  function pos(e){
    const r=canvas.getBoundingClientRect();
    return {x:(e.clientX-r.left)*960/r.width,y:(e.clientY-r.top)*500/r.height};
  }
  canvas.onpointerdown=e=>{
    if(!playing)return;
    const target=pos(e),i=Number(target.x>=480);
    if(pads[i].target)return;
    canvas.setPointerCapture(e.pointerId);touch.set(e.pointerId,i);pads[i].target=target;
  };
  canvas.onpointermove=e=>{if(touch.has(e.pointerId))pads[touch.get(e.pointerId)].target=pos(e);};
  canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=e=>{
    if(touch.has(e.pointerId))pads[touch.get(e.pointerId)].target=null;
    touch.delete(e.pointerId);
  };
  const controller=new AbortController();
  const opts={signal:controller.signal};
  const codes=directions.flat();
  addEventListener("keydown",e=>{
    if(!playing||!codes.includes(e.code)||e.metaKey||e.ctrlKey||e.altKey)return;
    keys.add(e.code);e.preventDefault();
  },opts);
  addEventListener("keyup",e=>keys.delete(e.code),opts);
  addEventListener("blur",pause,opts);
  onPause(pause);cleanup(()=>{pause();controller.abort();});
  serve(Math.random()<.5?-1:1);draw();
  show(canvas,row(play));
}
