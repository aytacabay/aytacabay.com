import {el,L,t,label,select,row,grid,button,hint,picker,checkFiles,archive,download,bitmap,ensure} from "./ui.js?v=2";
import {cover} from "./compose.js";
const sizes=[
 ["1320x2868","iPhone · 1320 × 2868"],["1290x2796","iPhone · 1290 × 2796"],["1260x2736","iPhone · 1260 × 2736"],
 ["1284x2778","iPhone · 1284 × 2778"],["2064x2752","iPad · 2064 × 2752"],["2048x2732","iPad · 2048 × 2732"]
];
function wrapped(ctx,text,x,y,width,lineHeight,limit) {
  const lines=[];
  let line="";
  for(const word of text.split(/\s+/)){
    const candidate=line?line+" "+word:word;
    if(ctx.measureText(candidate).width>width&&line&&lines.length<limit-1){lines.push(line);line=word;}
    else line=candidate;
  }
  if(line) lines.push(line);
  for(const s of lines){ ctx.fillText(s,x,y,width);y+=lineHeight; }
  return y;
}
export function mount(ui) {
  const mode=select([["shot","Ekran görüntüsü","Screenshot"],["icon","Uygulama ikonu","App icon"]]);
  const size=select(sizes);
  const orient=select([["p","Dikey","Portrait"],["l","Yatay","Landscape"]]);
  const frame=select([["dark","Grafit","Graphite"],["white","Beyaz","White"],["none","Çerçevesiz","No frame"]]);
  const template=select([["top","Başlık üstte","Title above"],["bottom","Başlık altta","Title below"],["side","Yan yana","Side by side"],["plain","Sadece ekran","Screen only"]]);
  const theme=select([["gradient","Geçiş","Gradient"],["solid","Düz","Solid"]]);
  const color=value=>el("input",{type:"color",value});
  const first=color("#4839ab"),last=color("#9a7af8"),ink=color("#ffffff");
  const title=el("input",{maxLength:65});
  const subtitle=el("input",{maxLength:100});
  const letter=el("input",{maxLength:4,value:"Aa"});
  const zoom=el("input",{type:"range",min:30,max:100,value:75});
  const preview=el("canvas",{className:"studio-preview",ariaLabel:t("Önizleme","Preview")});
  const dims=el("small");
  const status=el("small",{role:"status"});
  const shotPick=el("div");
  const shotIndex=select([]);
  const sets={tr:[],en:[]};
  let lang=I18n.lang,index=0,ticket=0,logo,timeout;
  const choose=(key)=>picker("image/*,.heic",L("1–10 ekran görüntüsü","1–10 screenshots"),list=>{
    const old=sets[key];
    sets[key]=list.slice(0,10).map(f=>old.find(a=>a.file===f)||{file:f,title:"",subtitle:""});
    setLang(key);
    if(list.length>10)status.replaceChildren(L("İlk 10 görsel alındı.","Only the first ten screenshots were added."));
  },true,true);
  const pickers={tr:choose("tr"),en:choose("en")};
  shotPick.append(pickers.tr,pickers.en);
  const tabs=row(...["tr","en"].map(key=>button(key.toUpperCase(),()=>setLang(key))));
  const logoPick=picker("image/*,.heic",L("Logo seç (isteğe bağlı)","Logo (optional)"),([f])=>{ logo=f;refresh(); },false,true);
  const shots=el("div",{className:"stack"},tabs,shotPick,label(L("Düzenlenen ekran","Current screen"),shotIndex),
    label(L("Başlık","Headline"),title),label(L("Açıklama","Subtitle"),subtitle),
    grid(label(L("Şablon","Layout"),template),label(L("Çerçeve","Frame"),frame)),
    label(L("Cihaz","Device"),size),label(L("Yön","Orientation"),orient));
  const icon=el("div",{className:"stack",hidden:true},logoPick,label(L("Logo yoksa harf","Initials without logo"),letter),
    label(L("Ölçek","Scale"),zoom),hint("1024 × 1024 piksel, opak PNG.","1024 × 1024 pixels, opaque PNG."));
  function setLang(key){
    lang=key;
    for(const [i,s] of ["tr","en"].entries()){
      pickers[s].hidden=s!==key;
      tabs.children[i].textContent=s.toUpperCase()+" · "+sets[s].length;
      tabs.children[i].setAttribute("aria-pressed",key===s);
    }
    shotIndex.replaceChildren(...sets[key].map((s,i)=>new Option((i+1)+" · "+s.file.name,i)));
    chooseIndex(0);
  }
  function chooseIndex(i){
    index=i;
    const shot=sets[lang][i];
    title.value=shot?.title||"";subtitle.value=shot?.subtitle||"";
    title.disabled=subtitle.disabled=shotIndex.disabled=!shot;
    refresh();
  }
  shotIndex.onchange=()=>chooseIndex(shotIndex.selectedIndex);
  title.oninput=subtitle.oninput=()=>{
    const s=sets[lang][index];if(s){s.title=title.value;s.subtitle=subtitle.value;}
  };
  function dimensions(){
    if(mode.value==="icon")return [1024,1024];
    const wh=size.value.split("x").map(Number);
    return orient.value==="l"?wh.reverse():wh;
  }
  async function render(shot,small=false){
    const isIcon=mode.value==="icon";
    const [w,h]=dimensions();
    const scale=small?Math.min(1,930/Math.max(w,h)):1;
    const c=el("canvas",{width:Math.round(w*scale),height:Math.round(h*scale)});
    const ctx=c.getContext("2d",{alpha:false});ctx.scale(scale,scale);
    const bg=ctx.createLinearGradient(0,0,w,h);bg.addColorStop(0,first.value);bg.addColorStop(1,last.value);
    ctx.fillStyle=theme.value==="gradient"?bg:first.value;ctx.fillRect(0,0,w,h);
    ctx.fillStyle=ink.value;ctx.textAlign="center";ctx.textBaseline="middle";
    if(isIcon){
      const dim=w*zoom.value/100;
      if(logo){
        const img=await bitmap(logo);cover(ctx,img,(w-dim)/2,(h-dim)/2,dim,dim,true);img.close();
      }else{
        ctx.font="800 "+dim*.86+"px Manrope, sans-serif";ctx.fillText(letter.value,w/2,h/2,dim);
      }
    } else {
      const m=template.value,side=m==="side",plain=m==="plain";
      const head=shot?.title||"",sub=shot?.subtitle||"",hasText=Boolean(head||sub)&&!plain;
      const col=side&&hasText?.45:0;
      const pad=plain?0:Math.min(w,h)*.062;
      const budget=hasText&&!side?h*.27:0;
      const ax=w*col+pad,ay=pad+(m==="top"?budget:0),aw=w*(1-col)-pad*2,ah=h-budget-2*pad;
      const f=frame.value==="none"||plain?0:Math.min(w,h)*.019;
      if(hasText){
        const x=side?w*.24:w/2,tw=side?w*.405:w*.88;
        const unit=Math.min(tw*.098,h*.059);
        ctx.font="800 "+unit+"px Manrope, sans-serif";
        const y=wrapped(ctx,head,x,side?h*.39:m==="top"?h*.092:h*.805,tw,unit*1.14,side?3:2);
        ctx.font="600 "+unit*.58+"px Manrope, sans-serif";
        wrapped(ctx,sub,x,y+unit*.25,tw,unit*.73,2);
      }
      const img=shot?await bitmap(shot.file):null;
      const r=img?img.width/img.height:w/h;
      const sw=Math.min(aw-2*f,(ah-2*f)*r),sh=sw/r,x=ax+(aw-sw)/2,y=ay+(ah-sh)/2;
      ctx.save();
      const round=(x,y,w,h,r)=>{ctx.beginPath();ctx.roundRect(x,y,w,h,r);};
      if(f){
        ctx.shadowColor="#140d3566";ctx.shadowOffsetY=f;ctx.shadowBlur=f*2;
        ctx.fillStyle=frame.value==="white"?"#f6f7fa":"#17171d";
        round(x-f,y-f,sw+f*2,sh+f*2,f*4);ctx.fill();ctx.shadowColor="transparent";
      }
      round(x,y,sw,sh,f*3);ctx.clip();
      if(img){ctx.drawImage(img,x,y,sw,sh);img.close();}
      else{
        ctx.fillStyle="#fffcf4";ctx.fillRect(x,y,sw,sh);
        ctx.fillStyle="#262435";ctx.font="800 "+sw*.085+"px Manrope, sans-serif";
        ctx.fillText(t("Görsel seç","Choose image"),x+sw/2,y+sh/2,sw*.82);
      }
      ctx.restore();
    }
    return c;
  }
  function refresh(){
    ui.reset();status.replaceChildren();
    shots.hidden=mode.value==="icon";icon.hidden=!shots.hidden;
    last.disabled=theme.value==="solid";
    const request=++ticket;
    dims.textContent=dimensions().join(" × ")+" px";
    clearTimeout(timeout);
    timeout=setTimeout(async()=>{
      try{
        const result=await render(sets[lang][index],true);
        if(request!==ticket)return;
        preview.width=result.width;preview.height=result.height;preview.getContext("2d").drawImage(result,0,0);
      } catch(e){if(request===ticket)ui.error(e);}
    },140);
  }
  async function save(all,signal){
    const isIcon=mode.value==="icon";
    const picks=all?["tr","en"].flatMap(key=>sets[key].map((s,i)=>[s,key,i])):[[sets[lang][index],lang,index]];
    ensure(isIcon||picks[0]?.[0],"Görsel seç.","Pick a screenshot.");
    if(!isIcon)checkFiles(picks.map(([s])=>s.file),20,140);
    const output=[];
    for(const [shot,key,i] of picks){
      signal.throwIfAborted();
      const c=await render(shot);
      const blob=await opaquePNG(c);
      c.width=c.height=1;
      const name=isIcon?"app-icon-1024.png":key+"-"+String(i+1).padStart(2,"0")+"-"+dimensions().join("x")+".png";
      output.push([name,blob]);
      ensure(output.reduce((n,v)=>n+v[1].size,0)<=120*1048576,"ZIP için daha az görsel seç.","Select fewer screenshots for ZIP.");
      ui.progress(output.length/picks.length);
    }
    ui.result.append(all?download(await archive(output),"App-Store.zip"):download(output[0][1],output[0][0]));
  }
  const zip=ui.action(L("TR + EN · ZIP","TR + EN · ZIP"),s=>save(true,s),true);
  const form=el("div",{className:"stack"},label(L("Çalışma","Project"),mode),shots,icon,
    label(L("Zemin","Background"),theme),grid(label(L("Başlangıç","Start"),first),label(L("Bitiş","End"),last),label(L("Yazı","Text"),ink)),status);
  form.oninput=()=>{zip.hidden=mode.value==="icon";refresh();};
  ui.fields.append(el("div",{className:"studio"},form,el("div",{className:"studio-stage stack"},preview,dims,
    ui.action(L("PNG hazırla","Export PNG"),s=>save(false,s)),zip)),
    hint("Her dil ve görselin metni ayrıdır. Tasarım ve cihaz ayarları ortaktır. Sayfadan ayrılmadan önce indir.",
    "Text is per language and screenshot. Device and layout settings are shared. Export before leaving."));
  setLang(lang);
}
// Emit truecolor PNG (type 2) without an alpha channel, including on browsers
// which write opaque canvas images as RGBA. Sub filtering keeps the archive small.
async function opaquePNG(canvas) {
  const {width:w,height:h}=canvas;
  const rgba=canvas.getContext("2d").getImageData(0,0,w,h).data;
  const raw=new Uint8Array((w*3+1)*h);
  for(let y=0,d=0,i=0;y<h;y++){
    raw[d++]=1;
    for(let x=0;x<w;x++,i+=4)for(let k=0;k<3;k++)raw[d++]=rgba[i+k]-(x?rgba[i+k-4]:0);
  }
  const word=v=>new Uint8Array([v>>>24,v>>>16,v>>>8,v]);
  const chunk=(tag,bytes)=>{
    const data=new Uint8Array(bytes.length+4);
    data.set(new TextEncoder().encode(tag));data.set(bytes,4);
    let crc=-1;
    for(const n of data){
      crc^=n;
      for(let j=0;j<8;j++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);
    }
    return [word(bytes.length),data,word(~crc)];
  };
  const {zlib}=await import("./vendor/zip.mjs");
  const zipped=await new Promise((ok,fail)=>zlib(raw,{level:5},(err,data)=>err?fail(err):ok(data)));
  return new Blob([new Uint8Array([137,80,78,71,13,10,26,10]),
    ...chunk("IHDR",new Uint8Array([...word(w),...word(h),8,2,0,0,0])),...chunk("IDAT",zipped),...chunk("IEND",new Uint8Array())],{type:"image/png"});
}
