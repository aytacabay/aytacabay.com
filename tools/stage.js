import {button,L} from "./ui.js?v=2";
export function expand(panel){
  const toggle=button("",async()=>{
    if(panel.classList.contains("expanded")){
      if(document.fullscreenElement===panel)await document.exitFullscreen().catch(()=>{});
      close();return;
    }
    panel.classList.add("expanded");
    document.body.classList.add("cinema");
    toggle.replaceChildren(L("× Küçült","× Exit"));
    try{await panel.requestFullscreen();}catch{/* CSS fallback for mobile browsers */}
  });
  function close(){
    panel.classList.remove("expanded");
    document.body.classList.remove("cinema");
    toggle.replaceChildren(L("⛶ Tam ekran","⛶ Full screen"));
  }
  document.addEventListener("fullscreenchange",()=>{if(!document.fullscreenElement)close();});
  addEventListener("keydown",e=>{if(e.key==="Escape" && !document.fullscreenElement)close();});
  addEventListener("pagehide",close);
  close();return toggle;
}
