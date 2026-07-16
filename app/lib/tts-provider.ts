export type TTSOptions={text:string;voice?:string;language?:string;format?:"wav";speed?:number;emotion?:number};
export type TTSResult={id:string;filename:string;audioUrl:string;duration:number;engine:string;device:string};
export interface TTSProvider{generateSpeech(options:TTSOptions):Promise<TTSResult>}
export class LocalChatterboxProvider implements TTSProvider{
 private base=process.env.LOCAL_TTS_API_URL||"http://127.0.0.1:8005";
 async generateSpeech(o:TTSOptions):Promise<TTSResult>{let r:Response;try{r=await fetch(`${this.base}/generate`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({text:o.text,voice:o.voice||process.env.LOCAL_TTS_DEFAULT_VOICE||"ilkay_hikaye",language:o.language||"tr",format:o.format||"wav",speed:o.speed||1,emotion:o.emotion??.5})})}catch{throw new Error("Yerel ses servisi çalışmıyor. start-local-voice.bat dosyasını açın.")}const d=await r.json() as Record<string,unknown>;if(!r.ok)throw new Error(String(d.detail||"Yerel ses üretilemedi."));return{id:String(d.id),filename:String(d.filename),audioUrl:`${this.base}${String(d.audio_url)}`,duration:Number(d.duration),engine:String(d.engine),device:String(d.device)}}
}
export class KitsProvider implements TTSProvider{async generateSpeech():Promise<TTSResult>{throw new Error("Kits sağlayıcısı varsayılan olarak devre dışı.")}}
export const getTTSProvider=():TTSProvider=>process.env.LOCAL_TTS_PROVIDER==="kits"?new KitsProvider():new LocalChatterboxProvider();
