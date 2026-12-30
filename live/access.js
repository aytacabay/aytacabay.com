// The owner check runs on the server for every privileged action.
export async function rpc(op,args={},token,closing=false){
  const headers={"Content-Type":"application/json",apikey:AytaConfig.supabaseKey};
  if(token)headers.Authorization="Bearer "+token;
  const res=await fetch(AytaConfig.supabaseUrl+"/rest/v1/rpc/site_live",{
    method:"POST",headers,body:JSON.stringify({op,...args}),credentials:"omit",
    cache:"no-store",referrerPolicy:"no-referrer",keepalive:closing,signal:AbortSignal.timeout(10000)
  });
  if(!res.ok)throw new Error("room "+res.status);
  return res.json();
}
export async function owner(){
  if(!AytaStore.currentSession()?.access_token)return;
  const session=await AytaStore.verifiedSession();
  if(!session)return;
  const state=await rpc("status",{},session.access_token);
  if(state.state!=="denied")return {session,state};
}

const slot=document.getElementById("live-link");
if(slot){
  const update=()=>{slot.href=new URL("../live/?lang="+I18n.lang,import.meta.url).href;};
  I18n.onChange(update);
  async function check(){
    slot.hidden=true;
    try{if(await owner()){update();slot.hidden=false;}}catch{/* Fail closed. */}
  }
  check();
  addEventListener("pageshow",e=>{if(e.persisted)check();});
}
