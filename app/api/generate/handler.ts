export const runtime="nodejs";

const genres=new Set(["Pop","Trap","Arabesk","Elektronik"]);
const moods=new Set(["Enerjik","Duygusal","Eğlenceli"]);

function estimateSongLengthMs(lyrics:string){
  const words=lyrics.split(/\s+/).filter(Boolean).length;
  const seconds=Math.ceil(words/1.65+24);
  return Math.max(45000,Math.min(240000,seconds*1000));
}

export function GET(){
  return Response.json({
    local_remix:true,
    lyrics_song:Boolean(process.env.ELEVENLABS_API_KEY),
    cloud_jingle:Boolean(process.env.OPENAI_API_KEY),
    voice_conversion:Boolean(process.env.KITS_API_KEY&&process.env.KITS_VOICE_MODEL_ID),
  });
}

export async function POST(request:Request){
  try{
    const form=await request.formData();
    const candidate=form.get("audio");
    const audioFile=candidate instanceof File?candidate:null;
    const genre=String(form.get("genre")||"Pop");
    const mood=String(form.get("mood")||"Enerjik");
    const lyrics=String(form.get("lyrics")||"").trim();
    const consent=form.get("consent")==="true";
    if(!consent)return Response.json({error:"Ses kullanım hakkını onaylamalısınız."},{status:400});
    if(!lyrics&&!audioFile)return Response.json({error:"Önce bir örnek ses ekleyin."},{status:400});
    if(audioFile&&audioFile.size>8*1024*1024)return Response.json({error:"Örnek ses en fazla 8 MB olabilir."},{status:413});
    const safeGenre=genres.has(genre)?genre:"Pop",safeMood=moods.has(mood)?mood:"Enerjik";

    if(lyrics){
      if(lyrics.length>2400)return Response.json({error:"Şarkı sözleri en fazla 2400 karakter olabilir."},{status:400});
      const key=process.env.ELEVENLABS_API_KEY;
      if(!key)return Response.json({code:"SINGING_PROVIDER_REQUIRED",error:"Sözlü şarkı motorunun ElevenLabs API anahtarı henüz bağlanmamış."},{status:503});
      const musicLengthMs=estimateSongLengthMs(lyrics);
      const prompt=`Tamamen özgün Türkçe ${safeGenre} şarkısı. Hava: ${safeMood}. Net vokal, güçlü nakarat ve özgün melodi kullan; hiçbir sanatçı veya mevcut eseri taklit etme. Aşağıdaki sözleri EKSİKSİZ, AYNEN ve VERİLEN SIRAYLA söyle. Hiçbir satırı atlama, değiştirme, özetleme veya yeni söz ekleme. Bölüm başlıklarını söyleme. Şarkının süresi tüm sözlerin doğal tempoda okunmasına yetecek kadar uzun olsun.\n\nSÖZLER:\n${lyrics}`;
      const music=await fetch("https://api.elevenlabs.io/v1/music?output_format=mp3_44100_128",{method:"POST",headers:{"xi-api-key":key,"Content-Type":"application/json"},body:JSON.stringify({prompt,music_length_ms:musicLengthMs,model_id:"music_v2",force_instrumental:false,sign_with_c2pa:true})});
      if(!music.ok){const detail=await music.text();return Response.json({error:`Şarkı üretilemedi: ${detail.slice(0,300)}`},{status:music.status})}
      const audio=Buffer.from(await music.arrayBuffer()).toString("base64");
      return Response.json({audio,mimeType:"audio/mpeg",transcript:`ElevenLabs sentetik vokal · hedef süre ${Math.round(musicLengthMs/1000)} sn`,title:`${safeMood} ${safeGenre} Şarkısı`});
    }

    if(!audioFile)return Response.json({error:"Ses dosyası bulunamadı."},{status:400});
    const apiKey=process.env.OPENAI_API_KEY;
    if(!apiKey)return Response.json({error:"Yerel remiks kullanılıyor."},{status:503});
    const format=audioFile.type.includes("wav")?"wav":audioFile.type.includes("mpeg")?"mp3":"webm";
    const input=Buffer.from(await audioFile.arrayBuffer()).toString("base64");
    const response=await fetch("https://api.openai.com/v1/chat/completions",{method:"POST",headers:{Authorization:`Bearer ${apiKey}`,"Content-Type":"application/json"},body:JSON.stringify({model:"gpt-audio",modalities:["text","audio"],audio:{voice:"alloy",format:"wav"},messages:[{role:"user",content:[{type:"text",text:`Bu izinli kaydı ${safeGenre}, ${safeMood} havada özgün kısa bir jingle'a dönüştür. Sanatçı taklidi yapma.`},{type:"input_audio",input_audio:{data:input,format}}]}]})});
    const data=await response.json() as{choices?:Array<{message?:{audio?:{data?:string;transcript?:string}}}>;error?:{message?:string}};
    const generated=data.choices?.[0]?.message?.audio;
    if(!response.ok||!generated?.data)return Response.json({error:data.error?.message||"Ses üretilemedi."},{status:response.status||502});
    return Response.json({audio:generated.data,mimeType:"audio/wav",transcript:generated.transcript||"Özgün VoxClip performansı",title:`${safeMood} ${safeGenre} Klibi`});
  }catch(error){return Response.json({error:error instanceof Error?error.message:"Beklenmeyen üretim hatası."},{status:500})}
}
