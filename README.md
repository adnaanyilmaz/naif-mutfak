# Naif Mutfak

Editoryal bir gastronomi blogu ve çok dilli e-kitap mağazası. Türkçe (varsayılan), İngilizce ve Arapça (sağdan sola) yayın yapar; tarif kartları, e-kitap satışı ve tek kişilik bir yönetim paneli içerir.

Next.js App Router, [OpenNext](https://opennext.js.org/cloudflare) aracılığıyla **Cloudflare Workers** üzerinde çalışır. Veri **D1** (Drizzle ORM), dosyalar **R2** üzerindedir.

## Özellikler

**Site**
- `/tr`, `/en`, `/ar` önekli yerelleştirilmiş sayfalar (`next-intl`); Arapçada `dir="rtl"`, Arapça yazı tipleri ve Arap-Hint rakamları.
- Markdown makaleler; eval kullanmayan bir işleyici ve `::ebook{product="…"}` yönergesiyle e-kitap kutuları.
- Tarif kartında porsiyon ayarı, işaretlenebilir malzeme ve adımlar, Google uyumlu Recipe JSON-LD.
- Ölçü karşılıkları tam olan tariflerde bardak ve gram arasında geçiş, tarayıcıda kayıtlı birim tercihi.
- Seçilen porsiyon ve ölçüyle yalnızca tarif kartını yazdırma.
- Üç dilde gizlilik ve KVKK aydınlatma metni, e-kitap satış koşulları ve iade politikası.
- Alt menüde kalıcı sistem, açık ve koyu tema seçimi.
- Tarif listesi, tarif sayfası ve e-kitap listesinde hareket tercihine duyarlı yükleme iskeletleri.
- Videolu tariflerde öne çıkan en fazla dört malzeme.
- Sonuçsuz veya geçersiz aramalarda öneriler ve aramayı temizleme bağlantısı.
- Bülten kaydı (`POST /api/subscribers`), e-postayla abonelik onayı ve abonelikten ayrılma.

**E-kitap mağazası**
- Yerel para birimiyle fiyatlar (TRY / USD / SAR), dil baskıları, ödeme katmanı.
- Merchant of Record: Lemon Squeezy veya Paddle (`PAYMENT_PROVIDER`).
- HMAC imzalı ve idempotent webhook'lar; satın alınan PDF kısa ömürlü imzalı bağlantıyla özel R2 kovasından aktarılır.

**Yönetim paneli (`/admin`)**
- Site sahibi e-posta + şifreyle, panelden eklenen yöneticiler e-postaya gelen tek kullanımlık kodla girer; oturumlar D1'de tutulur.
- Çok dilli yazı düzenleyici:
  - Sekmeli veya yan yana dil görünümü.
  - Yapılandırılmış malzeme ve adımlar, "yapıyı TR'den kopyala".
  - Markdown önizleme ve otomatik taslak kaydı.
  - Eşzamanlı düzenleme çakışması koruması.
- E-kitap ve baskı yönetimi; etkinleştirme için PDF ve ödeme sağlayıcı kimliği zorunludur.
- R2'ye doğrudan, ön imzalı yüklemeler; dosya türü sihirli baytlarla doğrulanır, PDF'ler SHA-256 ile kaydedilir.
- Satış ve abone analitiği:
  - Para birimleri ayrı tutulur ve birbirine eklenmez.
  - E-postalar maskelidir; açık gösterim kayda geçer.
  - CSV dışa aktarma.
- `/admin/legal` sayfasında site sahibi bilgileri, taslak uyarısı ve değişiklik kaydı.
- Her değişiklik `admin_audit_log` tablosuna yazılır.

## Gereksinimler

- Node.js **≥ 22.12**
- npm (projede `.npmrc` → `legacy-peer-deps=true`)
- Uzak ortam için Cloudflare hesabı (yerel geliştirme için gerekmez; Wrangler D1/R2'yi yerelde taklit eder)

## Kurulum

```bash
npm install
```

Yerel gizli değişkenler için örnek dosyayı kopyalayın ve doldurun:

```bash
cp .dev.vars.example .dev.vars
```

Yerelde en az şunlar gerekir:

| Değişken | Açıklama |
|---|---|
| `DOWNLOAD_SIGNING_SECRET` | İndirme bağlantıları için en az 32 karakter (`openssl rand -hex 32`) |
| `LEMONSQUEEZY_WEBHOOK_SECRET` | Aktif sağlayıcının webhook gizli anahtarı |

İlk yöneticiyi (site sahibi) oluşturun; şifre ekranda gösterilmeden sorulur. Lokalde giriş kodları ve şifre yenileme bağlantıları geliştirme sunucusunun konsoluna yazılır:

```bash
npm run admin:password -- --email siz@ornek.com
# Önizleme sitesinin hesabı: npm run admin:password -- --email siz@ornek.com --remote --env preview
```

Veritabanını oluşturup örnek içerik yükleyin (2 tarif × 3 dil, 1 e-kitap × 3 baskı):

```bash
npm run db:seed
```

Geliştirme sunucusu:

```bash
npm run dev
```

- Site: http://localhost:3000/tr
- Yönetim paneli: http://localhost:3000/admin

Yerelde R2 S3 kimlik bilgileri tanımlı değilse yüklemeler geliştirmeye özel `/api/admin/uploads/dev` rotasına, görseller `/media/*` rotasına düşer.

## Komutlar

| Komut | Ne yapar |
|---|---|
| `npm run dev` | Next.js geliştirme sunucusu |
| `npm run preview` | OpenNext derlemesi + Workers çalışma zamanında yerel önizleme |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint (`any` yasak, fiziksel yön sınıfları yasak, `src/` içinde `node:` içe aktarımı yasak) |
| `npm run test` | Vitest (servisler, doğrulayıcılar ve gerçek D1 üzerinde entegrasyon testleri) |
| `npm run db:generate` | Şema değişikliğinden migration üretir |
| `npm run db:migrate:local` | Migration'ları yerel D1'e uygular |
| `npm run db:seed` | Yerel D1/R2'ye örnek veri yükler (tekrar çalıştırılabilir) |
| `npm run cf-typegen` | `wrangler.jsonc` değişince `CloudflareEnv` tiplerini yeniden üretir |
| `npm run deploy:preview` | Mevcut önizleme ortamına yayınlar |
| `npm run deploy` | Üretim ayarlarını doğrular, ardından yalnızca `production` ortamına yayınlar |

## Proje yapısı

```
src/
  app/[locale]/        Herkese açık sayfalar (yalnızca görüntüleme)
  app/admin/           Yönetim paneli sayfaları ve Server Action'lar
  app/api/**/route.ts  Rota işleyicileri: ayrıştır → doğrula → servisi çağır → yanıtla
  services/            İş mantığı (çerçeveden bağımsız, bağımlılıklar parametreyle gelir)
  repositories/        D1/Drizzle'a dokunan tek katman
  validators/          Zod şemaları (env, API girdileri, webhook'lar, JSON kolonları)
  lib/cloudflare/      Binding erişimi, R2, Web Crypto yardımcıları
  components/          Sunum bileşenleri ve istemci adacıkları
  db/schema.ts         Drizzle şeması (tek doğruluk kaynağı)
  i18n/                Yerel ayar, yön ve para birimi eşlemeleri
messages/{tr,en,ar}.json  Tüm arayüz metinleri
migrations/            D1 SQL migration'ları
scripts/               Seed betiği
docs/                  Mimari ve tasarım belgeleri
```

Bağımlılık yönü tek yönlüdür: `app` → `services` → `repositories` → `lib/cloudflare`. Kurallar için [CLAUDE.md](CLAUDE.md) dosyasına bakın.

## Belgeler

- [Veritabanı şeması ve Drizzle kuralları](docs/architecture/database.md)
- [Ödeme, webhook ve PDF teslimi](docs/architecture/payments.md)
- [Yönetim paneli: kimlik doğrulama, editör, yüklemeler, analitik](docs/architecture/admin.md)
- [Editoryal tasarım sistemi](docs/design/editorial-system.md)

## Yayına alma

Üst düzey Wrangler ayarları yerel geliştirme içindir. Yerel giriş kodları ve test ödemesi için `npm run dev` kullanın. `npm run preview` yerel Worker'ı önizleme ayarlarıyla çalıştırır. `npm run deploy:preview` mevcut `env.preview` kaynaklarını kullanır. Bu bölümdeki D1 ve R2 değerlerini değiştirmeyin. Üretim alan adı ve ayrı kaynaklar hazır olana kadar `npm run deploy` derlemeden önce durur.

### Site sahibinin üretim adımları

1. Önizleme D1 verisini ve iki kovadaki dosyaları yedekleyin. Doğru Cloudflare hesabında yeni kaynakları oluşturun. Aşağıdaki kova adları öneridir. Dolu bir kova varsa farklı ve boş bir kova oluşturun.

   ```bash
   npx wrangler d1 create naif-mutfak-production-db
   npx wrangler r2 bucket create naif-mutfak-production-media
   npx wrangler r2 bucket create naif-mutfak-production-ebooks
   ```

2. `wrangler.jsonc` içinde yalnızca `env.production` bölümünü düzenleyin. D1 çıktısındaki UUID'yi `d1_databases[0].database_id` alanına yazın. `r2_buckets` altında `MEDIA_PUBLIC` ve `EBOOKS_PRIVATE` için gerçek kova adlarını girin. Aynı adları sırasıyla `vars.R2_MEDIA_BUCKET` ve `vars.R2_EBOOKS_BUCKET` alanlarına yazın.
3. Alan adını Cloudflare'e ekleyin. `vars.SITE_URL` için sitenin HTTPS kök adresini girin. Yalnızca görsel kovasına özel alan adı bağlayın ve Image Transformations'ı açın. `vars.MEDIA_PUBLIC_URL` için bu HTTPS adresini girin. Kitap kovasını özel tutun. İki kovada da yalnızca site kaynağına PUT için CORS tanımlayın (admin.md §3). Email Sending alan adını doğrulayıp `vars.EMAIL_FROM` adresini güncelleyin. `ENVIRONMENT` değeri `production` kalmalıdır.
4. Kontrolü ve yerel migration'ları çalıştırın. Bunlar geçtikten sonra yalnızca üretim DB bağlantısına migration uygulayın.

   ```bash
   node scripts/check-production.ts
   npm run cf-typegen
   npm run db:migrate:local
   npx wrangler d1 migrations apply DB --env production --remote
   npm run admin:password -- --email siz@ornek.com --remote --env production
   ```

5. Her gizli değer için ayrı ayrı `npx wrangler secret put AD --env production` çalıştırın. AD yerine `DOWNLOAD_SIGNING_SECRET` (yeni, en az 32 karakter), `LEMONSQUEEZY_API_KEY`, `LEMONSQUEEZY_STORE_ID`, `LEMONSQUEEZY_WEBHOOK_SECRET`, `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID` ve `R2_SECRET_ACCESS_KEY` kullanın. Canlı ödeme bilgilerini ve yalnızca iki üretim kovasına yetkili R2 anahtarını kullanın. İlk komutta gerekirse boş üretim Worker'ının oluşturulmasını onaylayın.
6. Yalnızca onaylı içerik ve ilişkili dosyaları aktarın. Önizleme oturumlarını, hesaplarını ve siparişlerini taşımayın. `npm run deploy` çalıştırın. Cloudflare panelinde naif-mutfak Worker'ının Settings → Domains & Routes → Add → Custom Domain bölümünde site alan adını bağlayın. Denetim yerel ayarları karşılaştırır. Uzak kaynakların varlığını ve yetkileri ayrıca doğrulayın.

### Herkese açık sayfalarda CPU ve güncellik

Next 16.4.6 ve OpenNext Cloudflare 1.20.17 ile yanıt önbelleği kapalıdır. Yayın, yayından kaldırma ve yorum onayı her yeni sunucu isteğinde D1'den okunur (ek sunucu önbelleği süresi 0 saniye). Açık sekmeyi yenilemek gerekir. Aynı Markdown metninin ayrıştırılmış ağacı Worker belleğinde en fazla 16 girdiyle paylaşılır. Yönetim, kişisel sayfalar, bağlantı belirteçleri, ödeme ve API yanıtları saklanmaz.

Sonraki önizlemede aynı 20 adresi soğuk ve sıcak isteklerle karşılaştırın. Workers ölçümlerinde CPU ve 503 sayısını, D1'de sorgu sayısını izleyin. Kalıcı ISR gerekirse her ortam için ayrı özel bir kova oluşturun (örneğin `npx wrangler r2 bucket create naif-mutfak-preview-isr` ve `npx wrangler r2 bucket create naif-mutfak-production-isr`). Bu adım tek başına ISR açmaz. Önce dağıtım denetimini üçüncü kovayı da ayıracak şekilde genişletin. Her ortama kendi `NEXT_INC_CACHE_R2_BUCKET` bağlantısını ekleyin ve `npm run cf-typegen` çalıştırın. `open-next.config.ts` içinde `@opennextjs/cloudflare/overrides/incremental-cache/r2-incremental-cache` varsayılan dışa aktarımını `defineCloudflareConfig({ incrementalCache })` ile bağlayın. Yalnızca anonim içerik rotalarını ayrı bir düzende statik üretime uygun hale getirin. İstek başlıklarına bağımlılığı kaldırıp yayın ve moderasyon işlemlerinde ilgili yolların yenilendiğini önizlemede doğrulamadan ISR'ı canlıya açmayın.

## İşletim

- Bülten onay bağlantısı 7 gün, makbuzdaki e-kitaplık bağlantısı 72 saat geçerlidir. Süresi dolan e-kitaplık bağlantısından siparişteki adrese yeni bir bağlantı istenebilir. Bülten onayı için adres başına, yeni e-kitaplık bağlantısı için sipariş başına 5 dakika beklenir. Geliştirme ortamında bağlantılar sunucu konsolunda da görünür.
- Ödeme sonucu `/{locale}/checkout/success` sayfasında gösterilir. Ödeme ve bülten kaydı için IP özetine, indirme için sipariş kimliğine göre hız sınırı uygulanır. Bülten kaydı dakikada 5 istekle sınırlıdır.
- `worker.ts` her gün 03:17 UTC’de sahipsiz yüklemeleri, süresi dolmuş yönetici oturumları ile kodlarını ve 48 saati aşmış, sağlayıcı kimliği ve webhook kaydı olmayan bekleyen siparişleri temizler. Yüklemeler için bekleme süresi 24 saattir.
- `/sitemap.xml` yayındaki çevirileri ve içerik bulunan kategorileri listeler. E-kitaplar yalnızca mağaza açıkken eklenir.

## Bilinen eksikler

- [Cloudflare Email Sending](https://developers.cloudflare.com/email-service/configuration/send-bindings/) ücretsiz planda yalnızca doğrulanmış alıcı adreslerine gönderim yapar. Müşterilere e-posta göndermek için gönderen alan adını hizmete ekleyin, `EMAIL_FROM` adresini ayarlayın ve Workers Paid planına geçin.
