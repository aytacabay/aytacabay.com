import {el,t,L,row,button,hint} from "./ui.js?v=2";

export function mount(ui) {
  const view=el("canvas",{width:960,height:480,className:"game-canvas",tabIndex:0,ariaLabel:t("Güneş Koşusu","Sun Run")});
  const c=view.getContext("2d");
  const keys=new Set();
  const status=el("strong",{role:"status"});
  const reset=button(L("Yeniden başla","Restart"),()=>start(0));
  const play=button("",()=>{
    if(state==="win"||state==="lost")start(0);
    if(state==="cleared")start(stage+1);
    state=state==="playing"?"paused":"playing";update();
  },true);
  const control=row();
  control.classList.add("game-pad");
  const all=["ArrowLeft","ArrowRight","Space"];
  const pi=Math.PI;
  let stage,score,lives,baseScore,state,p,clock=0,cam,plats,lemons,hazards,end,coyote,queued;
  function start(n) {
    if(!n){lives=3;score=0;}
    baseScore=score;
    stage=n;state="ready";
    plats=[{x:0,y:377,w:420}];lemons=[];hazards=[];
    for(let i=1;i<=7+n*2;i++){
      const before=plats.at(-1),x=before.x+before.w+65+(i%3)*15+stage*10;
      const y=355-Math.round(Math.sin(i*1.3+stage)*39);
      const w=i===7+n*2?480:260-(i%3)*28;
      plats.push({x,y,w});
      for(let j=0;j<3;j++)lemons.push({x:x+52+j*51,y:y-58-(j===1?32:0),taken:false});
      if(i%(3-n)===0&&w<400)hazards.push({x:x+w*.54,y});
    }
    end=plats.at(-1).x+288;
    spawn();update();
  }
  function spawn(){
    p={x:76,y:377,vx:0,vy:0,ground:true};cam=0;coyote=.1;queued=0;
    for(const fruit of lemons)fruit.taken=false;
    score=baseScore;
  }
  function update(){
    play.replaceChildren(state==="playing"?L("Duraklat","Pause"):state==="paused"?L("Devam","Resume"):
      state==="cleared"?L("Sonraki bölüm","Next level"):L("Oyna","Play"));
    status.textContent=t("Bölüm ","Level ")+(stage+1)+"/3 · "+score+t(" limon"," lemons")+" · "+"♥".repeat(lives);
  }
  function down(key){
    if(state!=="playing")play.click();
    if(key==="Space"&&!keys.has(key))queued=.13;
    keys.add(key);
  }
  for(const [i,caption] of ["◀","▶",L("Zıpla","Jump")].entries()){
    const b=button(caption,()=>{});
    b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);down(all[i]);};
    b.onlostpointercapture=()=>keys.delete(all[i]);
    control.append(b);
  }
  const keyOf=e=>({KeyA:"ArrowLeft",KeyD:"ArrowRight",KeyW:"Space",ArrowUp:"Space"})[e.code]||e.code;
  window.addEventListener("keydown",e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||!all.includes(keyOf(e)))return;
    if(e.code==="Space"&&e.target.tagName==="BUTTON"&&state!=="playing")return;
    e.preventDefault();if(!e.repeat)down(keyOf(e));
  });
  window.addEventListener("keyup",e=>keys.delete(keyOf(e)));
  function pause(){keys.clear();if(state==="playing"){state="paused";update();}}
  window.addEventListener("blur",pause);
  document.addEventListener("visibilitychange",()=>{if(document.hidden)pause();});
  function step(dt){
    const dx=Number(keys.has("ArrowRight"))-Number(keys.has("ArrowLeft"));
    p.vx+=(dx*315-p.vx)*Math.min(1,dt*(p.ground?17:8));
    if(p.ground)coyote=.1;else coyote-=dt;
    if(queued>0&&coyote>0){p.vy=-648;coyote=0;p.ground=false;queued=0;}
    queued-=dt;
    p.x=Math.max(22,p.x+p.vx*dt);
    const previous=p.y;
    p.vy+=1530*dt;
    p.y+=p.vy*dt;
    p.ground=false;
    for(const b of plats){
      if(p.x>b.x-12&&p.x<b.x+b.w+12&&previous<=b.y&&p.y>=b.y&&p.vy>=0){p.ground=true;p.y=b.y;p.vy=0;}
    }
    for(const f of lemons){
      if(!f.taken&&Math.hypot(p.x-f.x,p.y-22-f.y)<40){f.taken=true;score++;update();}
    }
    if(p.y>548||hazards.some(h=>Math.abs(p.x-h.x)<27&&p.y>h.y-25&&p.y<h.y+25)){
      lives--;if(!lives)state="lost";else spawn();update();return;
    }
    cam=Math.min(end-645,Math.max(0,p.x-300));
    if(p.x>=end){state=stage===2?"win":"cleared";keys.clear();update();}
  }
  function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h);}
  function dot(x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,2*pi);c.fill();}
  function draw(){
    const sky=c.createLinearGradient(0,0,0,410);
    sky.addColorStop(0,["#88d8ff","#fc9892","#464790"][stage]);sky.addColorStop(1,"#fff3be");
    rect(0,0,960,480,sky);
    dot(763,109,66,"#fff6b8");
    for(let j=0;j<6;j++){
      const x=j*250-120-(cam*.16)%250,y=75+(j%3)*39;
      for(let i=0;i<4;i++)dot(x+i*21,y,17+12*Math.sin(i),"#fff8e6");
      dot(x-60,370,108+(j%2)*30,"#71bdac");
    }
    rect(0,366,960,115,"#3eacc0");
    for(let i=0;i<22;i++)rect((i*157+clock*35)%980,378+i%4*29,43,4,"#bfedf3");
    c.save();c.translate(-cam,0);
    const last=plats.at(-1).y;
    rect(end-28,last-177,56,177,"#fff3d4");rect(end-28,last-100,56,44,"#e85f56");
    rect(end-39,last-180,78,12,"#223a50");rect(end-21,last-222,42,42,"#ffe474");
    rect(end-30,last-232,60,12,"#cd5350");
    for(const b of plats){
      rect(b.x,b.y+12,b.w,180,"#9f5943");rect(b.x,b.y+11,b.w,35,"#d88150");
      rect(b.x,b.y,b.w,18,"#3f885e");rect(b.x,b.y,b.w,7,"#ade46a");
      for(let i=0;i<b.w-40;i+=54)rect(b.x+12+i,b.y+66,19,12,"#854d43");
    }
    for(const h of hazards){
      for(let n=-2;n<=2;n++)dot(h.x+n*9,h.y-8-(2-Math.abs(n))*6,7,"#512d59");
      dot(h.x-5,h.y-14,3,"white");dot(h.x+5,h.y-14,3,"white");
    }
    for(const f of lemons)if(!f.taken){
      const y=f.y+Math.sin(clock*4+f.x)*4;
      dot(f.x,y-3,13,"#b67618");dot(f.x,y-5,11,"#ffdf40");dot(f.x+7,y-17,5,"#32845e");dot(f.x-4,y-8,3,"#ffffbc");
    }
    c.translate(p.x,p.y-24);
    if(p.vx<0)c.scale(-1,1);
    for(let i=0;i<10;i++){
      const a=i*pi/5+clock;
      dot(22*Math.cos(a),22*Math.sin(a),6,"#d7672b");
    }
    dot(0,0,23,"#6b392a");dot(0,0,20,"#ffda54");
    dot(-5,-4,3,"#26243c");dot(10,-4,3,"#26243c");
    c.lineWidth=3;c.strokeStyle="#26243c";c.beginPath();c.arc(3,3,7,.1*pi,.9*pi);c.stroke();c.restore();
    if(state!=="playing"){
      rect(0,0,960,480,"#1513315e");
      c.fillStyle="white";c.textAlign="center";c.font="700 51px Playpen, sans-serif";
      c.fillText(({ready:t("Güneş Koşusu","Sun Run"),win:t("Sahil şampiyonu!","Coast champion!"),lost:t("Tekrar dene","Try again"),paused:t("Mola","Paused"),cleared:t("Bölüm tamam!","Level clear!")})[state],480,207);
      c.font="700 25px Manrope, sans-serif";c.fillText(play.textContent+"  ▶",480,265);
    }
  }
  let prev=0;
  function loop(ms){
    let delta=Math.min((ms-prev)/1000,.065);prev=ms;
    if(state==="playing"){
      clock+=delta;
      while(delta>0&&state==="playing"){const dt=Math.min(delta,1/120);step(dt);delta-=dt;}
      draw();
    }
    requestAnimationFrame(loop);
  }
  view.onclick=()=>{view.focus();play.click();};
  ui.fields.append(row(play,reset,status),view,control,
    hint("Ok tuşlarıyla ilerle, boşlukla zıpla. Dikenlerden kaç ve deniz fenerine ulaş.",
      "Move with the arrows and jump with Space. Dodge spikes and reach the lighthouse."));
  start(0);
  play.addEventListener("click",draw);reset.addEventListener("click",draw);
  I18n.onChange(()=>{update();draw();});
  document.fonts.ready.then(draw);
  window.addEventListener("blur",draw);
  requestAnimationFrame(loop);
}
