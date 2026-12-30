// Original landscape illustrations. One canvas, one frame loop and no remote video streams.
export function landscape(canvas){
  const c=canvas.getContext("2d",{alpha:false});
  const sin=Math.sin,cos=Math.cos,pi=Math.PI;
  const noise=n=>Math.abs(sin(n*164.187)*519.629)%1;
  let mode="cafe",running=false,frame=0,last=0,clock=0,visible=true;
  function box(x,y,w,h,fill,r=0){
    c.fillStyle=fill;
    if(!r){c.fillRect(x,y,w,h);return;}
    c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
  }
  function dot(x,y,w,h,fill,rot=0){
    c.beginPath();c.ellipse(x,y,w,h,rot,0,2*pi);c.fillStyle=fill;c.fill();
  }
  function path(fill,...p){
    c.beginPath();c.moveTo(p[0],p[1]);
    for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
    c.closePath();c.fillStyle=fill;c.fill();
  }
  function line(x,y,a,b,color,width=2){
    c.strokeStyle=color;c.lineWidth=width;c.lineCap="round";
    c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke();
  }
  function fade(y,end,...colors){
    const g=c.createLinearGradient(0,y,0,end);
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));
    return g;
  }
  function glow(x,y,r,color) {
    const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,"transparent");
    box(x-r,y-r,2*r,2*r,g);
  }
  function rain(t){
    for(let i=1;i<=360;i++){
      const depth=noise(i),y=(noise(i*8)*850+t*(220+depth*460))%850;
      const x=noise(i*4.4)*1390-y*.14;
      line(x,y,x-2,y+7+depth*17,"#bee3fa46",.6+depth);
    }
    for(let i=1;i<=68;i++){
      const y=(noise(i+55)*800+t*(6+noise(i)*16))%800;
      const x=noise(i*20)*1280;
      line(x,y-22,x,y,"#bed5f51a",2);dot(x,y,2,4,"#d1ebfd66");
    }
  }
  function windowView(t){
    box(0,0,1280,720,fade(0,600,"#122645","#465988","#c8849a"));
    glow(990,162,100,"#fffdd850");
    dot(990,162,36,36,"#f7e6bd");
    for(let k=0;k<3;k++){
      for(let j=0;j<20;j++){
        const w=70+k*25,x=j*w-50,y=196+90*k+noise(17*j+3*k+6)*178;
        box(x,y,w-1,720-y,["#3e5278","#293b61","#172843"][k]);
        for(let i=0;i<5;i++) for(let l=0;l<10;l++){
          if(noise(j*88+i*9+l+k*5)>.54)box(x+9+i*(w-12)/5,y+18+l*27,8+k*2,11,noise(l+j+23)>.45?"#ffc976a8":"#93cfda66");
        }
      }
    }
    box(0,513,1280,210,fade(513,720,"#172642","#40466b","#172338"));
    for(let i=0;i<140;i++){
      const y=noise(12+i*8)*200;
      const x=noise(i*.325)*1300+sin(t+i)*4;
      box(x,519+y,10+noise(i)*45,2,noise(i*4)>.6?"#f7b57669":"#7591d36b");
    }
    rain(t);
    for(const x of [0,388,882,1250]) {box(x,0,30,720,"#10192c");box(x,0,3,720,"#687698");}
    box(0,0,1280,30,"#10192c");box(0,645,1280,80,fade(645,720,"#51373d","#211925"));
    box(0,0,1280,720,fade(0,720,"#00122f28","#422f7311","#20152c33"));
  }
  function cup(t,x,y){
    dot(x+10,y+65,95,13,"#160d2080");
    dot(x+49,y+23,26,26,"#ffc5a0");dot(x+49,y+23,14,14,"#7d4343");
    box(x-46,y,92,68,"#efab80",18);
    dot(x,y,46,12,"#fce5b3");dot(x,y,39,9,"#653223");
    for(let j=0;j<3;j++){
      c.beginPath();c.moveTo(x-16+j*18,y-12);
      for(let i=0;i<65;i++)c.lineTo(x-16+j*18+sin(t*2+i*.08+j)*i*.18,y-12-i*1.35);
      c.strokeStyle=fade(y-13,y-104,"#fff7d878","#fffeee00");c.lineWidth=4;c.stroke();
    }
  }
  function cafe(t){
    windowView(t);
    box(0,0,135,720,"#281f36");
    for(let j=0;j<3;j++){
      const x=180+j*445,y=[136,81,148][j];
      line(x,0,x,y,"#161a27",5);
      glow(x,y+47,198,"#ffa94795");dot(x,y+38,23,26,"#fff0ad");
      path("#382438",x-67,y+41,x-19,y-22,x+19,y-22,x+67,y+41);
      box(x-65,y+36,130,7,"#ffcc7c",3);
    }
    box(0,514,1280,95,fade(514,609,"#af5c41","#733839"));
    for(let i=0;i<34;i++) box(noise(i)*1130,520+noise(i*4)*80,150,1,"#eaa25c6b");
    box(0,608,1280,112,fade(609,720,"#462439","#25192d"));
    for(let j=0;j<7;j++){
      const a=j*.48-1.42;
      const x=1055+sin(a)*120, y=349+Math.abs(a)*61+sin(t+j)*3;
      line(1055,536,x,y,"#283638",5);
      dot(x,y,23,69,j%2?"#377463":"#24514b",a);
    }
    path("#a85142",990,465,1120,465,1102,566,1006,566);box(979,462,151,23,"#d78659",4);
    cup(t,840,495);
    // Warm laptop glow, reflected light and the moving silhouette of a typist.
    glow(532,390,220,"#94d4fe4d");
    box(473,540,243,14,"#af9ead",4);
    path("#756e8b",660,544,731,374,748,378,684,544);
    path("#322f4b",675,544,740,376,773,384,701,544);
    line(660,533,727,382,"#a4e8fb",5);
    for(let i=0;i<3;i++){
      const h=12+9*i;box(202,513-h,155,h,["#82444e","#d19265","#713452"][i],6);
    }
    const bob=sin(t*1.2)*3;
    c.save();c.translate(0,bob);
    box(392,319,69,101,"#ad5d4c",24);
    dot(429,280,86,103,"#e7a075");path("#f8ae82",501,270,526,305,498,311);
    dot(409,254,104,101,"#241c34");
    dot(327,175,60,55,"#312038");
    path("#251b32",417,273,476,223,488,274,531,238,505,191,404,167);
    dot(456,304,16,20,"#bd705e");
    line(491,295,505,296,"#563141",4);line(502,333,510,330,"#683644",3);
    line(456,287,493,297,"#342639",4);
    c.strokeStyle="#342639";c.lineWidth=4;c.beginPath();c.arc(502,298,18,0,pi*2);c.stroke();
    line(390,217,422,301,"#62425b",22);dot(422,301,37,48,"#13192a");dot(429,303,25,37,"#554264");
    c.restore();
    path("#e69355",265,701,295,462,332,390,404,358,463,387,488,565,479,720);
    line(393,433,467,544,"#bf684b",86);
    line(468,544,560,524,"#bc6746",64);
    line(562,524,624,520+sin(t*6)*4,"#efac7b",26);
    for(let i=0;i<4;i++)line(614,517,628+i*7,529+sin(t*9+i)*5,"#f1ae7e",6);
    box(192,487,212,260,fade(490,717,"#49334d","#1d192b"),54);
    box(213,508,167,10,"#735167",5);
    glow(698,417,218,"#d5a4fc2c");
  }
  function fire(t){
    box(0,0,1280,720,"#140e14");
    for(let y=0;y<10;y++)for(let j=0;j<10;j++){
      const a=noise(j+29*y);
      box(j*160-(y%2?80:0),y*78,155,73,"rgb("+Math.round(40+28*a)+",28,30)",7);
    }
    box(120,54,1040,596,"#100c12",50);
    box(145,76,990,550,fade(80,620,"#0e0a12","#281016","#53201a"),41);
    glow(645,410,594,"#fc6b13bb");
    for(let i=0;i<54;i++){
      const p=i/54,x=327+p*621,a=noise(i),phase=i*17+t*(3+a*2);
      const h=(148+193*a+56*sin(phase)+44*cos(phase*1.43))*Math.pow(sin(p*pi),.5);
      const drift=sin(phase*.72)*47;
      const width=20+38*noise(i*12);
      c.beginPath();c.moveTo(x-width,551);
      c.bezierCurveTo(x-width*1.9,512-h*.5,x+drift+60,513-h*.49,x+drift,533-h);
      c.bezierCurveTo(x+drift+15,529-h*.55,x+width*2,532-h*.38,x+width,552);
      c.fillStyle=fade(549,526-h,"#fff7b5","#ffb229d0","#ff471bb0","#ff301300");c.fill();
    }
    for(let j=0;j<3;j++){
      c.save();c.translate(648,562+j*8);c.rotate([-.15,.17,-.03][j]);
      box(-391,-41,782,80,fade(-40,38,"#ff9b32","#773021","#24171e","#100c10"),35);
      for(let i=1;i<=55;i++)line(-373+i*13,noise(i*2)*52-32,-354+i*13,noise(i+8)*51-30,noise(i)>.85?"#ff8b38a8":"#130d13a8",3);
      c.restore();
    }
    for(let i=0;i<100;i++){
      const p=(noise(i*32)+t*(.09+.19*noise(i)))%1;
      const x=315+noise(i*7)*610+sin(7*p+i)*33;
      dot(x,551-p*470,2.1*(1-p),4*(1-p),"#ffce5f");
    }
    box(0,633,1280,87,fade(633,720,"#7e3828","#20151b"));
    glow(650,548,283,"#ffc84e55");
  }
  function road(t){
    const bend=Math.sin(t*.38)*80;
    box(0,0,1280,720,fade(0,375,"#254776","#aa88ad","#ffc889"));
    glow(840,242,242,"#ffc45caa");dot(840,242,77,77,"#fff1c8");
    box(0,310,1280,410,fade(310,600,"#da9693","#466d89","#204451"));
    for(let i=0;i<130;i++)box(886+noise(i+3)*500,314+noise(i*3)*153,12+sin(i+t)*10,2,"#f5c2a596");
    for(let j=0;j<3;j++){
      c.beginPath();c.moveTo(0,430);
      for(let x=0;x<=900-j*93;x+=8)c.lineTo(x,351+(1-x/900)*(-153+j*56+32*sin(x*.02-j+t*.1)+9*sin(x*.078+t*.11)));
      c.lineTo(890-j*93,430);c.fillStyle=["#76507a","#463b65","#283548"][j];c.fill();
    }
    path("#34484b",0,354,645,347,1280,516,1280,720,0,720);
    function at(z) {return [648+bend*(1-z)+Math.sin(z*3.1)*bend,347+z*373];}
    for(let i=0;i<150;i++){
      const p=i/150,[x,y]=at(p),[x2,y2]=at((i+1)/150),w=17+538*p;
      path("#393446",x-w,y,x+w,y,x2+w+4,y2+1,x2-w-4,y2+1);
      for(let j of [-1,1])line(x+j*w*.94,y,x2+j*(w+4)*.94,y2,"#dbb390",1+5*p);
    }
    for(let i=0;i<13;i++){
      const z=((i/13+t*.23)%1)**3,[x,y]=at(z);
      line(x,y,x,y+1+z*53,"#ffdc92",1+z*12);
      const px=x-30-z*786;
      line(px,y,px,y-12-440*z,"#211e36",1+18*z);
      for(let j=0;j<3;j++)path("#162f39",px,y-(17+540*z)*(1-j*.2),px-4-z*108,y-(9+242*z)*(1-j*.35),px+4+z*108,y-(9+242*z)*(1-j*.35));
      const rx=x+30+600*z;box(rx,y-4-60*z,2+14*z,4+62*z,"#ffcf95");box(rx,y-2-45*z,2+14*z,2+14*z,"#9e444d");
    }
    dot(640,797,928,151,"#1b1b2b");dot(640,802,920,146,"#101220");
    dot(640,714,173,23,"#28263b");box(596,697,88,4,"#eeae72",2);
  }
  function draw(){
    c.save();
    ({cafe,fire,road,rain:windowView})[mode](clock);
    if(mode==="rain")cup(clock,952,619);
    const v=c.createRadialGradient(640,350,240,640,350,770);v.addColorStop(0,"#00000000");v.addColorStop(1,"#09051b73");box(0,0,1280,720,v);
    c.restore();
  }
  function loop(ms){
    if(ms-last>=40){clock+=Math.min(.08,(ms-last)/1000);last=ms;draw();}
    frame=requestAnimationFrame(loop);
  }
  function update(){
    cancelAnimationFrame(frame);draw();
    if(running&&visible&&!document.hidden)frame=requestAnimationFrame(loop);
  }
  if("IntersectionObserver" in window)new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;update();}).observe(canvas);
  document.addEventListener("visibilitychange",update);
  return {set(value,move){mode=value;running=move;update();}};
}
