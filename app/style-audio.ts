function wavBlob(samples:Float32Array,sampleRate:number){
  const buffer=new ArrayBuffer(44+samples.length*2),view=new DataView(buffer);
  const text=(at:number,value:string)=>{for(let i=0;i<value.length;i++)view.setUint8(at+i,value.charCodeAt(i))};
  text(0,"RIFF");view.setUint32(4,36+samples.length*2,true);text(8,"WAVE");text(12,"fmt ");view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,1,true);view.setUint32(24,sampleRate,true);view.setUint32(28,sampleRate*2,true);view.setUint16(32,2,true);view.setUint16(34,16,true);text(36,"data");view.setUint32(40,samples.length*2,true);
  for(let i=0;i<samples.length;i++){const value=Math.max(-1,Math.min(1,samples[i]));view.setInt16(44+i*2,value<0?value*32768:value*32767,true)}
  return new Blob([buffer],{type:"audio/wav"});
}
export async function compactStyleReference(file:File){
  const context=new AudioContext();
  try{
    const decoded=await context.decodeAudioData(await file.arrayBuffer()),sampleRate=12000,duration=Math.min(30,decoded.duration),frames=Math.max(1,Math.floor(duration*sampleRate));
    const offline=new OfflineAudioContext(1,frames,sampleRate),source=offline.createBufferSource();source.buffer=decoded;source.connect(offline.destination);source.start(0,0,duration);
    const rendered=await offline.startRendering(),blob=wavBlob(rendered.getChannelData(0),sampleRate);
    return new File([blob],"tarz-referansi-analiz.wav",{type:"audio/wav"});
  }catch{throw new Error("Tarz referansı hazırlanamadı. WAV veya MP3 biçiminde 20–45 saniyelik başka bir kesit deneyin.")}
  finally{await context.close()}
}
