import {el,L,t,label,grid,select,hint,picker,checkFiles,ensure,bitmap,encode,download,archive,base,UserError} from "./ui.js?v=2";

function pagesFor(text,count) {
  if (!text.trim()) return Array.from({length:count},(_,i)=>i);
  const pages=[];
  for (const part of text.split(",")) {
    const m=/^\s*(\d+)(?:\s*-\s*(\d+))?\s*$/.exec(part);
    const a=Number(m?.[1]), b=Number(m?.[2]||a);
    ensure(a>=1 && b>=1 && a<=count && b<=count && pages.length+Math.abs(a-b)<500,
      "Sayfa numaralarını kontrol et. En fazla 500 sayfa seç.","Check the page numbers. Select up to 500 pages.");
    const step=a<=b?1:-1;
    for (let i=a;i!==b+step;i+=step) pages.push(i-1);
  }
  return pages;
}
async function pdf(file) {
  const {PDFDocument}=await import("./vendor/pdf.mjs");
  try { return await PDFDocument.load(await file.arrayBuffer()); }
  catch { throw new UserError(t("PDF açılamadı. Şifresiz bir PDF seç.","Could not open PDF. Choose an unencrypted PDF.")); }
}
async function toPDF(doc,file,fit) {
  const img=await bitmap(file);
  const scale=Math.min(1,2700/Math.max(img.width,img.height));
  const canvas=el("canvas",{width:Math.max(1,Math.round(img.width*scale)),height:Math.max(1,Math.round(img.height*scale))});
  const ctx=canvas.getContext("2d");
  ctx.fillStyle="white";
  ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.drawImage(img,0,0,canvas.width,canvas.height);
  img.close();
  const jpg=await doc.embedJpg(await (await encode(canvas,"image/jpeg",.92)).arrayBuffer());
  const paper=fit==="original" ? [jpg.width*.75,jpg.height*.75] :
    jpg.width>jpg.height ? [841.89,595.28] : [595.28,841.89];
  const page=doc.addPage(paper);
  const {width,height}=jpg.scaleToFit(...paper);
  page.drawImage(jpg,{x:(paper[0]-width)/2,y:(paper[1]-height)/2,width,height});
}
const save=async doc=>new Blob([await doc.save()],{type:"application/pdf"});
export function mount(ui,id) {
  const photo=id==="photo-pdf", zip=id==="zip", pages=id==="pages";
  const pageList=el("input",{placeholder:"1-3, 5, 4",maxLength:2000});
  const rotate=select([[0,"0°"],[90,"90°"],[180,"180°"],[270,"270°"]]);
  const mode=select([["single","Tek PDF","One PDF"],["split","Her sayfa ayrı PDF (ZIP)","PDF per page (ZIP)"]]);
  const paper=select([["a4","A4"],["original","Görsel oranı","Fit to image"]]);
  const info=el("small",{hidden:true});
  let files=[];
  const pick=picker(zip?"":photo?"image/*":"application/pdf,.pdf",
    zip?L("Dosyalar","Files"):photo?L("Fotoğraflar","Photos"):L("PDF seç","Choose PDF"),
    async (selected,current)=>{
      files=selected;
      info.hidden=true;
      if (pages && files.length) {
        try {
          checkFiles(files,1,65);
          const count=(await pdf(files[0])).getPageCount();
          if (!current()) return;
          info.replaceChildren(L(count+" sayfa",count+" pages"));
          info.hidden=false;
        } catch(e) { if (current()) ui.error(e); }
      }
    },!pages,!pages);
  ui.fields.append(pick,info);
  if (pages) ui.fields.append(label(L("Sayfalar (boş bırakırsan tümü)","Pages (leave blank for all)"),pageList),
    grid(label(L("Döndür","Rotate"),rotate),label(L("Çıktı","Output"),mode)));
  if (photo) ui.fields.append(label(L("Sayfa boyutu","Page size"),paper));
  ui.fields.append(hint(pages?"Şifresiz PDF · 65 MB · En fazla 500 çıktı sayfası":"En fazla 60 dosya · Toplam 65 MB",
    pages?"Unencrypted PDF · 65 MB · Up to 500 output pages":"Up to 60 files · 65 MB combined"),
    ui.action(zip?L("ZIP oluştur","Create ZIP"):L("PDF hazırla","Create PDF"),async signal=>{
      checkFiles(files,60,65);
      if (zip) {
        ui.result.append(download(await archive(files.map(f=>[f.name,f]),true),"archive.zip"));
        return;
      }
      ensure(id!=="merge" || files.length>=2,"En az iki belge seç.","Choose at least two documents.");
      const {PDFDocument,degrees}=await import("./vendor/pdf.mjs");
      const doc=await PDFDocument.create();
      const parts=[];
      for (const [i,file] of files.entries()) {
        signal.throwIfAborted();
        if (photo) await toPDF(doc,file,paper.value);
        else {
          const src=await pdf(file);
          const indices=pagesFor(pageList.value,src.getPageCount());
          ensure(indices.length>0 && doc.getPageCount()+indices.length<=500,
            "En fazla 500 sayfa işlenebilir.","Process up to 500 pages.");
          if (mode.value==="split") {
            let bytes=0;
            for (const [j,index] of indices.entries()) {
              signal.throwIfAborted();
              const part=await PDFDocument.create();
              const [page]=await part.copyPages(src,[index]);
              page.setRotation(degrees((page.getRotation().angle+Number(rotate.value))%360));
              part.addPage(page);
              const blob=await save(part);
              bytes+=blob.size;
              ensure(bytes<100*1048576,"Daha az sayfa seç.","Select fewer pages.");
              parts.push(["page-"+(index+1)+".pdf",blob]);
              ui.progress((j+1)/indices.length);
            }
          } else {
            for (const page of await doc.copyPages(src,indices)) {
              page.setRotation(degrees((page.getRotation().angle+Number(rotate.value))%360));
              doc.addPage(page);
            }
          }
        }
        ui.progress((i+1)/files.length);
      }
      ui.result.append(parts.length ? download(await archive(parts),"pages.zip") :
        download(await save(doc),pages?base(files[0])+"-pages.pdf":photo?"images.pdf":"merged.pdf"));
    },!zip));
}
