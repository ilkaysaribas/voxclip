"use client";
import {useEffect,useState} from "react";
import {compactStyleReference} from "./style-audio";
type Engine="auto"|"ace-step"|"diffrhythm"|"elevenlabs";
type Ready={ace_step:boolean;diffrhythm:boolean;elevenlabs:boolean};
type Result={audio:string;mimeType:string;title:string;transcript:string;provider?:string};
const genres=["Pop","Trap","Arabesk","Elektronik","Rock","Akustik"],moods=["Enerjik","Duygusal","Eğlenceli","Karanlık","Romantik"];
const ACE_URL="http://127.0.0.1:8001";
function sleep(ms:number){return new Promise(resolve=>window.setTimeout(resolve,ms))}
function toBase64(buffer:ArrayBuffer){const binary="",bytes=new Uint8Array(buffer);for(let i=0;i<bytes.length;i+=0x8000)binary+=String.fromCharCode(...bytes.subarray(i,i+0x8000));return btoa(binary)}
export default function StudioV2(){
 const[genre,setGenre]=useState("Pop"),[mood,setMood]=useState("Enerjik"),[lyrics,setLyrics]=useState(""),[style,setStyle]=useState(""),[vocal,setVocal]=useState("sürpriz"),[engine,setEngine]=useState<Engine>("auto"),[ref,setRef]=useState<File|null>(null),[consent,setConsent]=useState(false),[ready,setReady]=useState<Ready>({ace_step:false,diffrhythm:false,elevenlabs:false}),[stage,setStage]=useState<"setup"|"loading"|"done">("setup"),[progress,setProgress]=useState(0),[error,setError]=useState(""),[status,setStatus]=useState(""),[result,setResult]=useState<Result|null>(null);
 useEffect(()=>{
  fetch("/api/generate").then(r=>r.json()).then(d=>setReady(v=>({...v,diffrhythm:!!d.diffrhythm,elevenlabs:!!d.elevenlabs}))).catch(()=>{});
  fetch(`${ACE_URL}/health`).then(r=>r.json()).then(d=>setReady(v=>({...v,ace_step:d?.code===200&&d?.data?.status==="ok"&&d?.data?.models_initialized===true}))).catch(()=>setReady(v=>({...v,ace_step:false})));
 },[]);
 async function generateWithAce(){
  const words=lyrics.trim().split(/\s+/).length,duration=Math.max(20,Math.min(180,Math.round(words/1.7)));
  const prompt=[`${mood} Turkish ${genre}`,vocal!=="sürpriz"?`${vocal} vocal`:"expressive vocal",style||"melodic arrangement, clear lead vocal"].join(", ");
  const fields={prompt,lyrics:lyrics.trim(),thinking:false,use_format:false,use_cot_caption:false,use_cot_language:false,vocal_language:"tr",audio_format:"mp3",audio_duration:duration,bpm:genre==="Trap"?140:genre==="Arabesk"?88:112,key_scale:"C Major",time_signature:"4",inference_steps:2,batch_size:1,model:"acestep-v15-turbo",task_type:"text2music",audio_cover_strength:.2};
  let response:Response;
  if(ref){const body=new FormData();Object.entries(fields).forEach(([k,v])=>body.append(k,String(v)));body.append("reference_audio",ref);response=await fetch(`${ACE_URL}/release_task`,{method:"POST",body})}
  else response=await fetch(`${ACE_URL}/release_task`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(fields)});
  const created=await response.json() as {data?:{task_id?:string};error?:string;detail?:string};
  if(!response.ok||!created.data?.task_id)throw new Error(created.error||created.detail||"ACE-Step görevi başlatılamadı.");
  const taskId=created.data.task_id,start=Date.now();
  setStatus(`ACE-Step CPU üzerinde ${duration} saniyelik şarkıyı üretiyor. Bu birkaç dakika sürebilir…`);
  for(;;){
   await sleep(3000);
   const polled=await fetch(`${ACE_URL}/query_result`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({task_id_list:[taskId]})});
   const statusData=await polled.json() as {data?:Array<{status?:number,result?:string,progress_text?:string}>};
   const task=statusData.data?.[0];
   if(task?.status===2)throw new Error(task.progress_text||"ACE-Step üretimi başarısız oldu.");
   if(task?.status===1){
    const items=JSON.parse(task.result||"[]") as Array<{file?:string}>,file=items[0]?.file;
    if(!file)throw new Error("ACE-Step ses dosyasını döndürmedi.");
    const audioResponse=await fetch(`${ACE_URL}${file}`);
    if(!audioResponse.ok)throw new Error("Üretilen ses alınamadı.");
    return {audio:toBase64(await audioResponse.arrayBuffer()),mimeType:audioResponse.headers.get("content-type")||"audio/mpeg",title:`${mood} ${genre} Şarkısı`,transcript:`Yerel ACE-Step · ${duration} sn · ${Math.round((Date.now()-start)/1000)} sn üretim`,provider:"ACE-Step / CPU"};
   }
   const elapsed=Math.round((Date.now()-start)/1000);setStatus(`ACE-Step üretiyor · ${elapsed} saniye geçti${task?.progress_text?` · ${task.progress_text.split("|").pop()?.trim()}`:""}`);
  }
 }
 async function generate(){
  if(!lyrics.trim()){setError("Şarkı sözlerini yazın.");return}if(!consent){setError("İçerik kullanım onayını işaretleyin.");return}
  setError("");setStage("loading");setProgress(10);const timer=window.setInterval(()=>setProgress(p=>Math.min(92,p+3)),900);
  try{
   const chosen=engine==="auto"&&ready.ace_step?"ace-step":engine;
   if(chosen==="ace-step"){
    if(!ready.ace_step)throw new Error("Yerel ACE-Step çalışmıyor. start-ace-step-local.bat dosyasını açın.");
    setStatus("Yerel ACE-Step hazırlanıyor…");setResult(await generateWithAce());setProgress(100);setStage("done");return;
   }
   const form=new FormData();form.append("lyrics",lyrics.trim());form.append("genre",genre);form.append("mood",mood);form.append("style",style.trim());form.append("vocal",vocal);form.append("engine",chosen);form.append("consent","true");
   if(ref){setStatus("Tarz referansı analiz için hazırlanıyor…");form.append("styleReference",await compactStyleReference(ref))}
   setStatus("Şarkı motoru seçiliyor ve beste hazırlanıyor…");const response=await fetch("/api/generate",{method:"POST",body:form}),type=response.headers.get("content-type")||"";
   if(!type.includes("application/json"))throw new Error("Üretim sunucusu geçersiz yanıt verdi.");const data=await response.json() as Result&{error?:string};if(!response.ok)throw new Error(data.error||"Şarkı üretilemedi.");setResult(data);setProgress(100);setStage("done")
  }
  catch(e){setStage("setup");setError(e instanceof Error?e.message:"Şarkı üretilemedi.")}finally{window.clearInterval(timer)}
 }
 const source=result?`data:${result.mimeType};base64,${result.audio}`:"";
 const dot=(ok:boolean)=>ok?"● hazır":"○ kapalı";
 return <main><nav className="shell"><a className="brand" href="#top"><b>V</b> VOX<span>CLIP</span></a><a href="#motorlar">Motorlar</a></nav><section className="hero shell" id="top"><div className="eyebrow">SÖZÜN. TARZIN. ŞARKIN.</div><h1>Sözlerini<br/><i>özgün bir şarkıya</i><br/>dönüştür.</h1><p className="lead">Sözlerini yaz, tarzı tarif et; uygun motoru otomatik seçelim.</p><div className="studio">
 <div className="lyrics-box"><label htmlFor="lyrics">01 · ŞARKI SÖZLERİ</label><textarea id="lyrics" maxLength={2400} value={lyrics} onChange={e=>setLyrics(e.target.value)} placeholder={'[Kıta]\nKendi özgün sözlerinizi yazın…\n\n[Nakarat]\nTekrarlanacak bölümü belirtin…'}/><span>{lyrics.length}/2400</span></div>
 <section className="choices"><header><em>02</em><div><small>MÜZİK YÖNÜ</small><h2>Tarz ve duygu</h2></div></header><div className="genre">{genres.map((g,i)=><button key={g} className={genre===g?"on":""} onClick={()=>setGenre(g)}><b>{["♪","♬","♫","♩","♭","♯"][i]}</b>{g}<i>✓</i></button>)}</div><div className="moods">{moods.map(m=><button key={m} className={mood===m?"on":""} onClick={()=>setMood(m)}>{m}</button>)}</div></section>
 <div className="lyrics-box"><label htmlFor="style">03 · TARZ AÇIKLAMASI</label><textarea id="style" maxLength={600} value={style} onChange={e=>setStyle(e.target.value)} placeholder="Örnek: 105 BPM, akustik gitar, sıcak bas, modern pop davulları, yükselen nakarat…"/><span>{style.length}/600 · Sanatçı adı yerine müzikal özellikleri tarif edin.</span></div>
 <section className="choices"><header><em>04</em><div><small>VOKAL VE MOTOR</small><h2>Üretim ayarları</h2></div></header><div className="genre"><button className={vocal==="kadın"?"on":""} onClick={()=>setVocal("kadın")}>Kadın vokal</button><button className={vocal==="erkek"?"on":""} onClick={()=>setVocal("erkek")}>Erkek vokal</button><button className={vocal==="sürpriz"?"on":""} onClick={()=>setVocal("sürpriz")}>Sürpriz</button></div><div className="moods"><select value={engine} onChange={e=>setEngine(e.target.value as Engine)}><option value="auto">Otomatik motor</option><option value="ace-step" disabled={!ready.ace_step}>ACE-Step {!ready.ace_step?"(kapalı)":""}</option><option value="diffrhythm" disabled={!ready.diffrhythm}>DiffRhythm {!ready.diffrhythm?"(kapalı)":""}</option><option value="elevenlabs" disabled={!ready.elevenlabs}>ElevenLabs {!ready.elevenlabs?"(kapalı)":""}</option></select></div></section>
 <div className="lyrics-box"><label htmlFor="reference">05 · TARZ REFERANSI (İSTEĞE BAĞLI)</label><input id="reference" type="file" accept="audio/*" onChange={e=>{setRef(e.target.files?.[0]||null);setError("")}}/><span>{ref?`${ref.name} · ${(ref.size/1024/1024).toFixed(1)} MB`:"Size ait/lisanslı 20–45 saniyelik kesit. Orijinal dosya gönderilmeden küçültülür."}</span></div>
 {stage==="setup"&&<><label className="consent"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/><span>Girdiğim sözler ve referans için gerekli kullanım hakkına sahibim.</span></label>{error&&<p className="error">{error}</p>}<button className="generate" onClick={generate}><span>Şarkıyı oluştur</span><b>→</b></button></>}
 {stage==="loading"&&<div className="loading"><div className="disc">V</div><div><small>ÜRETİLİYOR</small><strong>{progress}%</strong><span><i style={{width:`${progress}%`}}/></span><p>{status}</p></div></div>}
 {stage==="done"&&result&&<div className="result"><div className="visual"><div className="orb"/><div className="player"><audio controls autoPlay src={source}/></div></div><footer><div><small>{result.provider||"ŞARKI MOTORU"}</small><h3>{result.title}</h3><p>{result.transcript}</p></div><div className="result-actions"><a href={source} download="voxclip.mp3">İndir</a><button onClick={()=>{setStage("setup");setResult(null);setProgress(0)}}>Yeni üretim</button></div></footer></div>}
 </div></section><section className="how shell" id="motorlar"><p>MOTOR DURUMU</p><div><article><b>01</b><h3>ACE-Step</h3><span>{dot(ready.ace_step)} · Referans ses ve açık model</span></article><article><b>02</b><h3>DiffRhythm</h3><span>{dot(ready.diffrhythm)} · Uzun şarkı alternatifi</span></article><article><b>03</b><h3>ElevenLabs</h3><span>{dot(ready.elevenlabs)} · Mevcut bulut geri dönüşü</span></article></div></section><footer className="site-footer shell"><span>VOXCLIP / 2026</span><p>Eğlence ve özgün müzik üretimi için.</p></footer></main>
}