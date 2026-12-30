// Original landscape illustrations. One canvas, one frame loop and no remote video streams.
export function landscape(canvas){
  const c=canvas.getContext("2d",{alpha:false});
  const sin=Math.sin,cos=Math.cos,pi=Math.PI;
  const noise=n=>Math.abs(sin(n*164.187)*519.629)%1;
  let weather="rain",mode="cafe",running=false,frame=0,last=0,clock=0,visible=true;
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
    if(mode==="storm"){
      // Look out over the bay from the bridge rather than through a window.
      for(let j=0;j<3;j++){
        const x=270+j*415;
        const height=j===1?86:201;
        for(const d of [-1,1]){
          for(let i=1;i<13;i++){
            const f=i/13;
            line(x,height+25+i*7,x+d*f*210,548,"#26314f",2);
          }
        }
        box(x-9,height,18,553-height,"#16223e");
        dot(x,height,4,4,"#ffb68a");glow(x,height,36,"#f581687d");
      }
      box(0,548,1280,16,"#0a1932");
      for(let i=0;i<32;i++){
        const x=(noise(i+9)*1280+t*(55+noise(i)*41))%1280;
        box(x,541,9,4,"#ffdf9b");box(1280-x,546,7,3,"#ff715d");
      }
      weatherLayer(t);
      return;
    }
    weatherLayer(t);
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
  function weatherLayer(t){
    if(weather==="rain"||weather==="storm"){
      if(weather==="storm"){
        box(0,0,1280,720,"#1220405a");
        // A single slow bank of light, no flashing lightning.
        const pulse=Math.max(0,cos((t-2)*.52))**12;
        glow(882,85,670,"rgba(189,204,255,"+(.08+pulse*.36)+")");
        rain(t*1.6+8);
      }
      rain(t);
    }else if(weather==="snow"){
      for(let i=1;i<240;i++){
        const d=noise(i),y=(773*noise(i*7)+t*(25+56*d))%770;
        dot((noise(i*9)*1350+45*sin(i+t*.6)+t*12+1350)%1350-35,y-20,1+2.5*d,1+2*d,"#f5fcffbd");
      }
    }else if(weather==="fog"){
      box(0,0,1280,720,"#c7dcea28");
      for(let i=0;i<12;i++)dot((190*i+t*(12+i)+2100)%2100-410,300+180*noise(i)+sin(t*.4+i)*22,405,62,"#d3e6f520");
    }else if(weather==="leaves"){
      for(let i=1;i<54;i++){
        const a=i+t*(.5+noise(i)),y=(noise(i*9)*820+t*(24+40*noise(i)))%820;
        dot((noise(i)*1400+t*62+72*sin(a)+1400)%1400-60,y-40,7,2+2*cos(a),i%2?"#ffc459be":"#d16c36cb",a);
      }
    }
  }
  function stars(t){
    for(let i=1;i<=190;i++){
      const r=.85+.53*sin(t*1.4+i);
      dot(noise(i)*1280,noise(i*3)*350,r,r,"#ffeedecc");
    }
    const s=t%14;
    if(s<1.4)line(825-s*195,47+s*86,913-s*195,8+s*86,"rgba(255,246,209,"+sin(s*pi/1.4)*.7+")",2);
  }
  function pine(x,y,h,color){
    box(x-h*.022,y-h*.36,h*.044,h*.36,color);
    for(let k=0;k<4;k++){
      const w=h*(.10+k*.045),a=y-h+k*h*.17;
      path(color,x,a,x-w,a+h*.36,x+w,a+h*.36);
    }
  }
  function valley(t){
    const winter=mode==="snow",forest=mode==="forest",train=mode==="train",night=mode==="aurora";
    const sky=forest?["#4c8e9a","#ffcb81"]:winter?["#344878","#f8b8b0"]:train?["#865e91","#ffb37c"]:["#091338","#196274"];
    box(0,0,1280,720,fade(0,440,...sky));
    if(night){
      stars(t);
      for(let j=0;j<2;j++){
        const ribbon=fade(-240,6,"#7394ff00",j?"#58fbd832":"#b993fa34",j?"#71ffd993":"#ab96ff80","#70ffcd00");
        c.save();
        for(let x=0;x<1280;x+=4){
          const y=178+65*sin(.005*x+t*.36+j)+34*cos(x*.011-t*.53+2*j)+50*j+noise(x)*6;
          c.setTransform(1,0,0,1,x,y);
          c.globalAlpha=.75+noise(x)*.25;
          box(0,-240,4,246,ribbon);
        }
        c.restore();
      }
    }else{
      dot(890,224,62,62,"#fff7dc");glow(890,224,243,"#ffe5a2aa");
      for(let i=0;i<10;i++)dot((i*240+t*8)%1720-220,100+noise(i)*150,156,7+noise(i)*13,"#fffbe62b");
    }
    const colors=forest?["#81998a","#476c63","#224645","#0d2d32"]:winter?["#958ab0","#67668a","#394866","#192d48"]:train?["#b3737b","#734360","#413454","#211f37"]:["#244360","#17304a","#0b2037","#071626"];
    for(let k=0;k<3;k++){
      const offset=train?t*23*(k+1):0;
      const ridge=x=>322+64*k+sin((x+offset)*.008+k*2)*57+23*cos((x+offset)*.021-k)+16*sin((x+offset)*.04);
      c.beginPath();c.moveTo(0,720);
      for(let x=0;x<=1280;x+=8)c.lineTo(x,ridge(x));
      c.lineTo(1280,720);c.fillStyle=colors[k];c.fill();
      if(k)for(let i=0;i<70;i++){
        const x=(i*22+1530-offset%1540)%1540-65;
        pine(x,ridge(x)+16,24+noise(i)*68,colors[k]);
      }
    }
    if(night||forest){
      box(0,480,1280,240,fade(480,720,forest?"#edb87c":"#4a92a1",colors[3]));
      for(let i=1;i<184;i++)box(noise(i)*1290+18*sin(t+i),483+noise(i*7)*210,36+26*sin(i+t),2,"#f0ffeb42");
      for(let i=0;i<26;i++){
        const x=(i%2?1280:0)+(i%2?-1:1)*noise(i)*268;
        pine(x,696-noise(i*4)*142,99+noise(i*8)*357,colors[3]);
      }
      if(forest)for(let i=0;i<26;i++)glow(1280*noise(i)+17*sin(t+i),359+344*noise(i*5)+23*cos(t*.7+i),6+4*sin(t+i),"#ffef80");
    }else if(winter){
      dot(652,810,1250,308,fade(510,720,"#dfdcf1","#879dc3"));
      for(let i=1;i<18;i++)pine((i*86)%1330,544+noise(i)*97,88+noise(i*5)*180,colors[3]);
      box(486,427,308,156,"#5a3947");box(714,348,29,80,"#58384c");
      for(let i=1;i<18;i++){
        const p=(t*.14+i/18)%1;
        dot(730+p*75+sin(p*9)*17,349-168*p,8+29*p,12+14*p,"rgba(251,233,228,"+.11*(1-p)+")");
      }
      path("#392944",438,443,639,302,839,443);path("#ede1ee",428,434,639,290,850,434,814,434,639,319,464,434);
      box(609,482,62,101,"#2a253b");
      for(let x of [523,704]){
        box(x,480,52,58,"#ffcd78");box(x+23,480,5,58,"#7b4943");box(x,508,52,5,"#7b4943");
        glow(x+26,512,114+6*sin(t*2),"#ffb35378");
      }
      dot(400,754,1020,174,"#c7cfe8");pine(126,710,505,"#192637");pine(1082,695,414,"#192637");
    }else{
      for(let i=0;i<12;i++)pine(((i*133-t*245)%1596+1596)%1596-120,610,160+noise(i)*153,colors[3]);
      box(0,575,1280,145,"#241c35");box(0,575,1280,12,"#c69572");
      for(const x of [0,304,976,1240])box(x,0,40,577,"#211b30");
      box(0,0,1280,41,"#211b30");cup(t,905,582);
    }
  }
  function coast(t){
    box(0,0,1280,720,fade(0,360,"#474c92","#f08288","#ffce83"));
    dot(640,280,77,77,"#fff0c2");glow(640,284,241,"#ffba63b8");
    box(0,345,1280,375,fade(345,720,"#cc7790","#354a80","#13284a"));
    for(let i=0;i<330;i++){
      const d=noise(i),y=349+340*d;
      box(640+(noise(i*7)-.5)*(163+460*d)+sin(t+i)*22,y,25+22*sin(i+2*t),2+2*d,"#ffd29578");
    }
    for(let i=0;i<6;i++){
      const y=455+i*52;
      c.beginPath();c.moveTo(0,720);
      for(let x=0;x<=1280;x+=8)c.lineTo(x,y+sin(t+i+x*.009)*14+cos(t*1.35+x*.024+i)*6);
      c.lineTo(1280,720);c.fillStyle="#142a5266";c.fill();c.strokeStyle="#ffd5b448";c.stroke();
    }
    path("#1b2642",0,285,109,313,229,419,0,492);
    box(85,191,27,150,"#34273e");box(80,174,37,24,"#ffd88a");
    path("#34273e",70,174,98,151,126,174);glow(98,186,79+sin(t)*28,"#ffdf88bd");
    for(let i=0;i<4;i++){
      const x=(t*38+70*i)%1500-80,y=120+noise(i)*110;
      for(const d of [-1,1])line(x,y,x+d*15,y+6*sin(t*3+i),"#49394d",3);
    }
  }
  function draw(){
    c.save();
    ({cafe,fire,road,rain:windowView,storm:windowView,train:valley,aurora:valley,
      snow:valley,forest:valley,coast})[mode](clock);
    if(!["rain","storm","cafe"].includes(mode))weatherLayer(clock);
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
  return {set(value,move,sky){mode=value;running=move;weather=sky;update();}};
}
