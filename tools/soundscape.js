// The original five recordings are supplemented with locally synthesized textures.
export const sounds=[
  ["rain","Yağmur","Rain"],["thunder","Gök gürültüsü","Thunder"],
  ["rumble","Uzak gök gürültüsü","Distant thunder"],["wind","Rüzgâr","Wind"],
  ["sea","Dalgalar","Waves"],["brook","Dere","Stream"],
  ["birds","Kuşlar","Birds"],["crickets","Cırcır böcekleri","Crickets"],
  ["fire","Şömine","Fireplace"],["cafe","Kafe","Café"],
  ["fan","Vantilatör","Fan"],["train","Tren","Train"],
  ["white","Beyaz gürültü","White noise"],["pink","Pembe gürültü","Pink noise"],
  ["brown","Kahverengi gürültü","Brown noise"]
];
const recordings=new Set(["rain","thunder","birds","fire","cafe"]);
const tau=Math.PI*2;
function texture(ctx,id) {
  const rate=22050, duration=id==="rumble"?24:8;
  const buffer=ctx.createBuffer(1,rate*duration,rate);
  const samples=buffer.getChannelData(0);
  let bass=0,mid=0,high=0,deep=0;
  for(let i=0;i<samples.length;i++){
    const t=i/rate, n=Math.random()*2-1;
    deep+=.006*(n-deep);bass+=.035*(n-bass);mid+=.14*(n-mid);high+=.45*(n-high);
    let v=0;
    switch(id) {
      case "white": v=n*.066; break;
      case "pink": v=.38*deep+.12*bass+.06*mid+.03*n;break;
      case "brown": v=.95*deep;break;
      case "wind": v=(mid-bass)*(.23+.12*Math.sin(t*tau/8)+.06*Math.sin(t*tau/2));break;
      case "sea": v=(.34*bass+.08*high+.028*n)*(.66+.33*Math.sin(t*tau/8)+.12*Math.sin(t*tau/4));break;
      case "brook": v=.12*(high-bass)+.02*Math.sin(t*3900+12*Math.sin(t*29))*Math.pow(Math.max(0,Math.sin(t*14)),12);break;
      case "fan": v=.22*mid+.028*Math.sin(tau*t*98)+.011*Math.sin(tau*t*196);break;
      case "train": {
        const beat=t%.8;
        v=.4*bass+.021*Math.sin(tau*t*62)*Math.sin(t*3)+mid*.51*(Math.exp(-beat*34)+(beat>.16?Math.exp(-34*(beat-.16)):0));
        break;
      }
      case "crickets": {
        const pulse=Math.max(0,Math.sin(t*113))**2;
        v=.075*pulse*Math.sin(tau*(3300*t+3*Math.sin(20*t)))*Math.max(0,Math.sin(4*t))
          +.025*Math.sin(tau*2840*t)*Math.max(0,Math.sin(t*86))**4*Math.max(0,Math.cos(t*2.4));break;
      }
      case "rumble": {
        const a=t<13?t:t-13;
        const swell=Math.min(1,a*5)*Math.exp(-a*.39)*(.86+.22*Math.sin(a*4)+.12*Math.sin(a*14));
        v=(2.4*deep+.45*bass+.066*Math.sin(tau*(59*a-1.5*a*a)))*swell;break;
      }
    }
    samples[i]=v;
  }
  // Crossfade a short tail into the start to avoid a click at each wrap.
  const overlap=Math.floor(rate*.06), end=samples.length-overlap;
  for(let i=0;i<overlap;i++)samples[i]=samples[i]*(i/overlap)+samples[end+i]*(1-i/overlap);
  return buffer;
}

export function mixer(report) {
  let ctx,master,playing=false,version=0,fade,levels={},volume=80;
  const pending=new Map(),channels=new Map();
  function level(id){
    const boost=id==="thunder"?1.45:id==="fire"||id==="birds"?1.35:1;
    return levels[id]*boost/100;
  }
  async function load(id) {
    if(pending.has(id))return pending.get(id);
    const request=(async()=>{
      let buffer;
      if(recordings.has(id)){
        const res=await fetch(new URL("./ambience/"+id+".mp3",import.meta.url));
        if(!res.ok)throw Error();
        buffer=await ctx.decodeAudioData(await res.arrayBuffer());
      } else buffer=texture(ctx,id);
      return buffer;
    })();
    pending.set(id,request);
    try{return await request;}finally{pending.delete(id);}
  }
  async function attach(id) {
    const buffer=await load(id);
    if(!playing || !levels[id] || channels.has(id))return;
    const source=ctx.createBufferSource(),gain=ctx.createGain();
    source.buffer=buffer; source.loop=true;
    if(!recordings.has(id))source.loopEnd=buffer.duration-.06;
    gain.gain.value=0;
    source.connect(gain).connect(master); source.start();
    channels.set(id,{source,gain});
    gain.gain.setTargetAtTime(level(id),ctx.currentTime,.12);
  }
  async function sync(values,amount) {
    levels=values;volume=amount;
    if(!playing)return;
    const ticket=++version;
    master.gain.setTargetAtTime(volume/100,ctx.currentTime,.1);
    const missing=[];
    for(const [id] of sounds){
      const track=channels.get(id);
      if(track) {
        track.gain.gain.setTargetAtTime(level(id),ctx.currentTime,.055);
        if(!levels[id]){
          track.source.stop(ctx.currentTime+.32);
          channels.delete(id);
        }
      } else if(levels[id])missing.push(attach(id));
    }
    if(missing.length)report("loading");
    const results=await Promise.allSettled(missing);
    if(ticket!==version)return;
    const failed=results.some(r=>r.status==="rejected");
    if(failed && !channels.size)report("unavailable");
    else report(failed?"error":channels.size && amount?"":"silent");
  }
  function stop(){
    ++version; playing=false;
    if(!master)return;
    master.gain.setTargetAtTime(0,ctx.currentTime,.06);
    clearTimeout(fade);
    fade=setTimeout(()=>{if(!playing)ctx.suspend().catch(()=>{});},340);
  }
  async function play(){
    const ticket=++version;
    clearTimeout(fade);
    if(!ctx){
      ctx=new AudioContext();
      master=ctx.createGain(); master.gain.value=0;
      const limiter=ctx.createDynamicsCompressor();
      limiter.threshold.value=-9;limiter.knee.value=5;limiter.ratio.value=14;
      master.connect(limiter).connect(ctx.destination);
    }
    await ctx.resume();
    if(ticket!==version)return;
    playing=true; await sync(levels,volume);
  }
  function dispose(){
    ++version;playing=false;clearTimeout(fade);
    for(const {source} of channels.values())source.stop();
    channels.clear();
    if(ctx&&ctx.state!=="closed")ctx.close().catch(()=>{});
  }
  return {play,stop,sync,dispose};
}
