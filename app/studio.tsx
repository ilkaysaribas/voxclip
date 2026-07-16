"use client";

import {useEffect,useRef,useState} from "react";
import {createLocalRemix} from "./local-remix";
import {compactStyleReference} from "./style-audio";

const genres=["Pop","Trap","Arabesk","Elektronik"];
const moods=["Enerjik","Duygusal","Eğlenceli"];
type Result={audio:string;audioUrl?:string;mimeType:string;transcript:string;title:string};

export default function Studio(){
  const [genre,setGenre]=useState("Pop"),[mood,setMood]=useState("Enerjik"),[lyrics,setLyrics]=useState("");
  const [audioFile,setAudioFile]=useState<File|null>(null),[styleFile,setStyleFile]=useState<File|null>(null),[recording,setRecording]=useState(false),[consent,setConsent]=useState(false);
  const [stage,setStage]=useState<"setup"|"loading"|"done">("setup"),[progress,setProgress]=useState(0),[status,setStatus]=useState(""),[error,setError]=useState(""),[result,setResult]=useState<Result|null>(null);
  const recorder=useRef<MediaRecorder|null>(null),stream=useRef<MediaStream|null>(null),chunks=useRef<Blob[]>([]);
  useEffect(()=>()=>stream.current?.getTracks().forEach(t=>t.stop()),[]);

  async function record(){
    if(recording){recorder.current?.stop();setRecording(false);return}
    setError("");
    try{
      stream.current=await navigator.mediaDevices.getUserMedia({audio:true});chunks.current=[];
      recorder.current=new MediaRecorder(stream.current);
      recorder.current.ondataavailable=e=>{if(e.data.size)chunks.current.push(e.data)};
      recorder.current.onstop=()=>{const blob=new Blob(chunks.current,{type:recorder.current?.mimeType||"audio/webm"});setAudioFile(new File([blob],"voxclip-kayit.webm",{type:blob.type}));stream.current?.getTracks().forEach(t=>t.stop())};
      recorder.current.start();setRecording(true);
    }catch{setError("Mikrofona erişilemedi. Tarayıcı iznini açabilir veya dosya yükleyebilirsiniz.")}
  }

  async function generate(){
    if(!audioFile){setError("Önce bir ses kaydı veya dosyası ekleyin.");return}
    if(!consent){setError("Ses kullanım onayını işaretlemelisiniz.");return}
    setError("");setStage("loading");setProgress(12);
    const timer=window.setInterval(()=>setProgress(p=>Math.min(p+4,88)),650);
    try{
      if(!lyrics.trim()){
        setStatus("Büyük dosya gönderilmeden cihazınızda remiks hazırlanıyor…");
        const audioUrl=await createLocalRemix(audioFile,genre,mood);setProgress(100);
        setResult({audio:"",audioUrl,mimeType:"audio/wav",transcript:"Sesiniz seçtiğiniz tarza özel beat ve stüdyo efektleriyle cihazınızda işlendi.",title:`${mood} ${genre} Remiksi`});
        window.setTimeout(()=>setStage("done"),300);return;
      }
      if(styleFile&&styleFile.size>6*1024*1024)throw new Error("Tarz referansı en fazla 6 MB olabilir. 20–45 saniyelik bir kesit yükleyin.");
      const form=new FormData();if(styleFile){setStatus("Tarz referansı güvenli analiz boyutuna hazırlanıyor…");form.append("styleReference",await compactStyleReference(styleFile))}form.append("genre",genre);form.append("mood",mood);form.append("lyrics",lyrics.trim());form.append("consent","true");
      setStatus("Yapay zekâ özgün şarkınızı besteliyor…");
      const response=await fetch("/api/generate",{method:"POST",body:form});
      const contentType=response.headers.get("content-type")||"";
      if(!contentType.includes("application/json"))throw new Error(response.status===413?"Gönderi sınırı aşıldı; sayfayı yenileyip tekrar deneyin.":"Sunucu geçersiz yanıt verdi.");
      const data=await response.json() as Result&{error?:string};
      if(!response.ok)throw new Error(data.error||"Üretim tamamlanamadı.");
      setProgress(100);setStatus("Şarkınız hazır!");setResult(data);window.setTimeout(()=>setStage("done"),300);
    }catch(reason){setStage("setup");setError(reason instanceof Error?reason.message:"Üretim tamamlanamadı.")}
    finally{window.clearInterval(timer)}
  }
  const audioSrc=result?(result.audioUrl||`data:${result.mimeType};base64,${result.audio}`):"";

  return <main><nav className="shell"><a className="brand" href="#top"><b>V</b> VOX<span>CLIP</span></a><a href="#nasil">Nasıl çalışır?</a></nav>
    <section className="hero shell" id="top"><div className="eyebrow">SESİN. TARZIN. KLİBİN.</div><h1>Sesini bir<br/><i>müzik klibine</i><br/>dönüştür.</h1><p className="lead">Ses kaydını ekle, şarkı sözlerini yaz ve tarzını seç.</p>
      <div className="studio"><header><em>01</em><div><small>İLK ADIM</small><h2>Sesini ekle</h2></div><span>MP3 · WAV · M4A · WEBM</span></header>
        <div className={`voice ${recording?"live":""} ${audioFile?"ready":""}`}><div className="wave">{Array.from({length:32}).map((_,i)=><i key={i} style={{height:12+(i*17)%44}}/>)}</div><div className="actions"><label>Ses dosyası yükle<input type="file" accept="audio/*" onChange={e=>{setAudioFile(e.target.files?.[0]||null);setError("")}}/></label><button onClick={record}><b/> {recording?"Kaydı bitir":"Şimdi kaydet"}</button></div><p>{recording?"Sizi dinliyoruz…":audioFile?`${audioFile.name} · ${(audioFile.size/1024/1024).toFixed(1)} MB`:"En iyi sonuç için 10–30 saniye öneriyoruz"}</p></div>
        <section className="choices"><header><em>02</em><div><small>ŞİMDİ SEN SEÇ</small><h2>Tarzını belirle</h2></div></header><div className="genre">{genres.map((g,i)=><button key={g} className={genre===g?"on":""} onClick={()=>setGenre(g)}><b>{["♪","♬","♫","♩"][i]}</b>{g}<i>✓</i></button>)}</div><div className="moods">{moods.map(m=><button key={m} className={mood===m?"on":""} onClick={()=>setMood(m)}>{m}</button>)}</div></section>
        <div className="lyrics-box"><label htmlFor="lyrics">03 · ŞARKI SÖZLERİN</label><textarea id="lyrics" maxLength={2400} value={lyrics} onChange={e=>setLyrics(e.target.value)} placeholder={'[Kıta]\nGeceye bir ışık bırak…\n\n[Nakarat]\nBu bizim şarkımız…'}/><span>{lyrics.length}/2400 · Söz yazarsanız özgün şarkı, boş bırakırsanız cihazınızda remiks yapılır.</span></div>
        <div className="lyrics-box"><label htmlFor="styleReference">04 · TARZ REFERANSI (İSTEĞE BAĞLI)</label><input id="styleReference" type="file" accept="audio/wav,audio/mpeg,audio/mp4,audio/x-m4a" onChange={e=>{setStyleFile(e.target.files?.[0]||null);setError("")}}/><span>{styleFile?`${styleFile.name} · ${(styleFile.size/1024/1024).toFixed(1)} MB`:"Kullanım hakkınız bulunan 20–45 saniyelik, en fazla 6 MB bir kesit yükleyin."}</span></div>
        {stage==="setup"&&<><label className="consent"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/><span>Ses, şarkı sözleri ve tarz referansı bana ait veya kullanım iznim var; özgün bir AI performansı oluşturulmasını kabul ediyorum.</span></label>{error&&<p className="error" role="alert">{error}</p>}<button className="generate" onClick={generate}><span>Gerçek klibimi oluştur</span><b>→</b></button></>}
        {stage==="loading"&&<div className="loading"><div className="disc">V</div><div><small>KLİBİN HAZIRLANIYOR</small><strong>{progress}%</strong><span><i style={{width:`${progress}%`}}/></span><p>{status}</p></div></div>}
        {stage==="done"&&result&&<div className="result"><div className="visual"><div className="orb"/><div className="bars">{Array.from({length:18}).map((_,i)=><i key={i} style={{height:24+(i*23)%80}}/>)}</div><span>{genre} · {mood}</span><div className="player"><audio controls autoPlay src={audioSrc}/></div></div><footer><div><small>İŞTE SENİN KLİBİN</small><h3>{result.title}</h3><p>{result.transcript}</p></div><div className="result-actions"><a href={audioSrc} download="voxclip.wav">İndir</a><button onClick={()=>{setStage("setup");setResult(null);setProgress(0)}}>Yeniden yap</button></div></footer></div>}
      </div></section>
    <section className="how shell" id="nasil"><p>ÜÇ ADIM. GERÇEK ÜRETİM.</p><div>{[["01","Sesini bırak","Kısa bir kayıt veya ses dosyası ekle."],["02","Tarzını ve sözlerini seç","Özgün şarkını ya da cihaz içi remiksini oluştur."],["03","Dinle ve indir","Sonucu dinle ve ses dosyasını indir."]].map(x=><article key={x[0]}><b>{x[0]}</b><h3>{x[1]}</h3><span>{x[2]}</span></article>)}</div></section>
    <footer className="site-footer shell"><span>VOXCLIP / 2026</span><p>Yalnızca izinli sesler. Sanatçı taklidi yapılmaz.</p></footer></main>;
}
