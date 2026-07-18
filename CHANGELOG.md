# CHANGELOG

## 2026-07-18
- AI workspace standardina gore proje takip ve standart dosyalari eklendi.


- 2026-07-18: WRANGLER_LOG_PATH script uyumluluğu için node wrapper eklendi, studio-v2/v3 prefer-const hataları düzeltildi, app/_sites-preview preview bileşeni geri yüklendi.
- 2026-07-18: WRANGLER_LOG_PATH uyumluluk scripti (scripts/run-vinext.mjs), package.json JSON düzeltmesi, ve app/_sites-preview/SkeletonPreview.tsx+preview.css eklendi. studio-v2/v3’te belirgin prefer-const düzeltmeleri kontrol edildi.
- 2026-07-18: Güvenlik taraması: .env.local içinde ELEVENLABS_API_KEY, KITS_API_KEY, KITS_VOICE_MODEL_ID, LOCAL_TTS_PROVIDER, LOCAL_TTS_DEFAULT_VOICE, LOCAL_TTS_API_URL değişkenleri tespit edildi (değerler yazdırılmadı, git’e alınmadı); .env.example korunacak.
- 2026-07-18: npm run lint doğrudan çağrı 2 kez zaman aşımına uğradı; güvenli hedef tarama; npx eslint app/studio-v2.tsx app/studio-v3.tsx app/page.tsx başarılı.
- 2026-07-18: npm run build/test, vinext çalıştırıcısı bulunamadığı için tamamlanamadı; bu nedenle build/test hatasıyla sonlandırıldı.
- 2026-07-18: .gitignore güncellendi: .venv/, *.tar.gz ve benzeri çıktılar eklendi. Çalışma alanı hala temiz değil (aynı iş akışından gelen çoklu değişikliklerle), bu sefer için commit atılmadı.

## 2026-07-18
- rendered-html testi VoxClip ürün davranışına göre güncellendi; starter-meta/skeleton zorunlulukları kaldırıldı.
- README Vinext starter anlatımından VoxClip ürün tanımına çevrildi.
- `tests/preview-template.test.mjs` eklendi (SkeletonPreview ve preview.css izolasyon/doğrulama).
