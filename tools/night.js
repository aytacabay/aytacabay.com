import {el,L,t,button,row,label,grid,select} from "./ui.js?v=2";
import {expand} from "./stage.js";
import * as decks from "./prompts.js";
import {pisti,mystery} from "./tabletop.js";
import {hockey} from "./hockey.js";

export function shuffled(values){
  const list=values.slice();
  for(let n=list.length-1;n>0;n--){
    const j=Math.floor(Math.random()*(n+1));
    [list[j],list[n]]=[list[n],list[j]];
  }
  return list;
}
function bag(values){
  let pile=[],last;
  return ()=>{
    if(!pile.length){
      pile=shuffled(values);
      if(pile.at(-1)===last && pile.length>1)pile.unshift(pile.pop());
    }
    return last=pile.pop();
  };
}
const heading=(...children)=>el("h2",{},...children);
const note=(a,b)=>el("p",{},L(a,b));
const go=(a,b,fn)=>button(L(a,b),fn,true);
const rules={
  mime:["Kartı sadece anlatan görsün. Konuşmadan, ses çıkarmadan canlandır. Her doğru tahmin anlatana bir puan.","Only the actor sees the card. Act without words or sounds. Each correct guess earns the actor a point."],
  forehead:["Telefonu yatay tutup ekranı partnerine çevir. İpuçlarını dinle. Doğru için öne, pas için arkaya eğ veya düğmeleri kullan.","Hold your phone sideways, facing your partner. Listen to clues. Tilt forward for correct, back to pass, or use buttons."],
  forbidden:["Üstteki sözcüğü alttaki beş kelimeyi söylemeden anlat. Yasaklı kelime kullanırsan pas geç.","Describe the top word without using the five below it. Pass if you say a forbidden word."],
  five:["Beş saniyede kategoriden üç örnek söyle. Süre bitince partnerin sonucu işaretlesin.","Name three examples in five seconds. Your partner judges when time runs out."],
  sketch:["Çizer gizli kartı okusun. Kelimeyi kapatıp resmi göster. Harf ve rakam yok. Her bilinen çizim bir puan.","The artist reads the secret card, hides it and shows the drawing. No letters or digits. One point per correct drawing."],
  who:["İkiniz de gizlice bir isim seçin. Kaç turda aynı kişiyi seçeceksiniz?","Both vote for one name in secret. How often do you agree?"],
  never:["Ekrandaki cümle senin için doğru mu? İkiniz de gizlice yanıtlayın. Ortak deneyimlerinizi keşfedin.","Is the statement true for you? Vote privately and discover shared experiences."],
  know:["Sırayla soruyu kendin için cevapla. Partnerinin tahmini doğruysa ona bir puan ver.","Take turns writing an answer about yourself. Award your partner a point for a correct guess."],
  dare:["Bir soru veya görev seç. İstediğin kartı pas geçebilirsin. Amaç birlikte eğlenmek.","Choose a question or challenge. Pass on any card you want. Play for fun."],
  pisti:["Yerdeki kartla aynı değeri veya vale atarak ortayı al. Tek kartı eşiyle almak 10, iki vale 20 puan. Son kalanları en son alan toplar.","Match rank or use a jack to collect the pile. Matching a lone card scores 10, two jacks score 20. Last capture takes the leftovers."],
  mystery:["Birlikte ipuçlarını inceleyin. İmkânsız seçenekleri eleyip tek bir şüpheli seçin.","Read the clues together. Rule out impossible options and agree on one suspect."],
  hockey:["Solda W/A/S/D, sağda yön tuşları. Telefonda iki kişi kendi yarısında parmağını sürüklesin. Ortadaki kale açıklığından gol at.","W/A/S/D on the left, arrow keys on the right. On a phone drag on your own half. Score through the goal openings."]
};

export function mount({fields},id){
  const stage=el("section",{className:"night "+id}), body=el("div",{className:"n-content"});
  const menu=el("div",{className:"n-menu"});
  const score=el("div",{className:"n-score",role:"status"});
  const reset=button(L("Ayarlar","Setup"),()=>{
    if(!inGame || finished || confirm(t("Oyunu bitirip ayarlara dön?","End the game and return to setup?")))setup();
  });
  const fullscreen=expand(stage),bar=row(reset),begin=row(go("Başlat","Start",consent));
  const shared=["mystery","who","dare","never"].includes(id);
  const names=[1,2].map(i=>el("input",{maxLength:18,autocomplete:"off",placeholder:t("Oyuncu ","Player ")+i}));
  const level=select([["0","Rahat","Easy"],["1","Normal","Normal"],["2","Zor","Hard"]]);
  level.value="1";
  const reward=select([["0","Ödülsüz","No reward"],["1","Kahve","Coffee"],["2","Film seçimi","Movie choice"],["3","Kahvaltı","Breakfast"],["4","Kendi ödülün","Custom reward"]]);
  const custom=el("input",{maxLength:80,hidden:true});
  reward.onchange=()=>{custom.hidden=reward.value!=="4";};
  const duration=select([["1","1","1"],["2","2","2"],["3","3","3"]]);
  const timed=["mime","forehead","forbidden","sketch"].includes(id);
  const configurable=timed||["hockey","pisti","mystery"].includes(id);
  const tilt=el("input",{type:"checkbox"}),signal=el("small",{role:"status"});
  let inGame=false,dispose=()=>{},pause=()=>{},finished=false;
  const name=i=>names[i].value.trim()||t("Oyuncu ","Player ")+(i+1);
  const show=(...nodes)=>body.replaceChildren(...nodes);
  const hide=(i,fn,extra=null)=>show(heading(name(i)),note("Ekranı yalnız sen görmelisin.","Only you should see the screen."),extra||"",go("Hazırım","Ready",fn));
  const points=[0,0];
  const paint=()=>score.replaceChildren(...points.map((v,i)=>el("span",{},name(i)+" · "+v)));
  function end(message,detail){
    finished=true;dispose();dispose=pause=()=>{};
    const winner=points[0]===points[1]?-1:Number(points[1]>points[0]);
    const result=message|| (winner===-1?L("Berabere!","Draw!"):name(winner)+t(" kazandı!"," wins!"));
    const prize=[null,L("Kahveyi kaybeden yapar.","The other player makes coffee."),L("Filmi kazanan seçer.","Winner picks the movie."),L("Kahvaltıyı kaybeden hazırlar.","The other player makes breakfast."),custom.value.trim()][+reward.value];
    show(heading(result),detail||"",!shared&&winner!==-1&&prize?el("p",{className:"prize"},"★ ",prize):"",go("Tekrar oyna","Play again",start));
  }
  // Keep the remaining prompts across rematches, without writing any answers to storage.
  const bags=new Map();
  function deck(key){
    if(!bags.has(key))bags.set(key,bag(key==="mixed"?[...decks.words,...decks.actions]:decks[key]));
    return bags.get(key);
  }
  const opts={id,name,hide,show,paint,points,end,shuffled,deck,onPause:fn=>pause=fn,cleanup:fn=>dispose=fn};
  function setup(){
    dispose();dispose=pause=()=>{};inGame=false;menu.hidden=false;body.hidden=score.hidden=bar.hidden=true;
    begin.append(fullscreen);body.replaceChildren();score.replaceChildren();signal.textContent="";
  }
  async function consent(){
    if(tilt.checked){
      try{
        if(!window.DeviceOrientationEvent || (DeviceOrientationEvent.requestPermission &&
          await DeviceOrientationEvent.requestPermission()!=="granted"))throw Error();
      }catch{
        tilt.checked=false;
        signal.replaceChildren(L("Hareket izni yok. Düğmelerle başlamak için tekrar dokun.","Motion unavailable. Tap again to use buttons."));
        return;
      }
    }
    start();
  }
  function start(){
    if(inGame&&!finished)return;
    finished=false;inGame=true;menu.hidden=true;body.hidden=score.hidden=bar.hidden=false;
    bar.append(fullscreen);score.replaceChildren();points.fill(0);
    Object.assign(opts,{level:+level.value,tilt:tilt.checked,rounds:+duration.value*2});
    if(!shared)paint();
    if(id==="pisti")pisti(opts);
    else if(id==="hockey")hockey(opts);
    else if(id==="mystery")mystery(opts);
    else if(timed||id==="five")clockGame(opts);
    else quiz(opts);
  }
  I18n.onChange(()=>{
    names.forEach((n,i)=>n.placeholder=t("Oyuncu ","Player ")+(i+1));
    if(inGame&&!finished&&!shared)paint();
  });
  document.addEventListener("visibilitychange",()=>{if(document.hidden)pause();});
  addEventListener("pagehide",()=>pause());
  if(id!=="mystery")menu.append(grid(...names.map((n,i)=>label(L("Oyuncu "+(i+1),"Player "+(i+1)),n))));
  menu.append(note(...rules[id]));
  if(id==="pisti")menu.append(note("As ve vale 1, ♣2 2, ♦10 3 puan. En çok kartı alan +3. Oyun 1, 2 veya 3 deste sürer.","Aces and jacks score 1, ♣2 scores 2, ♦10 scores 3. Most cards adds 3. Play 1, 2 or 3 decks."));
  if(configurable)menu.append(label(id==="pisti"?L("Deste sayısı","Decks"):L("Zorluk","Difficulty"),id==="pisti"?duration:level));
  if(timed||id==="five")menu.append(label(L("Kişi başına tur","Turns per player"),duration));
  if(id==="forehead")menu.append(el("label",{className:"tick"},tilt,L("Hareket sensörünü kullan","Use motion sensor")),signal);
  if(!shared)menu.append(label(L("Ödül","Reward"),reward),label(L("Ödül metni","Reward text"),custom));
  menu.append(begin);
  stage.append(menu,score,body,bar);fields.append(stage);setup();
}

function quiz({id,name,show,hide,paint,points,end,deck}){
  let round=0,agreed=0;

  function turn(){
    const a=round%2,b=1-a;
    if(round===8){
      if(id==="know")return end();
      return end(id==="dare"?L("Sekiz tur tamam!","Eight rounds complete!"):
        id==="who"?L(agreed+" turda aynı isim!",agreed+" matching votes!"):L(agreed+" ortak deneyim!",agreed+" shared experiences!"));
    }
    const step=()=>el("small",{},L("Tur ","Round "),(round+1)+" / 8");
    const next=()=>{round++;turn();};
    const skip=()=>button(L("Pas","Pass"),next);
    const after=()=>go("Devam","Continue",next);
    if(id==="dare"){
      function pick(card){
        show(step(),name(a),heading(L(...card)),row(after(),skip()));
      }
      show(step(),heading(name(a)),row(go("Doğruluk","Truth",()=>pick(deck("truth")())),go("Cesaret","Dare",()=>pick(deck("dares")()))));
      return;
    }
    const card=deck(id)();
    const prompt=()=>heading(L(...card));
    if(id==="know"){
      const ask=(i,fn)=>{
        const answer=el("input",{maxLength:100,autocomplete:"off",spellcheck:false});
        const action=go("Kilitle","Lock in",()=>fn(answer.value.trim()));
        action.disabled=true;answer.oninput=()=>action.disabled=!answer.value.trim();
        show(step(),name(i),prompt(),label(i===a?L("Kendi cevabın","Your answer"):L(name(a)+" ne dedi?","What did "+name(a)+" say?"),answer),row(action,skip()));
      };
      hide(a,()=>ask(a,x=>hide(b,()=>ask(b,y=>{
        const result=ok=>{if(ok)points[b]++;paint();next();};
        show(prompt(),el("p",{},name(a)+" · "+x),el("p",{},name(b)+" · "+y),note("Tahmin doğru mu?","Was the guess right?"),
          row(go("Evet","Yes",()=>result(true)),button(L("Hayır","No"),()=>result(false))));
      }))));
      return;
    }
    const options=()=>id==="who"?[name(0),name(1)]:[L("Yaptım","I have"),L("Yapmadım","I haven’t")];
    function vote(i,fn){
      hide(i,()=>show(step(),name(i),prompt(),row(...options().map((v,k)=>button(v,()=>fn(k),true))),skip()));
    }
    vote(a,x=>vote(b,y=>{
      if(id==="who"?x===y:x===0&&y===0)agreed++;
      show(step(),prompt(),...[a,b].map((i,k)=>el("p",{},name(i)+" · ",options()[k?y:x])),after());
    }));
  }
  turn();
}

function clockGame({id,name,show,hide,paint,points,end,level,rounds,tilt,cleanup,onPause,deck}){
  const sketch=id==="sketch",five=id==="five",forehead=id==="forehead";
  const pile=deck(five||id==="forbidden"?id:["words","mixed","actions"][level]);
  let round=0,clock,limit,remaining,live=false,card,armed=false,readyAt=0;
  const timer=el("strong",{className:"n-time"});
  const current=el("div",{className:"cue"});
  const canvas=sketch?el("canvas",{width:840,height:420,className:"drawing"}):null;
  const clear=()=>canvas?.getContext("2d").clearRect(0,0,840,420);
  if(canvas){
    const ctx=canvas.getContext("2d");
    let pointer=null;
    canvas.onpointerdown=e=>{
      if(pointer!==null)return;
      canvas.setPointerCapture(pointer=e.pointerId);ctx.beginPath();stroke(e);
    };
    function stroke(e){
      if(e.pointerId!==pointer)return;
      const r=canvas.getBoundingClientRect();
      ctx.lineWidth=6;ctx.lineCap="round";ctx.strokeStyle="#242038";
      ctx.lineTo((e.clientX-r.left)*840/r.width,(e.clientY-r.top)*420/r.height);ctx.stroke();
      ctx.beginPath();ctx.moveTo((e.clientX-r.left)*840/r.width,(e.clientY-r.top)*420/r.height);
    }
    canvas.onpointermove=stroke;canvas.onlostpointercapture=()=>pointer=null;
  }
  const correct=go("Doğru","Correct",()=>point(true)),pass=button(L("Pas","Pass"),()=>point(false));
  function orientation(e){
    if(!live||e.beta==null||e.gamma==null||Date.now()<readyAt)return;
    const z=Math.cos(e.beta*Math.PI/180)*Math.cos(e.gamma*Math.PI/180);
    if(Math.abs(z)<.28)armed=true;
    if(armed&&Math.abs(z)>.67){armed=false;point(z<0);}
  }
  if(tilt)addEventListener("deviceorientation",orientation);
  function stop(){clearInterval(clock);live=false;armed=false;}
  cleanup(()=>{stop();removeEventListener("deviceorientation",orientation);});
  function point(ok){
    if(!live)return;
    if(performance.now()>=limit)return finish();
    if(ok){points[round%2]++;paint();}
    if(sketch)return finish();
    card=pile();reveal();
  }
  function reveal(){
    const [tr,en]=card.map(v=>v.split(","));
    current.replaceChildren(heading(L(tr[0],en[0])));
    if(id==="forbidden")current.append(el("p",{},L(tr.slice(1).join(" · "),en.slice(1).join(" · "))));
    readyAt=Date.now()+600;
  }
  function finish(){
    if(!live)return;
    stop();
    const next=()=>{round++;turn();};
    if(five){
      const judge=ok=>{if(ok)points[round%2]++;paint();next();};
      return show(current,note("Üç örnek sayabildi mi?","Did they name three?"),row(go("Evet","Yes",()=>judge(true)),button(L("Hayır","No"),()=>judge(false))));
    }
    show(heading(L("Tur bitti","Turn over")),sketch?current:"",go("Devam","Continue",next));
  }
  function pulse(){
    remaining=Math.max(0,limit-performance.now());
    const n=Math.ceil(remaining/1000)+" s";
    if(timer.textContent!==n)timer.textContent=n;
    if(!remaining)finish();
  }
  function pause(){
    if(!live)return;
    pulse();if(!live)return;
    stop();hide(round%2,play);
  }
  onPause(pause);
  function play(){
    live=true;armed=false;limit=performance.now()+remaining;
    const stopButton=button(L("Duraklat","Pause"),pause);
    if(sketch)show(timer,canvas,row(button(L("Sil","Clear"),clear),pass,correct,stopButton));
    else show(timer,current,five?"":row(pass,correct));
    if(!five&&!sketch)current.after(stopButton);
    clock=setInterval(pulse,80);pulse();
  }
  function turn(){
    if(round>=rounds)return end();
    card=pile();reveal();clear();
    remaining=(five?5:[90,60,35][level])*1000;
    const intro=note("Tur "+(round+1)+" / "+rounds,"Turn "+(round+1)+" / "+rounds);
    hide(round%2,sketch?()=>show(current,go("Gizle ve çiz","Hide and draw",play)):play,forehead?
      note("Hazırım’a dokunurken ekranı partnerine çevir.","Face the screen toward your partner as you tap Ready."):intro);
  }
  turn();
}
