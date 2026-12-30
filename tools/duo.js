import {el,L,t,row,button,hint} from "./ui.js?v=2";
import {expand} from "./stage.js";

const colors=["#54ddff","#ff9296"];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const sides=[["KeyA","KeyD","KeyW"],["ArrowLeft","ArrowRight","ArrowUp"]];
const paddles=[["KeyW","KeyS"],["ArrowUp","ArrowDown"]];

export function mount({fields},id){
  const clouds=id==="clouds", bindings=clouds?sides:paddles;
  const canvas=el("canvas",{width:960,height:480,className:"duo-board"});
  const c=canvas.getContext("2d");
  const status=el("strong",{role:"status"}),keys=new Set(),pointers=new Map();
  const panel=el("div",{className:"play-stage"});
  const start=button("",toggle,true),restart=button(L("Yeniden","Restart"),reset);
  let running=false,finished=false,begun=false,last=0,frame=0,elapsed=0;
  const game=clouds?platform(c):rally(c);
  function text(){
    status.textContent=game.status();
    start.textContent=finished?t("Tekrar oyna","Play again"):running?t("Duraklat","Pause"):begun?t("Devam","Resume"):t("Başlat","Start");
    canvas.ariaLabel=status.textContent;
  }
  function tick(ms){
    if(!running)return;
    let dt=Math.min(.055,(ms-last)/1000);
    last=ms;
    const down=code=>keys.has(code)||[...pointers.values()].includes(code);
    const held=bindings.map(group=>group.map(down));
    while(dt>0){
      const step=Math.min(dt,1/120);elapsed+=step;dt-=step;
      if(game.update(step,held)){finished=true;pause();break;}
    }
    game.draw(elapsed);
    if(status.textContent!==game.status())text();
    if(running)frame=requestAnimationFrame(tick);
  }
  function pause(){
    running=false;keys.clear();pointers.clear();cancelAnimationFrame(frame);
    panel.querySelectorAll(".held").forEach(b=>b.classList.remove("held"));
    text();
  }
  function reset(){finished=begun=false;elapsed=0;game.reset();pause();game.draw(0);}
  function toggle(){
    if(running){pause();return;}
    if(finished)reset();
    running=begun=true;last=performance.now();text();frame=requestAnimationFrame(tick);
  }
  const controller=el("div",{className:"duo-controls"});
  for(const [i,group] of bindings.entries()){
    const half=el("div",{},el("span",{},String(i+1)));
    group.forEach((code,k)=>{
      const pad=el("button",{type:"button"},(clouds?["←","→","↑"]:["↑","↓"])[k]);
      pad.ariaLabel=(i+1)+" · "+pad.textContent;
      pad.onpointerdown=e=>{
        e.preventDefault();if(!running)return;
        pad.setPointerCapture(e.pointerId);
        pad.classList.add("held");pointers.set(e.pointerId,code);
      };
      pad.onlostpointercapture=pad.onpointercancel=pad.onpointerup=e=>{
        pointers.delete(e.pointerId);pad.classList.remove("held");
      };
      pad.oncontextmenu=e=>e.preventDefault();
      half.append(pad);
    });
    controller.append(half);
  }
  const codes=bindings.flat();
  addEventListener("keydown",e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||e.target.matches("input,textarea,select"))return;
    if(e.code==="KeyP"&&!e.repeat){toggle();return;}
    if(running && codes.includes(e.code)){e.preventDefault();keys.add(e.code);}
  });
  addEventListener("keyup",e=>keys.delete(e.code));
  addEventListener("blur",pause);
  document.addEventListener("visibilitychange",()=>{if(document.hidden)pause();});
  I18n.onChange(text);
  const bar=row(start,restart,expand(panel));
  panel.append(status,canvas,controller,bar);
  fields.append(panel,clouds?
    hint("Mavi A/D ve W, mercan ←/→ ve ↑. Kendi rengindeki yıldızları topla. İkiniz de sağdaki kapıya ulaşın. Zıplamak için basılı tutabilirsin.",
      "Blue uses A/D and W, coral uses ←/→ and ↑. Collect your own stars, then reach the gate together. Hold jump to keep hopping."):
    hint("Mavi W/S, mercan ↑/↓. Topu raketin ucuyla karşılayarak yönünü değiştir. Beş puan maçı kazandırır.",
      "Blue uses W/S, coral uses ↑/↓. Hit with the paddle tip to change direction. First to five wins."),
    hint("Telefonda yatay ekranı ve iki taraftaki dokunmatik tuşları kullan. P ile duraklat.","On mobile, turn sideways and use both sets of touch buttons. Press P to pause."));
  reset();
}

function rect(c,x,y,w,h,r,color){
  c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
}
function dot(c,x,y,r,color){
  c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
}
function star(c,x,y,color){
  c.save();c.translate(x,y);c.beginPath();
  for(let i=0;i<10;i++){
    const r=i%2?9:18,angle=i*Math.PI/5-Math.PI/2;
    c.lineTo(Math.cos(angle)*r,Math.sin(angle)*r);
  }
  c.closePath();c.strokeStyle="#182644";c.lineWidth=4;c.stroke();c.fillStyle=color;c.fill();
  dot(c,-3,-4,3,"#fff");c.restore();
}
function platform(c){
  // Each ledge is a one-way landing surface. Stars alternate by player.
  const levels=[
    [[0,404,180],[241,335,175],[492,264,165],[734,196,226]],
    [[0,407,135],[210,321,126],[417,242,110],[614,334,115],[802,245,158]],
    [[0,412,121],[199,328,103],[380,236,107],[565,152,102],[729,330,81],[862,229,98]]
  ];
  const palettes=[["#56adc7","#fff3bd","#538b9b","#6decad"],["#854995","#ffb977","#8b527d","#ffce7d"],["#13285e","#8276bd","#38376f","#7fe1e3"]];
  let level,players,stars,won;
  function respawn(p,i){Object.assign(p,{x:32+i*53,y:levels[level][0][1],vx:0,vy:0,grace:.09});}
  function load(){
    won=false;
    players=[{},{}];players.forEach(respawn);
    stars=levels[level].slice(1).map(([x,y,w],i)=>({x:x+w*.46,y:y-65,id:i%2,got:false}));
    if(level===0)stars.push({x:130,y:340,id:1,got:false});
  }
  function reset(){level=0;load();}
  function update(dt,held){
    const platforms=levels[level];
    players.forEach((p,i)=>{
      const [left,right,jump]=held[i];
      const target=(Number(right)-Number(left))*285;
      p.vx+=clamp(target-p.vx,-2000*dt,2000*dt);
      p.grace-=dt;
      if(jump && p.grace>0){p.vy=-580;p.grace=0;}
      p.x=clamp(p.x+p.vx*dt,17,943);
      const prev=p.y;
      p.vy+=1260*dt;p.y+=p.vy*dt;
      for(const [x,y,w] of platforms){
        if(prev<=y && p.y>=y && p.x>x-11 && p.x<x+w+11){
          p.y=y;p.vy=0;p.grace=.09;break;
        }
      }
      if(p.y>535)respawn(p,i);
      for(const s of stars)if(!s.got && s.id===i && Math.abs(s.x-p.x)<32 && p.y>=s.y-16 && p.y<=s.y+70)s.got=true;
    });
    const [,end]=platforms.at(-1);
    if(stars.every(s=>s.got)&&players.every(p=>p.x>861&&p.y<=end+2)){
      if(level===levels.length-1){won=true;return true;}
      level++;load();
    }
  }
  function draw(tick){
    const [top,bottom,hill,grass]=palettes[level],g=c.createLinearGradient(0,0,0,440);
    g.addColorStop(0,top);g.addColorStop(1,bottom);c.fillStyle=g;c.fillRect(0,0,960,480);
    dot(c,755,90,74,"#fff8b52b");dot(c,755,90,50,"#fff3c2");
    if(level===2)for(let i=0;i<65;i++)dot(c,i*173%960,i*i*39%290,1+i%2,"#fffacd");
    for(let i=0;i<6;i++){
      const x=(i*220+tick*11)%1260-110,y=55+i%3*66;
      for(let j=-1;j<=1;j++)dot(c,x+j*28,y,30-Math.abs(j)*10,"#ffffff90");
      rect(c,x-65,y,130,20,10,"#ffffffb0");
    }
    for(let i=0;i<7;i++)dot(c,165*i,495,165+54*Math.sin(4*i),hill);
    for(let i=0;i<145;i++)dot(c,37*i%960,458+8*Math.sin(i+tick*2),24,top);
    for(const [x,y,w] of levels[level]){
      rect(c,x,y,w,44,16,"#382c51");
      rect(c,x,y+7,w,27,12,"#845366");
      rect(c,x,y,w,15,7,grass);
      for(let k=13;k<w-6;k+=23)dot(c,x+k,y+13,6,grass);
      for(let k=19;k<w-12;k+=34)rect(c,x+k,y+22,13,5,3,"#5e3d56");
    }
    const end=levels[level].at(-1)[1],open=stars.every(s=>s.got);
    rect(c,872,end-94,72,94,[36,36,0,0],"#302942");
    rect(c,880,end-86,56,86,[28,28,0,0],open?"#fff9b9":"#635078");
    if(open)star(c,908,end-53,"#ffca48");else{
      dot(c,908,end-55,8,"#31263f");rect(c,904,end-55,8,21,3,"#31263f");
    }
    stars.forEach(s=>{if(!s.got)star(c,s.x,s.y+3*Math.sin(tick*3+s.x),colors[s.id]);});
    players.forEach((p,i)=>{
      const x=p.x+(players[0].x===players[1].x?(i?9:-9):0),y=p.y;
      const color=colors[i],ink="#1c2541";
      for(const d of [-1,1]){
        const h=i?13:24;
        rect(c,x+d*10-6,y-35-h,12,h+9,6,ink);
        rect(c,x+d*10-4,y-33-h,8,h+7,5,color);
        rect(c,x+d*9-6,y-8+(p.vx?d*Math.sin(tick*20)*3:0),13,9,4,ink);
      }
      rect(c,x-21,y-42,42,39,14,ink);rect(c,x-18,y-39,36,33,12,color);
      rect(c,x-14,y-31,28,15,7,ink);
      for(const d of [-1,1])dot(c,x+d*6+(p.vx?Math.sign(p.vx)*2:0),y-24,2.5,"#fff");
    });
    if(won){
      rect(c,280,197,400,86,27,"#1c2541");
      c.fillStyle="#fff";c.textAlign="center";c.font="bold 40px sans-serif";c.fillText("★  ★  ★",480,251);
    }
  }
  const status=()=>won?t("Birlikte başardınız!","You did it together!"):t("Bölüm ","Level ")+(level+1)+"/3  ·  ★ "+stars.filter(s=>s.got).length+"/"+stars.length;
  return {reset,update,draw,status};
}

function rally(c){
  let scores,y,ball,trail,wait;
  function serve(direction){
    wait=.85;trail=[];
    ball={x:480,y:240,vx:direction*345,vy:Math.random()*330-165};
    y=[240,240];
  }
  function reset(){scores=[0,0];serve(Math.random()<.5?1:-1);}
  function update(dt,held){
    for(let i=0;i<2;i++)y[i]=clamp(y[i]+(Number(held[i][1])-Number(held[i][0]))*463*dt,60,420);
    if(wait>0){wait-=dt;return;}
    const b=ball;
    trail.push([b.x,b.y]);if(trail.length>21)trail.shift();
    b.x+=b.vx*dt;b.y+=b.vy*dt;
    if(b.y<15||b.y>465){b.vy*=-1;b.y=clamp(b.y,15,465);}
    const i=b.vx<0?0:1,dist=i?960-b.x:b.x;
    if(dist<=59&&dist>=49&&Math.abs(b.y-y[i])<=68){
      b.x=i?900:60;
      const angle=(b.y-y[i])/68*.98;
      const speed=Math.min(960,Math.hypot(b.vx,b.vy)*1.085);
      b.vx=Math.cos(angle)*speed*(i?-1:1);b.vy=Math.sin(angle)*speed;
    }
    if(b.x<0||b.x>960){
      scores[1-i]++;serve(i?1:-1);return scores[1-i]===5;
    }
  }
  function draw(){
    const g=c.createLinearGradient(0,0,960,480);
    g.addColorStop(0,"#0e4057");g.addColorStop(.52,"#171532");g.addColorStop(1,"#542642");
    c.fillStyle=g;c.fillRect(0,0,960,480);
    for(let x=0;x<960;x+=40)rect(c,x,0,1,480,0,"#ffffff0d");
    for(let k=0;k<480;k+=40)rect(c,0,k,960,1,0,"#ffffff0d");
    for(let k=6;k<480;k+=24)rect(c,478,k,4,12,2,"#ffffff50");
    c.beginPath();c.arc(480,240,92,0,Math.PI*2);c.lineWidth=3;c.strokeStyle="#ffffff24";c.stroke();
    c.textAlign="center";c.font="bold 106px sans-serif";
    colors.forEach((color,i)=>{
      c.fillStyle=color+"70";c.fillText(scores[i],i?610:350,140);
      c.shadowColor=color;c.shadowBlur=19;rect(c,i?911:31,y[i]-56,18,112,9,color);c.shadowBlur=0;
    });
    trail.forEach(([x,y],j)=>dot(c,x,y,j*.56,"#fffcb52b"));
    dot(c,ball.x,ball.y,12,"#fff9cc");
  }
  const status=()=>scores.includes(5)?(scores[0]===5?t("Mavi kazandı!","Blue wins!"):t("Mercan kazandı!","Coral wins!")):
    t("Mavi ","Blue ")+scores[0]+" – "+scores[1]+t(" Mercan"," Coral");
  return {reset,update,draw,status};
}
