import {el,L,button,row,label} from "../tools/ui.js?v=2";
import {icon} from "../tools/icons.js?v=2";
import {who,never,words,actions,forbidden,know,truth,dares} from "../tools/prompts.js";

const either=[
  [["Deniz","Sea"],["Dağ","Mountains"]],
  [["Gün doğumu","Sunrise"],["Gün batımı","Sunset"]],
  [["Beraber yemek yapmak","Cook together"],["Dışarıda yemek","Dine out"]],
  [["Sürpriz bir gezi","Surprise trip"],["Planlı tatil","Planned holiday"]],
  [["Karavan","Camper van"],["Ağaç ev","Tree house"]],
  [["Dans dersi","Dance class"],["Seramik atölyesi","Pottery class"]],
  [["Evde film","Movie at home"],["Açık hava konseri","Outdoor concert"]],
  [["Geçmişe yolculuk","Visit the past"],["Geleceğe yolculuk","Visit the future"]],
  [["Uçmak","Flying"],["Işınlanmak","Teleportation"]],
  [["Kahve","Coffee"],["Çay","Tea"]],
  [["Kışın şömine","Winter fireside"],["Yazın sahil","Summer beach"]],
  [["Gece yürüyüşü","Night walk"],["Sabah yüzmesi","Morning swim"]],
  [["Birlikte kamp","Camping together"],["Şehir turu","City tour"]],
  [["Mektup","Letter"],["Sesli mesaj","Voice note"]],
  [["Karaoke","Karaoke"],["Bilgi yarışması","Trivia night"]],
  [["Yağmur sesi","Rain sounds"],["Dalga sesi","Ocean waves"]]
];
const games=[
  {id:"who",name:["Kim Daha Çok?","Who’s More Likely?"],icon:"bubble",deck:who},
  {id:"never",name:["Hiç Yapmadım","Never Have I Ever"],icon:"star",deck:never},
  {id:"mime",name:["Sessiz Sinema","Charades"],icon:"film",deck:[...words,...actions]},
  {id:"board",name:["XOX","Tic Tac Toe"],icon:"layout"},
  {id:"hands",name:["Taş Kâğıt Makas","Rock Paper Scissors"],icon:"play"},
  {id:"either",name:["Bu mu, Şu mu?","This or That?"],icon:"swap",deck:either},
  {id:"clues",name:["Yasaklı Kelimeler","Forbidden Words"],icon:"lock",deck:forbidden},
  {id:"know",name:["Beni Tanıyor musun?","How Well Do You Know Me?"],icon:"heart",deck:know},
  {id:"dare",name:["Doğruluk mu Cesaret mi?","Truth or Dare"],icon:"layers"}
];
const valid=(list,i)=>Number.isInteger(i)&&i>=0&&i<list.length;
const text=(tr,en)=>el("p",{},L(tr,en));
const title=pair=>el("h2",{},L(...pair));
const btn=(tr,en,fn)=>button(L(tr,en),fn);
const wins=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];

export function startGames(panel,host,send,next,notify){
  // The host deals. A monotonically increasing id keeps late moves out of new rounds.
  let number=0,kind=-1,turn=0,onMove,mine=0,theirs=0;
  const pools=new Map();
  function draw(deck){
    if(!deck)return 0;
    let pool=pools.get(deck);
    if(!pool?.length){
      pool=deck.map((_,i)=>i);
      pools.set(deck,pool);
    }
    return pool.splice(Math.floor(Math.random()*pool.length),1)[0];
  }
  function menu(){
    kind=-1;turn=mine=theirs=0;onMove=null;
    const list=el("div",{className:"game-list"});
    games.forEach((g,i)=>{
      const item=el(host?"button":"div",{className:"game-choice"},icon(g.icon,22),L(...g.name));
      if(host){
        item.type="button";
        item.onclick=()=>deal(i);
      }
      list.append(item);
    });
    panel.replaceChildren(host?title(["Bir oyun seç","Choose a game"]):
      text("Aytaç bir oyun seçtiğinde burada açılacak.","Your game will open here when Aytaç picks one."),list);
  }
  function deal(i){
    const data={kind:i,idx:draw(games[i].deck),n:number+1};
    if(send("deal",data))begin(data);
  }
  function begin(data){
    if(!data||!valid(games,data.kind)||data.n!==number+1)return;
    const game=games[data.kind];
    if(game.deck&&!valid(game.deck,data.idx))return;
    if(data.kind!==kind)turn=mine=theirs=0;
    kind=data.kind;number=data.n;turn++;onMove=null;
    const n=number,first=host===(turn%2===1);
    const card=el("div",{className:"game-card"});
    const controls=row(btn("Oyunlar","Games",()=>{if(send("gameMenu",n))menu();}),
      button(L("Yeni tur","Next round"),()=>deal(kind),true));
    panel.replaceChildren(el("strong",{className:"game-title"},L(...game.name)," · ",L("Tur ","Round "),String(turn)),card);
    if(host)panel.append(controls);
    const move=value=>n===number&&kind>=0&&send("gameMove",{n,value});
    const result=outcome=>{
      if(outcome>0)mine++;
      if(outcome<0)theirs++;
      card.dataset.result=outcome>0?"win":outcome<0?"loss":"draw";
      return el("div",{className:"game-score",role:"status"},
        outcome>0?L("Kazandın!","You won!"):outcome<0?L("Partnerin kazandı","Your partner won"):L("Berabere","Draw"),
        el("p",{},L("Sen ","You "),String(mine)," – ",String(theirs),L(" Partnerin"," Partner")));
    };
    const ctx={card,first,move,result,prompt:game.deck?.[data.idx],id:game.id};
    switch(game.id){
      case "board":onMove=board(ctx);break;
      case "mime":case "clues":onMove=guess(ctx);break;
      case "dare":onMove=challenge(ctx,draw);break;
      default:onMove=answers(ctx);
    }
    notify();
  }
  next.deal=data=>{if(!host)begin(data);};
  next.gameMenu=n=>{if(!host&&n===number){menu();notify();}};
  next.gameMove=data=>{
    if(onMove&&data?.n===number&&onMove(data.value))notify();
  };
  menu();
}

// Choices are shown together only after both people have answered.
function answers({card,first,move,result,prompt,id}){
  const hands=id==="hands",free=id==="know";
  const options=hands?[["Taş","Rock"],["Kâğıt","Paper"],["Makas","Scissors"]]:
    id==="either"?prompt:id==="who"?[["Aytaç","Aytaç"],["Misafir","Guest"]]:[["Yaptım","I have"],["Yapmadım","I haven’t"]];
  const question=title(hands?["Hamleni seç","Make your move"]:id==="either"?["Hangisini seçersin?","Which would you pick?"]:prompt);
  const area=el("div",{className:"game-answer"});
  card.append(question,area);
  let mine,peer;
  const choice=value=>free?el("bdi",{dir:"auto"},value):L(...options[value]);
  function reveal(){
    if(mine==null)return;
    if(peer==null){
      area.replaceChildren(text("Partnerini bekliyorsun…","Waiting for your partner…"));return;
    }
    area.replaceChildren(el("p",{},L("Sen · ","You · "),choice(mine)),
      el("p",{},L("Partnerin · ","Partner · "),choice(peer)));
    if(hands)area.append(result(mine===peer?0:(mine-peer+3)%3===1?1:-1));
    else{
      // Different preferences are neutral, not a lost round.
      const clean=value=>value.normalize("NFC").toLocaleLowerCase("tr").replace(/\s+/g," ");
      const same=free?clean(mine)===clean(peer):mine===peer;
      card.dataset.result=same?"win":free?"loss":"draw";
      area.append(el("strong",{className:"game-score",role:"status"},free?
        (same?L("Aynı cevap!","Same answer!"):L("Farklı cevaplar","Different answers")):
        (same?L("Aynı seçim!","You matched!"):L("Farklı seçimler","Different choices"))));
    }
  }
  function answer(value){
    if(mine==null&&move(value)){mine=value;reveal();}
  }
  if(free){
    const field=el("input",{dir:"auto",maxLength:80,autocomplete:"off"});
    const submit=btn("Yanıtla","Answer",()=>{if(field.value.trim())answer(field.value.trim());});
    field.onkeydown=e=>{if(e.key==="Enter"&&!e.isComposing)submit.click();};
    area.append(label(first?L("Kendi cevabını yaz","Write your own answer"):
      L("Partnerinin cevabını tahmin et","Guess your partner’s answer"),field),submit);
  }else area.append(row(...options.map(([tr,en],i)=>btn(tr,en,()=>answer(i)))));
  return value=>{
    if(peer!=null||(free?typeof value!=="string"||!value.trim()||value.length>80:!valid(options,value)))return false;
    peer=value;reveal();return true;
  };
}

function guess({card,first,move,prompt,id}){
  const clues=id==="clues";
  const pair=clues?prompt.map(s=>s.split(",")[0]):prompt;
  let done=false;
  function show(correct){
    if(done||typeof correct!=="boolean")return false;
    done=true;
    card.dataset.result=correct?"win":"loss";
    card.replaceChildren(title(pair),el("strong",{className:"game-score",role:"status"},
      correct?L("Bildiniz!","You got it!"):L("Bilemediniz","Missed it")));return true;
  }
  if(first){
    card.append(title(pair));
    if(clues)card.append(text("Bu kelimeleri kullanmadan anlat.","Describe it without using these words."),
      el("strong",{},L(...prompt.map(s=>s.split(",").slice(1).join(" · ")))));
    else card.append(text("Konuşmadan canlandır.","Act without speaking."));
    card.append(row(btn("Bildi!","Guessed!",()=>{if(move(true))show(true);}),
      btn("Bilemedi","Missed",()=>{if(move(false))show(false);})));
  }else card.append(text("Partnerinin ne anlattığını tahmin et.","Guess what your partner is describing."));
  return value=>!first&&show(value);
}

function challenge({card,first,move},draw){
  const decks=[truth,dares];
  let selected=false;
  function show(value){
    if(selected&&typeof value==="boolean"&&!card.dataset.result){
      card.dataset.result=value?"win":"draw";
      card.lastChild.replaceWith(el("strong",{className:"game-score",role:"status"},
        value?L("Tamamlandı!","Completed!"):L("Pas","Skipped")));
      return true;
    }
    if(selected||!valid(decks,value?.choice)||!valid(decks[value.choice],value.idx))return false;
    selected=true;
    card.replaceChildren(first?text("Sıra sende","Your turn"):text("Sıra partnerinde","Your partner’s turn"),
      title(decks[value.choice][value.idx]),first?
        row(btn("Tamamladım","Done",()=>{if(move(true))show(true);}),btn("Pas","Skip",()=>{if(move(false))show(false);})):
        text("Partnerini bekliyorsun…","Waiting for your partner…"));return true;
  }
  function choose(choice){
    const value={choice,idx:draw(decks[choice])};
    if(move(value))show(value);
  }
  if(first)card.append(text("Sıra sende. Hangisini seçiyorsun?","Your turn. Which will it be?"),
    row(btn("Doğruluk","Truth",()=>choose(0)),btn("Cesaret","Dare",()=>choose(1))));
  else card.append(text("Partnerin seçim yapıyor…","Your partner is choosing…"));
  return value=>!first&&show(value);
}

function board({card,first,move,result}){
  const grid=el("div",{className:"xo-grid"});
  const status=el("strong",{role:"status"});
  const cells=Array.from({length:9},(_,i)=>{
    const cell=el("button",{type:"button",ariaLabel:String(i+1)});
    cell.onclick=()=>play({i,step},true);grid.append(cell);return cell;
  });
  const marks=Array(9).fill("");
  let step=0,done=false;
  const myTurn=()=>first===(step%2===0);
  function paint(){
    cells.forEach((cell,i)=>cell.disabled=done||!myTurn()||!!marks[i]);
    if(!done)status.replaceChildren(myTurn()?L("Sıra sende","Your turn"):L("Sıra partnerinde","Your partner’s turn"),first?" · X":" · O");
  }
  function play(value,local){
    const i=value?.i;
    if(done||!valid(cells,i)||value.step!==step||myTurn()!==local||marks[i])return false;
    if(local&&!move(value))return false;
    marks[i]=step++%2===0?"X":"O";
    cells[i].textContent=marks[i];cells[i].ariaLabel=(i+1)+" · "+marks[i];
    const line=wins.find(indices=>indices.every(j=>marks[j]===marks[i]));
    if(line||step===9){
      done=true;
      if(line)line.forEach(j=>cells[j].classList.add("win"));
      status.replaceWith(result(line?(local?1:-1):0));
    }
    paint();return true;
  }
  card.append(status,grid);paint();
  return value=>play(value,false);
}
