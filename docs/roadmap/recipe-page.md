# Tarif sayfası yol haritası

İlke: Yöneticinin karar vereceği her şey `/admin` üzerinden yönetilir. Bir alan boşsa veya bir bölüm kapalıysa sitede hiç görünmez. Her faz ayrı commit'lerle biter; migration gereken fazlar önce yerelde denenir.

## Faz 1 — Veritabanı değişikliği olmadan (tamamlandı, 2026-12-03)
| Özellik | Admin'den yönetim |
|---|---|
| Adım zamanlayıcısı | Süre: yazı düzenleyici. Aç/kapat: Tarif sayfası ayarları |
| Pişirme modu (ekran açık kalır) | Aç/kapat |
| Paylaş (WhatsApp, Pinterest, bağlantı) | Aç/kapat |
| Benzer tarifler (aynı kategori, otomatik) | Aç/kapat |
| Tarif altında bülten formu | Aç/kapat |
| Güncellenme tarihi | Aç/kapat |
| Gezinti yolu + BreadcrumbList verisi | Otomatik |
| Video arama motoru verisi (`VideoObject`) | Video: yazı düzenleyici |

## Faz 2 — İçerik alanları (migration 0005; tamamlandı, 2026-12-03)
- Püf noktaları, saklama, servis önerisi (dile göre; otomatik çeviriye dahil).
- Porsiyon birimi ("dilim", "somun"; dile göre).
- Araç gereç listesi (dile göre).
- Benzer tarifleri elle seçme (boşsa otomatik).
- Admin: yazı düzenleyicide yeni alanlar.

## Faz 3 — Etiketler ve besin değerleri (migration 0006; tamamlandı, 2026-12-03)
- Diyet ve alerjen etiketleri (sabit liste, yazıda işaretlenir).
- Porsiyon başı besin değerleri (isteğe bağlı, elle girilir) ve JSON-LD `nutrition`.
- Admin: yazı düzenleyicide alanlar; Tarif sayfası ayarlarında aç/kapat.

## Faz 4 — Keşif (tamamlandı, 2026-12-03)
- Tarif arama; süre, zorluk ve etikete göre filtre.
- Favoriler (üyeliksiz, tarayıcıda).
- Admin: aç/kapat.
- Not: arama her istekte o dildeki tüm yayınlanmış tarifleri okur; birkaç yüz tarif için uygundur. Tarif sayısı binleri bulursa D1 FTS5 dizinine geçilmeli.

## Faz 5 — Topluluk (migration 0007; tamamlandı, 2026-12-03)
- Puan ve yorum; admin'de onay kuyruğu, spam koruması (Turnstile), istek sınırı.
- Yazar kutusu; admin'den ad, fotoğraf, kısa yazı.

## Bağımlılık
Bülten formu artık 7 gün geçerli bir onay bağlantısı gönderiyor. Abonelik, okuyucu bağlantıdaki düğmeye bastığında başlıyor. Yayından önce gönderen alan adını Cloudflare Email Sending’e eklemek ve doğrulanmamış alıcılara ulaşmak için Workers Paid planına geçmek gerekiyor.
