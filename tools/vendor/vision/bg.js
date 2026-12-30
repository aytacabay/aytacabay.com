// U²-Net small. Run the WASM session in a dedicated worker and return only the alpha mask.
importScripts("ort.wasm.min.js");
ort.env.wasm.numThreads=1;
ort.env.wasm.simd=false;
ort.env.wasm.wasmPaths=new URL("./",self.location).href;
self.onmessage=async({data})=>{
  try {
    const n=320*320;
    const values=new Float32Array(3*n);
    const mean=[.485,.456,.406],std=[.229,.224,.225];
    for(let i=0;i<n;i++) for(let c=0;c<3;c++)
      values[c*n+i]=(data[4*i+c]/255-mean[c])/std[c];
    const session=await ort.InferenceSession.create("u2netp.onnx",{executionProviders:["wasm"]});
    const result=await session.run({[session.inputNames[0]]:new ort.Tensor("float32",values,[1,3,320,320])});
    const raw=result[session.outputNames[0]].data;
    let lo=1,hi=0;
    for(const v of raw){ lo=Math.min(v,lo); hi=Math.max(v,hi); }
    const alpha=new Uint8ClampedArray(n);
    for(let i=0;i<n;i++) alpha[i]=(raw[i]-lo)*255/Math.max(.00001,hi-lo);
    self.postMessage({alpha},[alpha.buffer]);
  } catch(e) { self.postMessage({error:String(e)}); }
};
