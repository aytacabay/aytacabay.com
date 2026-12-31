import {el,L,button,row} from "../tools/ui.js?v=2";
import {mixer,sounds} from "../tools/soundscape.js?v=4";

const presets=[
  ["Fırtına","Storm",{rain:58,thunder:70,rumble:40,wind:25}],
  ["Sahil","Seaside",{sea:68,wind:18,birds:22}],
  ["Yağmurlu kafe","Rainy café",{cafe:50,rain:45}],
  ["Orman kampı","Forest camp",{fire:66,crickets:18,brook:29,wind:14}]
];
const hints={
  loading:["Sesler hazırlanıyor…","Loading sounds…"],
  silent:["Dinlemek için bir sesin düzeyini yükselt.","Turn up a sound to listen."],
  error:["Bazı sesler yüklenemedi.","Some sounds were unavailable."],
  unavailable:["Ses açılamadı. Tekrar dene.","Could not play audio. Try again."]
};
const slider=value=>el("input",{type:"range",min:0,max:100,step:1,value});
const validLevel=n=>Number.isInteger(n)&&n>=0&&n<=100;

export function startSounds(panel,host,send,next,notify){
  const status=el("small",{role:"status"}),master=slider(35),masterValue=el("output");
  const listen=button("",()=>setListening(!listening),true);
  const levels=Object.fromEntries(sounds.map(([id])=>[id,0]));
  const grid=el("div",{className:"mix-grid"}),quick=row();
  const channels=new Map(),pending=new Map();
  let listening=false,closed=false,timer,clock=0,attempt=0;
  const audio=mixer(report);
  function report(state){
    if(closed)return;
    if(state==="unavailable")setListening(false);
    status.replaceChildren(...(hints[state]?[L(...hints[state])]:[]));
  }
  function controls(){
    listen.replaceChildren(listening?L("Kendim için durdur","Mute for me"):L("Dinle","Listen"));
    listen.setAttribute("aria-pressed",listening);
    listen.disabled=!listening&&!Object.values(levels).some(Boolean);
    masterValue.textContent=master.value+"%";
  }
  async function setListening(on){
    const token=++attempt;
    listening=on;controls();report("");
    if(!on){audio.stop();return;}
    try{await audio.play();}
    catch{if(token===attempt)report("unavailable");}
  }
  function render(){
    controls();
    audio.sync(levels,+master.value);
  }
  // Independent versions preserve concurrent edits to different sounds.
  // For simultaneous edits of one slider the host wins a tie on both devices.
  function apply(id,value,version){
    const ch=channels.get(id);
    if(!ch||!validLevel(value)||version<=ch.version)return false;
    ch.version=version;
    levels[id]=value;
    if(value)ch.last=value;
    ch.range.value=value;ch.output.textContent=value+"%";
    ch.toggle.setAttribute("aria-pressed",value>0);
    return true;
  }
  function flush(){
    clearTimeout(timer);timer=null;
    if(!pending.size||closed)return;
    if(send("mix",[...pending.values()]))pending.clear();
    else timer=setTimeout(flush,250);
  }
  function edit(patch,instant=false,start=false){
    const version=2*(++clock)+Number(host);
    for(const [id,value] of Object.entries(patch)){
      if(apply(id,value,version))pending.set(id,[id,value,version]);
    }
    render();
    if(instant)flush();
    else if(!timer)timer=setTimeout(flush,75);
    if(start&&!listening)setListening(true);
  }
  next.mix=updates=>{
    if(!Array.isArray(updates)||updates.length>channels.size)return;
    let changed=false;
    for(const update of updates){
      if(!Array.isArray(update)||update.length!==3)continue;
      const [id,value,version]=update;
      if(!Number.isSafeInteger(version)||version<2||version>2**48||version%2===Number(host))continue;
      if(apply(id,value,version)){
        clock=Math.max(clock,Math.floor(version/2));pending.delete(id);changed=true;
      }
    }
    if(changed){render();notify();}
  };
  function preset(values){
    const patch=Object.fromEntries(sounds.map(([id])=>[id,values[id]||0]));
    edit(patch,true,Object.values(patch).some(Boolean));
  }
  for(const [tr,en,values] of presets)quick.append(button(L(tr,en),()=>preset(values)));
  for(const [id,tr,en] of sounds){
    const range=slider(0),output=el("output",{},"0%");
    const toggle=button(L(tr,en),()=>{
      const value=levels[id]?0:channels.get(id).last;
      edit({[id]:value},true,value>0);
    });
    toggle.id="mix-"+id;
    range.setAttribute("aria-labelledby",toggle.id);toggle.setAttribute("aria-pressed","false");
    channels.set(id,{toggle,range,output,version:0,last:45});
    range.oninput=()=>edit({[id]:+range.value});
    range.onchange=flush;
    grid.append(el("div",{className:"mix-channel"},toggle,output,range));
  }
  master.oninput=render;
  panel.append(el("h2",{},L("Ortak ses karışımı","Shared sound mix")),
    el("p",{},L("Bir sese dokun veya hazır bir karışım seç. Sesleri ikiniz de ayarlayabilirsiniz. Dinlemeyi herkes kendi cihazında açar.",
      "Tap a sound or choose a mix. Both of you can adjust the tracks. Each person starts listening on their own device.")),
    row(listen,button(L("Tüm sesleri sıfırla","Reset shared mix"),()=>preset({}))),
    el("label",{className:"mix-volume"},L("Kendi ses düzeyin","Your volume"),master,masterValue),
    status,quick,grid);
  render();
  return ()=>{closed=true;clearTimeout(timer);audio.dispose();};
}
