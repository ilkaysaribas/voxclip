export const runtime = "nodejs";

const allowedGenres = new Set(["Pop", "Trap", "Arabesk", "Elektronik"]);
const allowedMoods = new Set(["Enerjik", "Duygusal", "Eğlenceli"]);

type AudioResponse = {
  choices?: Array<{ message?: { audio?: { data?: string; transcript?: string } } }>;
  error?: { message?: string };
};

export async function POST(request: Request) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return Response.json({ error: "Üretim servisi için OPENAI_API_KEY henüz ayarlanmadı." }, { status: 503 });
  }

  try {
    const form = await request.formData();
    const file = form.get("audio");
    const genre = String(form.get("genre") || "Pop");
    const mood = String(form.get("mood") || "Enerjik");
    const consent = form.get("consent") === "true";

    if (!(file instanceof File) || file.size === 0) {
      return Response.json({ error: "Önce bir ses kaydı veya ses dosyası ekle." }, { status: 400 });
    }
    if (file.size > 8 * 1024 * 1024) {
      return Response.json({ error: "Ses dosyası en fazla 8 MB olabilir." }, { status: 413 });
    }
    if (!consent) {
      return Response.json({ error: "Bu sesi kullanma hakkına sahip olduğunu onaylamalısın." }, { status: 400 });
    }

    const safeGenre = allowedGenres.has(genre) ? genre : "Pop";
    const safeMood = allowedMoods.has(mood) ? mood : "Enerjik";
    const format = file.type.includes("wav") ? "wav" : file.type.includes("mpeg") ? "mp3" : "webm";
    const input = Buffer.from(await file.arrayBuffer()).toString("base64");
    const prompt = `Bu kayıt, yükleyen kişinin kendi sesi ve kullanım izni var. Kayıttaki sözleri ve duyguyu temel alarak ${safeGenre} türünde, ${safeMood.toLocaleLowerCase("tr-TR")} havada, tamamen özgün 15-25 saniyelik kısa bir Türkçe jingle performansı üret. Tanınmış sanatçıları taklit etme, mevcut şarkı melodisi veya sözleri kullanma. Temiz bir giriş, akılda kalan özgün nakarat ve net bir bitiş olsun.`;

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "gpt-audio",
        modalities: ["text", "audio"],
        audio: { voice: "alloy", format: "wav" },
        messages: [{ role: "user", content: [{ type: "text", text: prompt }, { type: "input_audio", input_audio: { data: input, format } }] }],
      }),
    });
    const data = await response.json() as AudioResponse;
    if (!response.ok || !data.choices?.[0]?.message?.audio?.data) {
      return Response.json({ error: data.error?.message || "Ses üretimi tamamlanamadı." }, { status: response.status || 502 });
    }

    return Response.json({
      audio: data.choices[0].message.audio.data,
      mimeType: "audio/wav",
      transcript: data.choices[0].message.audio.transcript || "Özgün VoxClip performansı",
      title: `${safeMood} ${safeGenre} Klibi`,
    });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Beklenmeyen üretim hatası." }, { status: 500 });
  }
}
