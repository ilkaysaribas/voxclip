export {runtime} from "./handler-v2";
export async function GET(){return Response.json({ace_step:Boolean(process.env.ACE_STEP_API_URL),diffrhythm:Boolean(process.env.DIFFRHYTHM_API_URL),elevenlabs:Boolean(process.env.ELEVENLABS_API_KEY)})}
export async function POST(request:Request){
 const form=await request.formData(),requested=String(form.get("engine")||"auto");
 const available=requested==="auto"?(process.env.ACE_STEP_API_URL?"ace-step":process.env.DIFFRHYTHM_API_URL?"diffrhythm":"elevenlabs"):requested;
 if((available==="ace-step"&&!process.env.ACE_STEP_API_URL)||(available==="diffrhythm"&&!process.env.DIFFRHYTHM_API_URL))return Response.json({error:`${available} motoru henüz bulut sunucusuna bağlanmadı.`},{status:503});
 if(available==="elevenlabs"){const {POST}=await import("./handler-v2");return POST(new Request(request.url,{method:"POST",body:form}))}
 const endpoint=available==="ace-step"?process.env.ACE_STEP_API_URL!:process.env.DIFFRHYTHM_API_URL!,token=available==="ace-step"?process.env.ACE_STEP_API_TOKEN:process.env.DIFFRHYTHM_API_TOKEN;
 const response=await fetch(endpoint,{method:"POST",headers:token?{Authorization:`Bearer ${token}`}:{},body:form});
 const type=response.headers.get("content-type")||"";if(!type.includes("application/json"))return Response.json({error:`${available} motoru geçersiz yanıt verdi.`},{status:502});
 const data=await response.json() as Record<string,unknown>;return Response.json({...data,provider:available},{status:response.status});
}
