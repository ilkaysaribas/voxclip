export const runtime="nodejs";
const genres=new Set(["Pop","Trap","Arabesk","Elektronik"]),moods=new Set(["Enerjik","Duygusal","Eğlenceli"]);
const estimate=(lyrics:string)=>Math.max(45000,Math.min(240000,Math.ceil(lyrics.split(/\s+/).filter(Boolean).length/1.65+24)*1000));
function styles(value:unknown,key=""):string[]{
  if(/lyrics?|lines?|words?|text/i.test(key))return [];
  if(typeof value==="string")return value.length<180?[value]:[];
  if(Array.isArray(value))return value.flatMap(v=>styles(v,key));
  if(value&&typeof value==="object")return Object.entries(value as Record<string,unknown>).flatMap(([k,v])=>styles(v,k));
  return [];
}
export function GET(){return Response.json({local_remix:true,lyrics_song:Boolean(process.env.ELEVENLABS_API_KEY),style_reference:true,cloud_jingle:Boolean(process.env.OPENAI_API_KEY),voice_conversion:Boolean(process.env.KITS_API_KEY&&process.env.KITS_VOICE_MODEL_ID)})}
export async function POST(request:Request){try{
  const form=await request.formData(),rawAudio=form.get("audio"),rawStyle=form.get("styleReference");
  const audio=rawAudio instanceof File?rawAudio:null,style=rawStyle instanceof File?rawStyle:null;
  const genre=String(form.get("genre")||"Pop"),mood=String(form.get("mood")||"Enerjik"),lyrics=String(form.get("lyrics")||"").trim(),consent=form.get("consent")==="true";
  if(!consent)return Response.json({error:"Ses ve referans kullanım hakkını onaylamalısınız."},{status:400});
  if(!lyrics&&!audio)return Response.json({error:"Önce bir ses ekleyin."},{status:400});
  if(audio&&audio.size>8*1024*1024)return Response.json({error:"Örnek ses en fazla 8 MB olabilir."},{status:413});
  if(style&&style.size>900*1024)return Response.json({error:"Tarz referansı hazırlanmış hâliyle 900 KB sınırını aşıyor. Daha kısa bir kesit deneyin."},{status:413});
  const safeGenre=genres.has(genre)?genre:"Pop",safeMood=moods.has(mood)?mood:"Enerjik";
  if(lyrics){
    if(lyrics.length>2400)return Response.json({error:"Şarkı sözleri en fazla 2400 karakter olabilir."},{status:400});
    const key=process.env.ELEVENLABS_API_KEY;if(!key)return Response.json({error:"Sözlü şarkı motoru bağlı değil."},{status:503});
    let guide="";
    if(style){
      const upload=new FormData();upload.append("file",style);upload.append("extract_composition_plan","music_v2");
      const inspected=await fetch("https://api.elevenlabs.io/v1/music/upload",{method:"POST",headers:{"xi-api-key":key},body:upload});
      if(!inspected.ok){const detail=await inspected.text();if(/copyright|terms of service|bad_prompt|bad_composition/i.test(detail))return Response.json({error:"Tarz referansı telif veya kullanım koşulları nedeniyle kabul edilmedi. Yalnızca size ait ya da kullanım izniniz bulunan özgün bir kesit yükleyin."},{status:400});return Response.json({error:"Tarz referansı şu anda incelenemedi. Dosyanın WAV, MP3 veya M4A ve 6 MB altında olduğunu kontrol edin."},{status:inspected.status})}
      const detail=await inspected.json() as{composition_plan?:unknown};
      const descriptors=[...new Set(styles(detail.composition_plan))].join(", ").slice(0,900);
      if(descriptors)guide=`Referansın yalnızca yüksek seviyeli tarz özelliklerinden yararlan: ${descriptors}. Referanstaki melodi, armoni dizisi, ritmik motif veya sözleri kopyalama; belirgin biçimde yeni bir beste yap. `;
    }
    const duration=estimate(lyrics);
    const prompt=`${guide}Tamamen özgün Türkçe ${safeGenre} şarkısı. Hava: ${safeMood}. Aşağıdaki sözleri eksiksiz, aynen ve verilen sırayla söyle. Satır atlama, değiştirme, özetleme veya yeni söz ekleme. Bölüm başlıklarını söyleme. Net vokal ve özgün melodi kullan; hiçbir sanatçı veya mevcut eseri taklit etme.\n\nSÖZLER:\n${lyrics}`;
    const made=await fetch("https://api.elevenlabs.io/v1/music?output_format=mp3_44100_128",{method:"POST",headers:{"xi-api-key":key,"Content-Type":"application/json"},body:JSON.stringify({prompt,music_length_ms:duration,model_id:"music_v2",force_instrumental:false,sign_with_c2pa:true})});
    if(!made.ok){const detail=await made.text();if(/copyright|terms of service|bad_prompt|policy/i.test(detail))return Response.json({error:"Bu sözler telif veya kullanım koşulları nedeniyle kabul edilmedi. Kendi yazdığınız ya da açık kullanım izniniz bulunan özgün sözlerle tekrar deneyin."},{status:400});if(made.status===429)return Response.json({error:"Şarkı motoru kullanım sınırına ulaştı. Birkaç dakika sonra tekrar deneyin."},{status:429});if(made.status===401||made.status===403)return Response.json({error:"Şarkı motoru yetkilendirmesi geçersiz veya Music izni kapalı."},{status:503});if(made.status>=500)return Response.json({error:"Şarkı motoru geçici olarak yanıt vermiyor. Birkaç dakika sonra tekrar deneyin."},{status:502});return Response.json({error:"Şarkı üretilemedi. Sözleri ve referans dosyasını kontrol edip tekrar deneyin."},{status:made.status})}
    return Response.json({audio:Buffer.from(await made.arrayBuffer()).toString("base64"),mimeType:"audio/mpeg",transcript:`ElevenLabs sentetik vokal · ${Math.round(duration/1000)} sn${style?" · izinli tarz referansı kullanıldı":""}`,title:`${safeMood} ${safeGenre} Şarkısı`});
  }
  if(!audio)return Response.json({error:"Ses dosyası bulunamadı."},{status:400});
  return Response.json({error:"Yerel remiks kullanılıyor."},{status:503});
}catch(error){return Response.json({error:error instanceof Error?error.message:"Beklenmeyen üretim hatası."},{status:500})}}
