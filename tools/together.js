import {el,t,L,row,grid,select,button,label,hint} from "./ui.js?v=2";

const cards=[
 ["laugh","Bir günlüğüne yer değiştirsek ilk neyi karıştırırdım?","If we swapped lives for a day, what would I get wrong first?"],
 ["laugh","Evimizin bir maskotu olsa adı ve görevi ne olurdu?","If our home had a mascot, what would its name and job be?"],
 ["laugh","Birlikte bir yarışmaya katılsak hangi konuda kazanırız?","What kind of contest would we win as a team?"],
 ["laugh","Benim en sık söylediğim sözü taklit edebilir misin?","Can you imitate the thing I say most often?"],
 ["laugh","Bir uzaylıya ilişkimizin kurallarını nasıl açıklardın?","How would you explain our relationship rules to an alien?"],
 ["laugh","Bir kafemiz olsa menüye hangi komik isimli tatlıyı koyardık?","What silly name would we give our signature dessert?"],
 ["laugh","Saçma bir süper gücümüz olsa birlikte ne yapardık?","What would we do with a ridiculous superpower?"],
 ["laugh","Beni üç emojiyle nasıl tarif edersin?","Which three emoji would you use to describe me?"],
 ["laugh","Bizim hakkımızda bir komedi filmi çekilse adı ne olurdu?","What title would you give a comedy about us?"],
 ["laugh","Bir dans hareketi icat edip ona adımızı verir misin?","Can you invent a dance move and name it after us?"],
 ["heart","En sıradan günümüzden aklında kalan özel bir an ne?","What special moment do you remember from an ordinary day together?"],
 ["heart","Bende ilk fark ettiğin küçük detay neydi?","What small detail did you notice about me first?"],
 ["heart","Hangi davranışım sana evinde gibi hissettiriyor?","What do I do that makes you feel at home?"],
 ["heart","Zor bir günün sonunda sana nasıl destek olabilirim?","How can I support you at the end of a difficult day?"],
 ["heart","Birlikte en çok güldüğümüz anlardan birini anlat.","Tell me about a time we could not stop laughing."],
 ["heart","Benden öğrenip hayatına kattığın bir alışkanlık var mı?","What habit have you picked up from me?"],
 ["heart","Bana en çok hangi konuda güveniyorsun?","What do you trust me with most?"],
 ["heart","İlk buluşmamızdaki bize bir cümle söyleyebilseydin ne derdin?","What one sentence would you say to us on our first date?"],
 ["heart","İkimizle ilgili en gurur duyduğun şey ne?","What about us makes you proudest?"],
 ["heart","Şimdiye kadar yaptığım en güzel sürpriz neydi?","What was the nicest surprise I ever planned for you?"],
 ["dream","Yarın izinliyiz ve hava güzel. Beni nereye götürürsün?","We have tomorrow off and the sun is out. Where would you take me?"],
 ["dream","Birlikte bir ay boyunca öğrenmek istediğin şey ne?","What would you like to spend a month learning together?"],
 ["dream","Birlikte kuracağımız küçük işletme ne olurdu?","What small business could we run together?"],
 ["dream","Üç yıl sonraki bir pazar sabahımızı tarif et.","Describe a Sunday morning together three years from now."],
 ["dream","Hiç para harcamadan nasıl bir buluşma planlardın?","What date would you plan without spending anything?"],
 ["dream","Kendi bayramımızı icat etsek neyi kutlardık?","If we invented a holiday, what would we celebrate?"],
 ["dream","Bu yıl hangi anımızın fotoğrafını çerçevelemek istersin?","Which memory would you like to frame this year?"],
 ["dream","Bu ay birlikte başlatabileceğimiz küçük bir gelenek seç.","Choose a tiny tradition we could start this month."],
 ["dream","Hayalimizdeki evin en sevdiğin köşesi neresi olurdu?","Which corner of our dream home would you love most?"],
 ["dream","Bir yolculukta direksiyonu bana versen hangi rota olurdu?","If I drove us on a road trip, which route would you pick?"]
];
export function mount(ui) {
  const names=[1,2].map(n=>el("input",{maxLength:22,placeholder:t("Oyuncu ","Player ")+n}));
  const kind=select([["all","Karışık","Mixed"],["laugh","Kahkaha","Laugh"],["heart","Anılar","Memories"],["dream","Hayaller","Dreams"]]);
  const deck=el("div",{className:"question",role:"status"});
  const scores=el("strong");
  const order=el("small");
  const next=button(L("Yanıtladım ♥","Answered ♥"),()=>advance(true),true);
  const pass=button(L("Pas geç","Pass"),()=>advance(false));
  const controls=row(next,pass);
  const setup=grid(...names.map((input,i)=>label(L((i+1)+". oyuncu","Player "+(i+1)),input)),label(L("Deste","Deck"),kind));
  let index=0,questions=[],points=[0,0];
  const player=n=>names[n].value.trim()||t("Oyuncu ","Player ")+(n+1);
  function show(){
    const q=questions[index];
    setup.hidden=!q;controls.hidden=!q;
    scores.textContent=player(0)+" · "+points[0]+" ♥    /    "+player(1)+" · "+points[1]+" ♥";
    order.textContent=q?(index+1)+" / "+questions.length:"";
    deck.replaceChildren(q?el("strong",{},player(index%2)+t(" cevaplıyor"," answers")):L("İkimiz","Just us"),
      el("h2",{},q?t(q[1],q[2]):t("Birlikte "+(points[0]+points[1])+" kalp topladınız!","You earned "+(points[0]+points[1])+" hearts together!")));
  }
  function advance(win){if(win)points[index%2]++;index++;show();}
  function reset(){
    questions=cards.filter(q=>kind.value==="all"||q[0]===kind.value);
    for(let i=questions.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[questions[i],questions[j]]=[questions[j],questions[i]];}
    points=[0,0];index=0;show();
  }
  kind.onchange=reset;names.forEach(n=>n.oninput=show);
  ui.fields.append(setup,hint("Sırayla cevaplayın. Her yanıt bir kalp. İstediğiniz soruyu geçebilirsiniz.","Take turns. Each answer earns a heart. Feel free to pass."),row(order,scores),deck,controls,button(L("Yeni oyun","New game"),reset));
  I18n.onChange(show);reset();
}
