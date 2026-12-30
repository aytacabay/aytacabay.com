import {el,L,t,button,row,hint} from "./ui.js?v=2";

function shuffle(list){
  const result=list.slice();
  for(let i=result.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [result[i],result[j]]=[result[j],result[i]];
  }
  return result;
}
function pairs(fields){
  const board=el("div",{className:"pair-board"}),hud=el("div",{role:"status",className:"party-score"});
  const status=el("strong",{role:"status"});
  let deck,player,score,first,delay;
  function paint(){
    hud.replaceChildren(...score.map((n,i)=>el("span",{className:player===i?"turn":""},t("Oyuncu ","Player ")+(i+1)+" · "+n)));
    status.textContent=player===null?
      (score[0]===score[1]?t("Berabere!","Draw!"):t("Kazanan oyuncu ","Winner · Player ")+(score[0]>score[1]?1:2)):
      t("Sıradaki oyuncu · ","Player ")+(player+1)+t(""," to play");
    for(const [i,b] of [...board.children].entries()){
      b.ariaLabel=t("Kart ","Card ")+(i+1)+(b.disabled?" · "+deck[i]:"");
    }
  }
  function flip(i,b){
    if(delay||b.disabled)return;
    b.disabled=true;b.textContent=deck[i];
    if(first===null){first=i;paint();return;}
    const a=board.children[first], matched=deck[i]===deck[first];
    first=null;
    if(matched){
      score[player]++;
      a.classList.add("found");b.classList.add("found");
      if(score[0]+score[1]===8)player=null;
    }else{
      delay=setTimeout(()=>{
        for(const card of [a,b]){card.disabled=false;card.textContent="?";}
        player=1-player;delay=null;paint();
      },920);
    }
    paint();
  }
  function reset(){
    clearTimeout(delay);delay=null;first=null;player=0;score=[0,0];
    const symbols=shuffle(["🥑","🍋","🍓","🍒","🍉","🍄","🍇","🥕","🥝","🍑","🥐","🍊"]).slice(0,8);
    deck=shuffle([...symbols,...symbols]);
    board.replaceChildren(...deck.map((_,i)=>{
      const b=el("button",{type:"button"},"?");
      b.onclick=()=>flip(i,b);return b;
    }));paint();
  }
  fields.append(hud,board,row(status,button(L("Yeni oyun","New game"),reset)),
    hint("Aynı iki kartı bulursan tekrar oynarsın. Sekiz çift bitince en yüksek puan kazanır.","Match a pair to play again. The highest score after eight pairs wins."));
  I18n.onChange(paint);reset();
}

const questions=[
 ["Deniz|Dağ","Sea|Mountains"],["Gece yürüyüşü|Gün doğumu","Night walk|Sunrise"],
 ["Çadır|Butik otel","Camping|Boutique hotel"],["Evde film|Açık hava konseri","Movie at home|Outdoor concert"],
 ["Planlı tatil|Anlık yolculuk","Planned trip|Spontaneous trip"],["Masaj|Kahvaltı sürprizi","Massage|Surprise breakfast"],
 ["Bütün gün sessizlik|Bütün gün müzik","A day of silence|All-day music"],["Yemek yapmak|Bulaşık yıkamak","Cooking|Doing dishes"],
 ["Birlikte dans|Birlikte karaoke","Dance together|Sing karaoke together"],["Geçmişe yolculuk|Geleceğe yolculuk","Travel to the past|Travel to the future"],
 ["Karavan|Yelkenli","Camper van|Sailboat"],["Birlikte kurs|Birlikte spor","Take a class|Work out"],
 ["Sürpriz parti|İki kişilik kutlama","Surprise party|Celebration for two"],["Mektup|Sesli mesaj","Letter|Voice note"],
 ["Tatlı|Tuzlu","Sweet|Savory"],["Sıcak yaz|Karlı kış","Hot summer|Snowy winter"],
 ["Kedi|Köpek","Cat|Dog"],["Hediye almak|Birlikte deneyim","A gift|A shared experience"],
 ["Akşam pikniği|Sabah kahvesi","Evening picnic|Morning coffee"],["Bulmaca|Yarış","Puzzle|Race"]
];
function match(fields){
  const scene=el("div",{className:"choice-stage","role":"group"}),hud=el("strong",{role:"status"});
  let rounds,round,scores,choice,guess,phase;
  function reset(){rounds=shuffle(questions).slice(0,8);round=phase=0;scores=[0,0];render();}
  function render(){
    const current=round%2,other=1-current;
    const who=i=>t("Oyuncu ","Player ")+(i+1);
    hud.textContent=who(0)+" · "+scores[0]+"　 /　 "+who(1)+" · "+scores[1];
    const h=title=>el("h2",{},title);
    const small=text=>el("p",{},text);
    const next=(label,action)=>button(label,action,true);
    if(round===rounds.length){
      scene.replaceChildren(h(t("8 turda ","")+ (scores[0]+scores[1])+t(" doğru tahmin!"," correct guesses in 8 rounds!")),
        small(scores[0]===scores[1]?t("Berabere!","Draw!"):who(scores[0]>scores[1]?0:1)+t(" kazandı!"," wins!")),
        next(t("Tekrar oyna","Play again"),reset));return;
    }
    const options=t(...rounds[round]).split("|");
    const step=el("small",{},t("Tur ","Round ")+(round+1)+" / 8");
    if(phase===1){
      scene.replaceChildren(step,h(who(other)),small(t("Seçim gizlendi. Ekranı devral.","Choice hidden. Take the screen.")),
        next(t("Hazırım","I’m ready"),()=>{phase=2;render();}));return;
    }
    if(phase===3){
      scene.replaceChildren(step,h(choice===guess?t("Bildin!","You got it!"):t("Bu kez olmadı","Not this time")),
        small(who(current)+" · "+options[choice]),small(t("Tahmin","Guess")+" · "+options[guess]),
        next(round===7?t("Sonucu gör","See results"):t("Sonraki tur","Next round"),()=>{round++;phase=0;render();}));return;
    }
    scene.replaceChildren(step,h(who(phase===0?current:other)),
      small(phase===0?t("Hangisini seçerdin? Diğer oyuncu gözlerini kapatsın.","Which would you choose? Ask the other player to look away."):
        t("Sence hangisini seçti?","What did your partner pick?")),
      ...options.map((value,i)=>button(value,()=>{
        if(phase===0){choice=i;phase=1;}
        else{guess=i;if(guess===choice)scores[other]++;phase=3;}
        render();
      })));
  }
  fields.append(hud,scene,row(button(L("Baştan başla","Restart"),reset)),
    hint("Sırayla gizli seçim yapın. Doğru tahmin eden bir puan kazanır.","Take turns choosing in private. Each correct guess earns one point."));
  I18n.onChange(render);reset();
}
export function mount({fields},id){(id==="pairs"?pairs:match)(fields);}
