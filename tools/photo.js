import K from "./vendor/canvas.mjs";
import {el,L,t,label,button,row,grid,select,number,picker,checkFiles,encode,download,bitmap,ensure,hint} from "./ui.js?v=2";

export function mount(ui) {
  const box=el("div",{className:"photo-stage transparency"});
  const stage=new K.Stage({container:box,width:300,height:180});
  const layer=new K.Layer(),art=new K.Group(),handles=new K.Transformer({padding:3,rotateAnchorOffset:26,
    anchorSize:13,anchorCornerRadius:4,borderStroke:"#7756e6",anchorStroke:"#513d9d",ignoreStroke:true});
  stage.add(layer);layer.add(art,handles);
  let w=1200,h=800,scale=1,selected=null,base,original,stroke,history=[],future=[];
  const imagePool=new Set();
  const color=el("input",{type:"color",value:"#ffce36"});
  const opacity=el("input",{type:"range",min:5,max:100,value:100});
  const size=number(16,1,120);
  const title=el("input",{maxLength:200,placeholder:t("Başlık ekle","Add a headline")});
  const tool=select([["select","Taşı / boyutlandır","Move / resize"],["pencil","Fırça","Brush"],["pen","Fosforlu kalem","Highlighter"]]);
  const filter=select([["normal","Doğal","Natural"],["gray","Siyah beyaz","Monochrome"],["sepia","Sepya","Sepia"],["invert","Negatif","Negative"]]);
  const light=el("input",{type:"range",min:-70,max:70,value:0});
  const contrast=el("input",{type:"range",min:-60,max:60,value:0});
  const layers=select([]);
  const undo=button(L("↶ Geri","↶ Undo"),()=>step(history,future));
  const redo=button(L("↷ İleri","↷ Redo"),()=>step(future,history));
  function adapt(){
    scale=Math.min(1,box.clientWidth/w,625/h);
    if(!scale)return;
    stage.size({width:w*scale,height:h*scale});art.scale({x:scale,y:scale});
    handles.forceUpdate();layer.batchDraw();
  }
  new ResizeObserver(adapt).observe(box);
  function selectNode(n){
    selected=n===base?null:n;
    handles.nodes(selected?[selected]:[]);
    if(selected){
      opacity.value=Math.round(selected.opacity()*100);
      if(selected instanceof K.Text)title.value=selected.text();
    }
    layers.replaceChildren(...art.getChildren().map((node,i)=>new Option((i+1)+" · "+node.name(),i)));
    layers.selectedIndex=Math.max(0,art.getChildren().indexOf(selected));
    undo.disabled=!history.length;redo.disabled=!future.length;
  }
  layers.onchange=()=>selectNode(art.getChildren()[layers.selectedIndex]);
  function snapshot(){return {nodes:art.getChildren().slice(1).map(o=>o.clone()),values:[filter.value,light.value,contrast.value]};}
  function remember(){
    history.push(snapshot());if(history.length>18)history.shift();future=[];
    undo.disabled=false;redo.disabled=true;ui.reset();
  }
  function step(stack,other){
    if(!stack.length)return;
    other.push(snapshot());
    const state=stack.pop();
    selectNode(null);
    art.getChildren().slice(1).forEach(n=>n.destroy());
    state.nodes.forEach(n=>art.add(n));
    [filter.value,light.value,contrast.value]=state.values;
    effects();selectNode(null);ui.reset();
  }
  const filters=()=>({normal:[],gray:[K.Filters.Grayscale],sepia:[K.Filters.Sepia],invert:[K.Filters.Invert]})[filter.value];
  function effects(){
    if(!original)return;
    const active=filters();
    if(+light.value)active.push(K.Filters.Brighten);
    if(+contrast.value)active.push(K.Filters.Contrast);
    if(active.length&&!base.isCached())base.cache({pixelRatio:1});
    base.brightness(+light.value/100);base.contrast(+contrast.value);
    base.filters(active);
    if(!active.length)base.clearCache();
    layer.batchDraw();
  }
  let previous=["normal","0","0"];
  for(const field of [filter,light,contrast]){
    field.oninput=effects;
    field.onchange=()=>{remember();history.at(-1).values=previous;previous=[filter.value,light.value,contrast.value];};
  }
  function reset(img) {
    for(const entry of imagePool)entry.close();
    imagePool.clear();if(img)imagePool.add(img);
    original=img;
    art.destroyChildren();history=[];future=[];
    filter.value="normal";light.value=contrast.value=0;previous=["normal","0","0"];
    const ratio=img?Math.min(1,2400/Math.max(img.width,img.height)):1;
    w=img?Math.round(img.width*ratio):1200;h=img?Math.round(img.height*ratio):800;
    base=img?new K.Image({image:img,width:w,height:h}):new K.Rect({width:w,height:h,fill:"#f1ede4"});
    base.name(t("Zemin","Background"));
    art.add(base);selectNode(null);adapt();
  }
  function add(node){
    remember();art.add(node);tool.value="select";art.listening(true);selectNode(node);
  }
  async function load(list,valid,extra) {
    try {
      checkFiles(list,1,30);
      const img=await bitmap(list[0]);
      if(!valid()){img.close();return;}
      if(extra){
        ensure(imagePool.size<10,"En fazla 10 görsel.","Use up to 10 images.");
        imagePool.add(img);
        const ratio=Math.min(w/img.width,h/img.height)*.48;
        add(new K.Image({image:img,name:t("Görsel","Image"),x:w*.25,y:h*.25,width:img.width*ratio,height:img.height*ratio,draggable:true}));
      } else reset(img);
    } catch(e){ui.error(e);}
  }
  const basePicker=picker("image/*,.heic",L("Fotoğraf aç","Open photo"),(l,v)=>load(l,v,false));
  const optional=el("details",{},el("summary",{},L("Görsel katmanı ekle","Add an image layer")),
    picker("image/*,.heic",L("Katman seç","Choose layer"),(l,v)=>load(l,v,true)));
  const at=()=>({x:w*.32,y:h*.32,draggable:true,fill:color.value,opacity:+opacity.value/100});
  function putText(){
    if(!title.value.trim())return title.focus();
    if(selected instanceof K.Text){remember();selected.text(title.value);return;}
    add(new K.Text({...at(),text:title.value,fontSize:Math.min(w,h)*.095,fontStyle:"bold",fontFamily:"Manrope",name:t("Yazı","Text")}));
  }
  const actions=row(button(L("Yazı ekle / güncelle","Add / update text"),putText),
    button("▭",()=>add(new K.Rect({...at(),width:w*.3,height:h*.18,name:t("Dikdörtgen","Rectangle")}))),
    button("○",()=>add(new K.Circle({...at(),radius:Math.min(w,h)*.13,name:t("Daire","Circle")}))),
    button("↗",()=>add(new K.Arrow({...at(),points:[0,h*.25,w*.23,0],stroke:color.value,strokeWidth:w*.009,pointerLength:w*.04,pointerWidth:w*.04,name:t("Ok","Arrow")}))));
  function modify(work){ if(!selected)return;remember();work();selectNode(selected); }
  const ordering=row(undo,redo,button(L("Öne","Forward"),()=>modify(()=>selected.moveUp())),
    button(L("Arkaya","Back"),()=>{if(selected?.zIndex()>1)modify(()=>selected.moveDown());}),
    button(L("Kopyala","Duplicate"),()=>{if(selected)add(selected.clone({x:selected.x()+w*.04,y:selected.y()+h*.04}));}),
    button(L("Sil","Delete"),()=>modify(()=>{selected.destroy();selected=null;})));
  color.onchange=()=>modify(()=>{
    if(selected instanceof K.Line)selected.stroke(color.value);
    if(!(selected instanceof K.Image))selected.fill(color.value);
  });
  opacity.onchange=()=>modify(()=>selected.opacity(+opacity.value/100));
  tool.onchange=()=>{selectNode(null);art.listening(tool.value==="select");};
  const point=()=>{const p=stage.getPointerPosition();return [p.x/scale,p.y/scale];};
  stage.on("pointerdown",e=>{
    if(ui.fields.disabled)return;
    if(tool.value==="select"){
      if(e.target.getParent()===art)selectNode(e.target);
      else if(e.target===stage)selectNode(null);
      return;
    }
    remember();
    stroke=new K.Line({name:t("Çizgi","Stroke"),points:point(),stroke:color.value,strokeWidth:+size.value,
      opacity:tool.value==="pen"?.42:+opacity.value/100,lineCap:"round",lineJoin:"round",draggable:true});
    art.add(stroke);
  });
  stage.on("pointermove",()=>{if(stroke)stroke.points(stroke.points().concat(point()));});
  stage.on("pointerup pointercancel pointerleave",()=>{if(stroke){stroke=null;selectNode(null);}});
  stage.on("dragstart",remember);
  handles.on("transformstart",remember);
  const format=select([["png","PNG"],["jpeg","JPEG"]]);
  ui.fields.append(basePicker,optional,grid(label(L("Araç","Tool"),tool),label(L("Renk","Color"),color),
    label(L("Fırça (px)","Brush (px)"),size),label(L("Opaklık","Opacity"),opacity)),row(title),actions,box,
    hint("Katmanları sürükle, tutamaçlarla çevir ve ölçekle. En uzun kenar 2400 px.",
      "Drag layers and use handles to scale or rotate. Longest side up to 2400 px."),
    label(L("Katman","Layer"),layers),ordering,
    grid(label(L("Efekt","Effect"),filter),label(L("Işık","Brightness"),light),label(L("Kontrast","Contrast"),contrast),label(L("Biçim","Format"),format)),
    ui.action(L("Dışa aktar","Export"),async()=>{
      selectNode(null);
      const canvas=stage.toCanvas({pixelRatio:1/scale});
      const blob=await encode(canvas,"image/"+format.value,.95);
      ui.result.append(download(blob,"studio."+(format.value==="png"?"png":"jpg")));
    }));
  actions.classList.add("toolbar");ordering.classList.add("toolbar");reset();
}
