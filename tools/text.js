import {el,L,t,label,grid,row,select,hint,check,copy,picker,checkFiles,ensure,download,base,UserError} from "./ui.js?v=2";

export function mount(ui,id) {
  const json=id==="json", clean=id==="clean";
  const editor=el("textarea",{rows:12,spellcheck:!json,maxLength:2000000,className:json?"code":""});
  const filename=el("input",{value:json?"data":"notes",maxLength:90});
  const ext=select(json ? [["json","JSON"]] : [["txt","TXT"],["md","Markdown"]]);
  const count=el("small");
  const mode=select([["2","2 boşluk","2 spaces"],["4","4 boşluk","4 spaces"],["0","Tek satır","Minify"]]);
  const casing=select([["none","Koru","Unchanged"],["upper","BÜYÜK HARF","UPPERCASE"],["lower","küçük harf","lowercase"]]);
  const spaces=el("input",{type:"checkbox",checked:true});
  const empty=el("input",{type:"checkbox",checked:true});
  const unique=el("input",{type:"checkbox",checked:true});
  let timer;
  function stats() {
    const words=editor.value.match(/\S+/gu)?.length || 0;
    let chars=0;
    for (const char of editor.value) chars++;
    count.replaceChildren(L(words+" sözcük · "+chars+" karakter",words+" words · "+chars+" characters"));
  }
  editor.oninput=()=>{ clearTimeout(timer); timer=setTimeout(stats,220); };
  stats();
  const pick=picker(json?".json,application/json":".txt,.md,text/plain",L("Dosya aç (isteğe bağlı)","Open file (optional)"),async (list,current)=>{
    try {
      checkFiles(list,1,2);
      const value=await list[0].text();
      if (!current()) return;
      ensure(value.length<=editor.maxLength,"Metin çok uzun.","Text is too long.");
      if (editor.value && !confirm(t("Mevcut metin değiştirilsin mi?","Replace the current text?"))) return;
      editor.value=value;
      filename.value=base(list[0]).slice(0,90);
      if (!json) ext.value=/\.md$/i.test(list[0].name)?"md":"txt";
      stats();
    } catch (e) { if (current()) ui.error(e); }
  });
  const tools=el("details",{},el("summary",{},L("Dosyadan içe aktar","Import from file")),pick);
  ui.fields.append(tools,label(json?"JSON":L("Metin","Text"),editor),row(count,copy(editor)));
  if (json) ui.fields.append(label(L("Girinti","Indent"),mode));
  if (clean) ui.fields.append(label(L("Harfler","Case"),casing),
    check(L("Fazla boşlukları temizle","Normalize spaces"),spaces),
    check(L("Boş satırları sil","Remove empty lines"),empty),
    check(L("Tekrarlanan satırları sil","Remove duplicates"),unique));
  if (!json && !clean) ui.fields.append(hint("Metin otomatik kaydedilmez. Ayrılmadan önce indir.","Text is not autosaved. Download it before leaving."));
  ui.fields.append(grid(label(L("Dosya adı","File name"),filename),label(L("Biçim","Format"),ext)),
    ui.action(json?L("Doğrula ve düzenle","Validate & format"):clean?L("Temizle","Clean"):L("Dosya hazırla","Prepare file"),async()=>{
      ensure(editor.value.length,"Metin gir.","Enter some text.");
      let value=editor.value;
      if (json) {
        try {
          JSON.parse(value);
        } catch { throw new UserError(t("Geçersiz JSON. Tırnakları, parantezleri ve virgülleri kontrol et.","Invalid JSON. Check quotes, brackets and commas.")); }
        // Preserve numeric tokens beyond JS precision and keep the original input untouched.
        value=formatJSON(value,Number(mode.value));
      }
      if (clean) {
        if (casing.value==="upper") value=value.toLocaleUpperCase(I18n.lang);
        if (casing.value==="lower") value=value.toLocaleLowerCase(I18n.lang);
        let lines=value.split(/\r\n?|\n/);
        if (spaces.checked) lines=lines.map(s=>s.trim().replace(/[ \t]+/g," "));
        if (empty.checked) lines=lines.filter(s=>s.trim());
        if (unique.checked) lines=[...new Set(lines)];
        value=lines.join("\n");
      }
      if (clean||json) {
        const output=el("textarea",{value,rows:8,readOnly:true,className:json?"code":""});
        ui.result.append(label(L("Sonuç","Result"),output),copy(output));
      }
      const filenameSafe=filename.value.trim().replace(/[\\/:*?"<>|\x00-\x1f]/g,"_") || "file";
      ui.result.append(download(new Blob([value],{type:json?"application/json":"text/plain;charset=utf-8"}),filenameSafe+"."+ext.value));
    }));
}

function formatJSON(input,indent) {
  const tokens=input.match(/"(?:\\.|[^"\\])*"|[{}[\],:]|[^\s{}[\],:"]+/g);
  let result="",depth=0;
  const line=()=>indent?"\n"+" ".repeat(indent*Math.min(depth,60)):"";
  for (const [i,token] of tokens.entries()) {
    if (token==="{" || token==="[") {
      depth++;
      result+=token+(/^[}\]]$/.test(tokens[i+1])?"":line());
    } else if (token==="}" || token==="]") {
      depth--;
      result+=(/^[{[]$/.test(tokens[i-1])?"":line())+token;
    } else if (token===",") result+=","+line();
    else result+=(token===":" && indent)?": ":token;
    ensure(result.length<=8000000,"Biçimlendirilmiş çıktı çok uzun.","Formatted output is too large.");
  }
  return result;
}
