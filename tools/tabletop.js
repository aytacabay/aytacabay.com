import {el,L,t,button,row} from "./ui.js?v=2";

export function pisti({name,show,hide,paint,points,end,shuffled,rounds}){
  const ranks=["A","2","3","4","5","6","7","8","9","10","J","Q","K"];
  const suits=["♣","♦","♥","♠"];
  const count=rounds/2;
  let deck,hands,pile,won,bonus,last,player,deal=0,lastMessage;
  const rank=c=>c%13;
  const value=c=>rank(c)===0||rank(c)===10?1:c===1?2:c===22?3:0;
  const card=c=>el("span",{className:"pip "+(c>=13&&c<39?"red":"")},ranks[rank(c)],el("b",{},suits[Math.floor(c/13)]));
  function begin(){
    deck=shuffled(Array.from({length:52},(_,i)=>i));
    pile=deck.splice(0,4);
    if(rank(pile[3])===10){
      const swap=deck.findIndex(c=>rank(c)!==10);
      [pile[3],deck[swap]]=[deck[swap],pile[3]];
    }
    last=null;bonus=[0,0];won=[[],[]];player=deal%2;lastMessage=null;
    distribute();pass();
  }
  function distribute(){hands=[deck.splice(0,4),deck.splice(0,4)];}
  function pass(){hide(player,render,lastMessage);}
  function render(){
    const cards=hands[player].map((c,i)=>button(card(c),()=>play(i)));
    show(el("small",{},L("Deste ","Deck "),(deal+1)+"/"+count+" · ",L("Kalan ","Remaining "),String(deck.length)),
      el("div",{className:"felt"},pile.length?card(pile.at(-1)):L("Masa boş","Empty pile"),el("span",{},L("Yerde ","Pile "),String(pile.length))),
      el("strong",{},name(player)),row(...cards));
  }
  function play(i){
    const [c]=hands[player].splice(i,1);
    const match=pile.length && rank(c)===rank(pile.at(-1));
    const capture=pile.length && (match||rank(c)===10);
    const pointsWon=match&&pile.length===1?(rank(c)===10?20:10):0;
    pile.push(c);
    if(capture){
      won[player].push(...pile);pile=[];bonus[player]+=pointsWon;last=player;
    }
    lastMessage=el("div",{className:"last-play"},name(player)," · ",card(c),
      pointsWon?"Pişti +"+pointsWon:capture?L("Aldı","Captured"):L("Attı","Played"));
    if(hands.every(h=>!h.length)){
      if(!deck.length)return finish();
      distribute();
    }
    player=1-player;pass();
  }
  function finish(){
    if(last!==null)won[last].push(...pile);
    const report=el("div",{className:"tally"},lastMessage);
    won.forEach((cards,i)=>{
      const majority=cards.length>won[1-i].length?3:0;
      const total=cards.reduce((n,c)=>n+value(c),0)+bonus[i]+majority;
      points[i]+=total;
      report.append(el("p",{},name(i)+" · "+cards.length,L(" kart"," cards")," · Pişti +"+bonus[i]+" · ",L("Toplam ","Total "),"+"+total));
    });
    paint();
    if(++deal===count)return end(null,report);
    show(report,button(L("Sonraki deste","Next deck"),begin,true));
  }
  begin();
}

// A permutation assigns each person a different place. Keep only clues
// that narrow the remaining solutions until the culprit is unique.
export function mystery({show,level,shuffled,end}){
  const people=shuffled(["Ada","Efe","Mira","Can","Selin","Deniz","Ali","Lara"]).slice(0,4+level);
  const rooms=shuffled([["Mutfak","Kitchen"],["Teras","Terrace"],["Bahçe","Garden"],["Salon","Lounge"],["Kütüphane","Library"],["Garaj","Garage"]]).slice(0,people.length);
  const cases=[
    ["Kayıp kolye","The missing necklace","Kolyeyi alan","The thief"],
    ["Gizemli pasta","The mystery cake","Son dilimi yiyen","The person who ate the last slice"],
    ["Alarm bilmecesi","The midnight alarm","Alarmı çalıştıran","The person who triggered the alarm"]
  ];
  const [title,en,action,verb]=shuffled(cases)[0];
  const ids=people.map((_,i)=>i),answer=shuffled(ids),scene=shuffled(ids)[0],target=answer.indexOf(scene);
  function permutations(arr){
    if(!arr.length)return [[]];
    return arr.flatMap(v=>permutations(arr.filter(k=>k!==v)).map(p=>[v,...p]));
  }
  const all=permutations(ids);
  let options=all;
  const clues=[],rules=[];
  for(const i of ids){
    for(const j of ids){
      if(answer[i]!==j && (i!==target||level===0))rules.push({
        test:p=>p[i]!==j,words:[people[i]+" için elenen yer · "+rooms[j][0],people[i]+" was not in the "+rooms[j][1].toLowerCase()]});
      if(i!==j&&answer[i]<answer[j])rules.push({
        test:p=>p[i]<p[j],words:["Oda numarası daha küçük olan solda · "+people[i]+" < "+people[j],people[i]+" had a lower room number than "+people[j]+"."]});
    }
    if(i!==target)rules.push({test:p=>p[i]===answer[i],words:[people[i]+" · "+rooms[answer[i]][0],people[i]+" · "+rooms[answer[i]][1]]});
  }

  const pool=shuffled(rules);
  for(const rule of pool){
    const next=options.filter(rule.test);
    if(next.length===options.length)continue;
    clues.push(rule);options=next;
    if(options.every(p=>p[target]===scene))break;
  }
  // Drop redundant hints on hard mode, without requiring a unique seating plan.
  if(level===2)for(let i=clues.length-1;i>=0;i--){
    const rest=clues.filter((_,k)=>k!==i);
    if(!all.some(p=>p[target]!==scene&&rest.every(c=>c.test(p))))clues.splice(i,1);
  }
  const marks=new Set();
  const line=()=>el("p",{},L(action+" "+(scene+1)+" numaralı odadaydı. Her odada tek kişi vardı. Kimdi?",verb+" was in room "+(scene+1)+". Each room had just one person. Who was it?"));
  const titleNode=()=>el("h2",{},L(title,en));
  function display(){
    const board=el("div",{className:"suspects"});
    const select=el("select",{},...people.map((v,i)=>new Option(v,i)));
    for(const [i,v] of people.entries()){
      const b=button(v,()=>{if(marks.has(i))marks.delete(i);else marks.add(i);mark();});
      function mark(){b.setAttribute("aria-pressed",marks.has(i));b.classList.toggle("out",marks.has(i));}
      mark();board.append(b);
    }
    show(titleNode(),line(),el("p",{},...rooms.map((r,i)=>el("span",{},(i+1)+". ",L(...r),"  "))),
      el("ol",{},...clues.map(r=>el("li",{},L(...r.words)))),
      el("small",{},L("Eleme notu için isimlere dokun.","Tap names to cross them off.")),board,
      el("label",{},L("Şüpheli","Suspect"),select),
      button(L("Karar ver","Final answer"),()=>{
        const correct=+select.value===target;
        end(correct?L("Davayı çözdünüz!","Case solved!"):L("Gözünüzden kaçtı!","Not quite!"),
          el("div",{},el("strong",{},L("Cevap · ","Answer · "),people[target]),...rooms.map((r,i)=>el("p",{},L(...r)," · ",people[answer.indexOf(i)]))));
      },true));
  }
  display();
}
