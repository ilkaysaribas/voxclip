# VoxClip

VoxClip, kullanıcıya metin ve ses tabanlı girdilerle kısa süreli özgün şarkı üretimi sağlayan bir web uygulamasıdır. Proje, lokal üretim motorları ve bulut servisleri arasında seçim yaparak şarkı sözü, tarz ve ses profili ile içerik üretimine odaklanır.

## Özellikler

- Şarkı sözü, tarz ve vokal ayarlarıyla üretim akışı
- Yerel motor (ACE-Step) ve opsiyonel bulut tabanlı motor kombinasyonu
- Kapak görseli desteği ve üretim durumu/sonuç ekranı
- İndirme ve tekrar üretim butonlarıyla tek sayfa deneyim

## Gereksinimler

- Node.js `>=22.13.0`
- İsteğe bağlı: lokal üretim motorlarını çalıştırmak için ilgili servisler

## Kurulum

```bash
npm install
cp .env.example .env.local   # örnek ortam değişkenlerini çoğaltın
# .env.local içine yalnızca geliştirme ortamınıza uygun gerçek anahtarları ekleyin
```

## Çalıştırma Komutları

- `npm run dev`: Geliştirme modunda sunucuyu başlatır.
- `npm run build`: Üretim için derleme hazırlar.
- `npm run start`: Derlenmiş uygulamayı başlatır.
- `npm run lint`: Kod kalitesi denetimi (eslint).
- `npm run test`: Derleme sonrası sunum HTML testini çalıştırır.
- `npm run db:generate`: Şema değişikliklerinde Drizzle migration üretir.

## Notlar

- Gizli anahtarlar ve gerçek `.env.local` değerleri repoya eklenmez.
- `.env.example` proje yapılandırma şablonu olarak korunur.