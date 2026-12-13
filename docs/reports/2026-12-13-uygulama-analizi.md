# Naif Mutfak · 13 Aralık 2026 uygulama analizi

**Karar önerisi — Genel duyuruyu erteleyin, mağazayı kapalı tutun.** Önce canlı ortamı ayırın ve tarif sayfalarının yük altında açıldığını gösterin. Tarif sitesi bu kontrollerden sonra, satış ise ödeme, iade ve dosya teslimi birlikte sınandıktan sonra açılabilir.

İnceleme yerel `a675622` sürümüne dayanıyor. CLAUDE.md, README.md, DESIGN.md ve üç mimari belgedeki tarifleri kaynak kodu, geçiş dosyaları, kurulu Next.js ve test senaryolarıyla karşılaştırdım. Sunucu, derleme, test, ağ ve uzak ortam kontrolü çalıştırmadım. **Çalışıyor** ilgili akışın kodda tamamlandığını, **kısmen** somut bir boşluk olduğunu, **çalışmıyor** belirtilen senaryonun kodla engellendiğini gösterir. Canlı sonuçlar, olası etkilerin gerçekleşip gerçekleşmediği ve süre tahminleri **doğrulanmadı**.

## 1. Uygulamanın amacı

Ziyaretçi sosyal medyada gördüğü tarifi kendi dilinde bulur, porsiyonu değiştirir, adımları işaretler, favorilerine ekler veya yazdırır. Yorum bırakabilir ve e-postayla bültene katılabilir. Alıcı, ücretsiz tarifin yanında tanıtılan kitabın dilini ve fiyatını görür, harici ödeme ekranından sonra PDF’yi sipariş ekranı veya e-postayla açılan kitaplıktan indirir. Doğrudan gelir kaynağı **tek seferlik e-kitap satışı**. Bülten geri dönüş kanalıdır. Uygulamadaki kayıt ve onay işlemleri tek başına kampanya göndermiyor.

Site sahibi yöneticileri ekler ve çıkarır. Yönetici tarif ve kitapları düzenler, çeviri taslağı üretir, yorumları denetler, mağazayı açar ve satışlarla aboneleri izler. Yönetici rolünün müşteri verilerine ve dosyalara erişimi de var. Bu yetkiyi yalnızca içerik yazma yetkisi gibi değerlendirmeyin.

## 2. Şu anki durum

| Özellik | Durum | Kodda görülen kanıt |
|---|---|---|
| Tarifler | çalışıyor | `src/repositories/posts.ts:89–140` yazı ve çeviri yayınını birlikte kontrol ediyor. `src/components/recipe/RecipeCardInteractive.tsx` ve `PrintDialog.tsx` porsiyon ve baskı arayüzlerini içeriyor. |
| Dil ve Arapça sağdan sola yazım | kısmen | `src/app/[locale]/layout.tsx:41–60` dil ve yönü ayarlıyor. Kategori metinleri boş, dil değişiminde tarif adresi korunamıyor (O1–O2). |
| Arama | kısmen | `src/services/content/search.ts:30–67` malzeme ve süre dahil filtreliyor. Her aramada tüm dil arşivini okuyor. |
| Yorum ve puan | kısmen | `src/services/community/comments.service.ts:25–42,58–64` hız sınırı, isteğe bağlı Turnstile ve onay sırası var. Hata ve klavye sorunları O6’da. |
| Favoriler | çalışıyor | `src/services/content/favorites.ts:6–23` ve `src/app/api/recipes/cards/route.ts:8–14` tarayıcıdaki kimliklerden yayındaki kartları getiriyor. Cihazlar arası eşitleme yok. |
| Bülten | kısmen | `src/repositories/subscribers.ts` koşullu kayıt, onay ve ayrılma yapıyor. `src/services/newsletter/subscribe.service.ts:58–63` sonraki kampanyalar için yardımcı sunuyor. Gönderim hatası kaybolabiliyor. |
| Kitap vitrini ve fiyat | kısmen | `src/services/catalog/catalog.service.ts:47–89` TRY/USD/SAR gösteriyor, eksik baskıda Türkçeye dönüyor. `src/services/settings/store.service.ts:9–12` ayar yoksa kapalı. Sağlayıcı fiyatıyla eşitlik doğrulanmadı. |
| Ödeme başlatma | kısmen | `src/services/payments/checkout.service.ts:31–52` mağaza, ürün, baskı ve sağlayıcı kimliğine bakıyor. Gerçek tahsilat doğrulanmadı. |
| Ödeme bildirimi ve iade | kısmen | `src/services/payments/webhook.service.ts:154–188` imzayı ayrıştırmadan önce denetliyor. `src/repositories/orders.ts:146–160` işlem ve bildirimi birlikte yazıyor. Y2–Y4 istisnaları var. |
| PDF ve kitaplık | kısmen | `src/services/payments/delivery.service.ts:45–93,109–121` imza, tür, süre ve hak kontrolü var. Başarısız indirme hak düşürebiliyor. |
| Yönetim | kısmen | `src/services/admin/auth.service.ts:35–44` oturum özetini D1’de arıyor. `src/app/admin-giris/_server/session-cookie.ts:5–7` HttpOnly, Secure, Lax kullanıyor. Tek kullanımlık kod yarışı Y6’da. |
| Yapay zekâ çevirisi | kısmen | `src/services/admin/post-translate.service.ts:109–148` kontrol raporu ve yayımlanmamış taslak üretiyor. Model yanıtı doğrulanmadı. Eşzamanlı değişiklik kaybolabilir. |
| Medya ve PDF yükleme | kısmen | `src/services/admin/upload.service.ts:69–106` boyut, dosya başlangıcı ve PDF özeti kontrolü yapıyor. Doğrulanan nesne değiştirilebiliyor. |
| Önizlemede yazar fotoğrafı | çalışmıyor | `src/services/admin/upload-policy.ts:44–45` tarafından üretilen dizini `src/services/media/dev-media.service.ts:8–15` reddediyor. |
| Analitik | çalışıyor | `src/services/admin/analytics.service.ts:58,201,273,300–359` maskelenmiş tablolar, kayıt altına alınan açık CSV çıktısı var. Bu satış ve abone raporu, ziyaretçi trafik ölçümü doğrulanmadı. |
| Arama motorları | kısmen | `src/services/seo/sitemap.service.ts:24–60` yayınları seçiyor, üretim dışında taramayı kapatıyor. `src/services/seo/jsonld.ts:9–12` satır ayraçlarını ve `<` karakterini kaçırıyor. `src/services/content/markdown.ts` ham HTML’yi kapatıyor. İncelenen bu iki yolda doğrudan betik enjeksiyonu saptamadım. |
| Yasal sayfalar | kısmen | `src/app/[locale]/_server/LegalPage.tsx:24–59` üç metni sunuyor. `src/services/settings/legal.service.ts:9–12` eksik kimliği boş kabul ediyor. Hukuki yeterlilik doğrulanmadı. |
| Zamanlanmış bakım | doğrulanmadı | `wrangler.jsonc:4–5` günlük 03.17 UTC, `worker.ts:8–11` ve `src/services/maintenance.service.ts:12–58` sipariş, geçici dosya, kod ve oturum temizliğini bağlıyor. Uzaktaki tetikleme geçmişi bilinmiyor. |
| Performans | kısmen | `open-next.config.ts:3` ve `src/app/[locale]/layout.tsx:24,47–52` her istekte yeniden üretim ve ayar okumaları gösteriyor. CPU dağılımı doğrulanmadı. |

**Sahibin 13 Aralık gözlemleri — uzaktan doğrulanmadı.** `naif-mutfak-preview.naifmutfak.workers.dev` yapılandırmada var. Yerelde son geçiş `0010_transactional_email.sql` ve son sürüm tek tepsi böreği görselli `a675622`. Uzak D1’in 0010’a geldiği, bu sürümün gönderilmediği, üretim ve özel alan adı bulunmadığı, önizlemede Lemon Squeezy ve R2 anahtarlarının eksikliği, eski `CF_ACCESS_*` ve `ADMIN_EMAILS` kayıtları ve panel önündeki Access katmanı doğrulanmadı. R2 imza anahtarları eksikse önizleme Worker üzerinden yüklemeye dönüyor. Bu, R2 depolamasının kapalı olduğunu göstermiyor.

Yaklaşık 20 ardışık sayfanın 4’ünde kaynak sınırı nedeniyle 503 ve 25–400 ms CPU bildirildi. Planın Free olduğu, bu oranların genel trafiği temsil ettiği ve hangi işlemin sınırı aştığı doğrulanmadı. OpenNext derleme zinciri için bildirilen altı orta düzey `npm audit` sonucu da doğrulanmadı. Çalışma anında altı açık bulunduğu sonucuna varılamaz.

## 3. Eksikler ve hatalar

Süreler bir geliştiricinin kod ve ilgili test çalışması için yaklaşık tahminlerdir. Kısa düzeltme parçaları öneridir. Yeni depo metotları, bağımlılıklar ve alanlar eklenecek sözleşmeleri gösterir. D1 değişiklikleri `src/db/schema.ts` üzerinden yeni geçişle yapılmalı. Mevcut geçişler korunmalı.

### Kritik

#### K1 · Varsayılan dağıtım geliştirme davranışlarını taşıyor — 1–2 gün

Sahip normal dağıtım komutunu mevcut haliyle kullanırsa bağlantılar yerel bilgisayara gider, arama motorları engellenir ve giriş kodları, şifre yenileme ve kitaplık bağlantıları günlüklere düşebilir. Mağaza açık, geçerli baskı ve imza anahtarları mevcut, Lemon Squeezy API veya mağaza bilgisi eksikse test ekranı gerçek tahsilat olmadan ödenmiş sipariş üretebilir. Adlandırılmış önizlemede test koşulu kapalı. Canlıda gerçekleştiği doğrulanmadı.

**Kanıt** — `package.json:13–14`, `wrangler.jsonc:43–46,90–94`, `src/services/container.ts:128,145–153,258`, `src/services/admin/account.service.ts:96,133`, `src/services/mail.ts:39`, `src/services/payments/test-checkout.service.ts:73–110`. Mevcut `"ENVIRONMENT": "development"` ve `!(env.LEMONSQUEEZY_API_KEY && env.LEMONSQUEEZY_STORE_ID)` birlikte risk yaratıyor. Test işlemi de `await handleWebhook(...)` çağırıyor.

**Düzeltme** — Dağıtımı açıkça tanımlanmış production ortamına bağlayın. Yerel geliştirmeyi ayrı tutun. Test ve hassas günlük yollarını uzak Worker paketinden çıkarın. Dağıtım öncesi çözümlenmiş ayarları değerlerini yazdırmadan doğrulayın.

```ts
// Ayrı üretim tanımı için package.json içindeki deploy komutuna
// --env production ekleyin ve bu ortamı wrangler.jsonc içinde tanımlayın.
const liveConfig = envSchema.extend({
  ENVIRONMENT: z.literal('production'),
  SITE_URL: z.url({ protocol: /^https$/ }),
  MEDIA_PUBLIC_URL: z.url({ protocol: /^https$/ }),
});
const config = liveConfig.parse(vars);
for (const url of [config.SITE_URL, config.MEDIA_PUBLIC_URL]) {
  if (['localhost', '127.0.0.1', '[::1]'].includes(new URL(url).hostname))
    throw new Error('local_origin_in_production');
}
```

#### K2 · Önizleme ve varsayılan dağıtım aynı veriyi değiştiriyor — 1–2 gün

Önizlemede yapılan kayıt, silme veya dosya değiştirme, varsayılan dağıtımın okuyacağı veriyi de değiştirir. Bu ayarla canlıya geçilirse deneme yöneticileri, oturumlar, aboneler ve siparişler aynı veritabanında kalır. Canlı müşteri verisi bulunduğu doğrulanmadı.

**Kanıt** — `wrangler.jsonc:16–29,67–78` içindeki iki `database_id` eşit. İki bölümde de `"database_name": "naif-mutfak-db"` ve aynı iki `bucket_name` var. `src/services/maintenance.service.ts:27–47` başvurulmayan dosyaları bağlı kovalardan siliyor.

**Düzeltme** — Mevcut içeriğin kopyasını koruyup ayrı D1 ve iki ayrı R2 kaynağı oluşturun. Sadece onaylı içerik ve dosyaları aktarın. Dağıtım kontrolü, ayrıştırılmış iki yapılandırmada çakışmayı engellesin.

```ts
const buckets = new Set(preview.r2_buckets.map(b => b.bucket_name));
const ids = new Set(preview.d1_databases.map(d => d.database_id));
if (live.r2_buckets.some(b => buckets.has(b.bucket_name)) ||
    live.d1_databases.some(d => ids.has(d.database_id))) {
  throw new Error('environment_storage_collision');
}
```

### Yüksek

#### Y1 · Aynı tarif tekrar tekrar hazırlanıyor — 2–4 gün

Bir paylaşım sonrası çok sayıda kişi aynı tarife gelirse her istek sunucuda yeniden işleniyor. Bildirilen 503’lerle uyumlu bir maliyet var. Tek başına neden olduğu doğrulanmadı. D1 yanıtını bekleme süresi CPU ölçümüyle aynı şey değildir.

**Kanıt** — `src/app/[locale]/layout.tsx:24,47–52,78`, `src/app/[locale]/page.tsx:20,41–51` ve `src/app/[locale]/blog/[slug]/page.tsx:33,41–55,88–108` içinde `dynamic = 'force-dynamic'` var. `open-next.config.ts:3` kalıcı sayfa önbelleği kurmuyor. `src/services/content/posts.service.ts:262–313` her yeni istekte `parseMarkdown(post.bodyMd)` ve yapılandırılmış veri hazırlıyor. Puanlar açıkken `deps.ratingSummary(post.id)` ile `src/services/community/comments.service.ts:59` aynı özeti okuyor. React `cache` aynı istekte başlık ve sayfanın işini paylaştırıyor.

**Düzeltme** — Önce aynı istek içinde puan sorgusunu paylaşın. Ortak düzende ve herkese açık sayfalarda zorunlu dinamik üretimi kaldırıp OpenNext kalıcı artımlı önbelleğini ayrı bir kovaya bağlayın. D1’e yalnız Worker çalışırken erişilebildiği sayfalarda ilk üretimi isteğe bırakın. Yönetim, arama, kitaplık, ödeme, abonelik bağlantıları ve API’leri dinamik tutun.

```tsx
// src/app/[locale]/blog/[slug]/page.tsx
export const revalidate = 300;
export function generateStaticParams() { return []; }
const loadRating = cache((id: string) => commentsDeps().comments.ratingSummary(id));
```

`loadRating` işlevini hem makale hem yorum servisine bağımlılık olarak verin. Dil ve tarif adresine göre saklayın. Yayın, yayından kaldırma, yorum onayı ve mağaza değişiminde ilgili sayfaları yenileyin. Genel bir HTML önbelleğiyle kişisel sayfaları veya Next.js veri yanıtlarını karıştırmayın. Aynı 20 adresi soğuk ve sıcak olarak tekrar ölçün. Sayfa başına CPU, D1 sorgu sayısı, önbellek isabeti ve 503 sayısını karşılaştırın. Sıcak tarifte yeniden Markdown işlenmemesini ve sıfır 503’ü çıkış koşulu yapın.

#### Y2 · Ödeme kaydıyla teslim kararı çelişiyor — 1–2 gün

Baskı uyuşmazlığında sistem sağlayıcının bildirdiği baskıyı ödenmiş sayıyor. Sipariş çereziyle o baskı indirilebiliyor ama makbuz gitmiyor. Paddle’da desteklenmeyen para birimi de aynı ayrımı yaratıyor. Bu, daha pahalı kitabın ücretsiz alınabildiğini kanıtlamıyor. Eşleşmeyen gerçek ödemenin nasıl sonuçlandırılacağı belirsiz.

**Kanıt** — `src/services/payments/webhook.service.ts:47–79,100–101,189–198` içinde `errors.push('variant_mismatch')` sonrasında `kind: 'markPaid'` korunuyor. `src/services/payments/webhook.service.test.ts:125–132` hem `status: 'paid'` hem `outcome: 'failed'` bekliyor. `src/services/payments/paddle.ts:79–90`, `src/services/payments/delivery.service.ts:90–93` ve `src/repositories/orders.ts:163–169`.

**Düzeltme** — Gerçek tahsilatı saklayın. Önerilen iş kuralı, eşleşmeyen ödemeyi incelemeye ayırıp sahibine bildirmek. İnceleme bitene kadar hem kitaplıkta hem indirmede aynı kararı uygulayın. Onay veya iade sonucunu alıcıya iletin.

```ts
// Sipariş yazımına eklenecek alan. Normal ödemelerde null.
const reviewReason = errors.length ? errors.join(',') : null;
// Depoda, hem hak okuma hem koşullu sayaç güncellemesinde
const deliverable = and(eq(orders.status, 'paid'), isNull(orders.reviewReason));
```

#### Y3 · Bilinmeyen ürün için gelen ödeme yeniden işlenemiyor — 1–2 gün

Baskı kimliği hatalıysa para sağlayıcıda tahsil edilmiş olabilir ama alıcının siparişi beklemede kalır. Kimliği panelde düzeltmek ve aynı bildirimi yeniden göndermek yetmez. Aynı olay daha önce kaydedildiği için ikinci yazım geri alınır.

**Kanıt** — `src/services/payments/webhook.service.ts:44–45,177–198` içinde `order: null, outcome: 'failed', error: 'unknown_variant'` yine 200 dönüyor. `src/repositories/orders.ts:146–159` ve `src/db/schema.ts:185–198` benzersiz olayı ikinci kez kabul etmiyor. `src/services/payments/webhook.service.test.ts:134–139` yalnız ilk hatayı sınamış.

**Düzeltme** — Sağlayıcı sipariş ve baskı kimlikleriyle tekrar işlenebilir bir hata kaydı tutun. Aynı olayı işlenmiş saymayın. Geçici durumda yeniden deneme yanıtı verin. Sağlayıcının denemeleri biterse yönetici, sağlayıcıdan tekrar doğrulayarak işlemi tamamlayabilsin.

```ts
if (ev.kind === 'paid' && plan.error === 'unknown_variant') {
  await deps.retries.upsert(provider.id, ev.eventId, ev.providerOrderId, ev.providerVariantId);
  return { status: 500, body: { ok: false, error: 'unknown_variant' }, log };
}
```

#### Y4 · İade önce gelirse aynı ödeme iki siparişe bağlanmaya çalışılıyor — ½–1 gün

Bekleyen sipariş varken iade önce ulaşırsa ayrı bir iade satırı açılıyor. Geç gelen ödeme eski bekleyen siparişi seçip zaten kullanılan sağlayıcı kimliğini yazmaya çalışıyor. Sonuç benzersizlik hatası ve 500. İade edilen kitabın açıldığı doğrulanmadı.

**Kanıt** — `src/services/payments/webhook.service.ts:33–40,109–140,199–203` önce `findById(orderRef)` kullanıyor, iade ise `findByProviderOrderId` ile başlıyor. `src/db/schema.ts:178–181` içindeki `orders_provider_order_uq` ikinci yazımı engelliyor. `src/services/payments/webhook.service.test.ts:170–178` içinde `setup()` ve `ref: null` bu durumu kapsamıyor.

**Düzeltme** — İmzalı sağlayıcı sipariş kimliğine öncelik verin. Yerel referansı yalnız eşleşme bulunamazsa kullanın. Çakışan eşzamanlı yazımda tekrar okuyun. Doğrulanmış bağlantı varsa eski bekleyen kaydı da uzlaştırın.

```ts
const known = await deps.orders.findByProviderOrderId(provider, providerOrderId);
if (known) return known;
// Ardından mevcut UUID ve sağlayıcı kontrolleri.

// Vitest içinde
const { send, deps } = setup([pendingOrder()]);
await send(lsPayload({ event: 'order_refunded', ref: null }));
expect((await send(lsPayload())).body.outcome).toBe('ignored');
expect(deps.queueReceipt).not.toHaveBeenCalled();
```

Bunu gerçek benzersiz dizini kullanan yerel D1 testine de ekleyin. Sahte depo tek başına SQL çakışmasını kanıtlamaz.

#### Y5 · Makbuz kaybolursa ilk kitaplık bağlantısı kurtarılamıyor — 2–3 gün

E-posta hizmeti gönderimi reddederse sipariş yine ödenmiş kalıyor. Alıcı tarayıcı çerezini de kaybettiyse kendisine hiç ulaşmamış, süresi dolmuş bir bağlantıyı sunamaz. Aynı gönderim yardımcısı bülten onayında da kullanılıyor.

**Kanıt** — `src/lib/cloudflare/email.ts:12–25` başarısızlıkta false döndürüyor. `src/services/mail.ts:36–45` sonucu `await deps.sendMail(message.mail)` ile bırakıyor. `src/services/payments/webhook.service.ts:188–198` tekrarda makbuz planlamıyor. `src/services/payments/library.service.ts:43–52` yeniden gönderim için `link?.expired` istiyor.

**Düzeltme** — D1’de sipariş başına benzersiz gönderim işi oluşturun. İlk ödemeyle aynı işlemde yazın, görev çalışırken sahiplenin, iadeyi yeniden kontrol edin. Başarısızlıkta artan aralıkla deneyin. Panelde son hatayı ve kayıtlı alıcıya yeniden gönderme seçeneğini sunun. Ham bağlantı ve adresi günlüğe koymayın.

```ts
// Depodaki ödeme batch’ine eklenecek sorgu
db.insert(receiptJobs).values({ orderId, status: 'pending' })
  .onConflictDoNothing({ target: receiptJobs.orderId });
// Gönderim servisinde
const sent = await deps.sendMail(message.mail);
await deps.jobs.finish(orderId, sent ? 'sent' : 'retry', deps.now());
```

#### Y6 · Tek kullanımlık giriş kodu ve deneme sayacı eşzamanlı isteklere açık — 1–2 gün

Aynı geçerli kodu iki istek silinmeden okuyabilir. İkinci silme hiç kayıt bulmasa da oturum açılabiliyor. Şifre sıfırlamada okuma ile şifre yazma arasında benzer boşluk var. Paralel yanlış denemeler birbirinin sayısını silebilir. Geçerli kod olmadan giriş yapıldığı doğrulanmadı.

**Kanıt** — `src/services/admin/account.service.ts:65–72,101–112,138–145` içinde `await deps.accounts.deleteCode(code.id)` ardından `return startSession(...)` var. `src/repositories/admin-accounts.ts:91–96,124–128,161–168` içinde `(row?.n ?? 0) + 1` önceki okumaya dayanıyor.

**Düzeltme** — Depo tek sorguda doğru kullanıcı, amaç, özet, süre ve deneme sınırıyla kodu tüketsin. Servis sadece bir satır dönerse ilerlesin. Şifre yenilemede de aynı tek kullanımlık koşulu değişiklikle birlikte koruyun. Kilit kararını veritabanındaki güncel sayaçtan hesaplayın.

```ts
const rows = await db.delete(adminCodes).where(and(
  eq(adminCodes.id, id), eq(adminCodes.userId, userId),
  eq(adminCodes.purpose, purpose), eq(adminCodes.codeHash, hash),
  gt(adminCodes.expiresAt, now), lt(adminCodes.attempts, maxAttempts)
)).returning({ id: adminCodes.id });
return rows.length === 1;
```

İki paralel doğrulamanın yalnız birinde oturum oluştuğunu ve beş paralel hatanın beş sayıldığını yerel D1 üzerinde sınayın.

#### Y7 · Önizleme, yüklenen HTML’yi site adresinden sunabiliyor — 1 gün

R2 imza bilgileri yokken önizleme yükleme yolu açık. Oturumlu bir yönetici, görsel biçiminde bir anahtara farklı türde içerik yazabiliyor. Onay adımı atlanırsa dosya açık medya yolundan kendi türüyle sunuluyor. Bu bağlantı doğrudan açıldığında site yetkileriyle betik çalışması riski var. Anonim yükleme veya gerçekleşmiş saldırı doğrulanmadı.

**Kanıt** — `src/services/container.ts:329–331`, `src/app/api/admin/uploads/dev/route.ts:8–20` içindeki `req.headers.get('content-type')` ve `await req.arrayBuffer()`, `src/services/admin/upload.service.ts:135–144` içindeki `stores[bucket].put(key, body, contentType)`, `src/lib/cloudflare/r2.ts:71–72,83–85` ve `src/app/media/[...key]/route.ts:7–14` içindeki `obj.contentType`. `nosniff` sunucunun kendisinin HTML ilan ettiği içeriği reddetmiyor.

**Düzeltme** — Yardımcı PUT yolunu yerelle sınırlayın. Önizleme ayrı imzalı yükleme kullansın. Servis önceden yazılmış dosyalarda da türü ve uzantıyı kontrol etsin. Geçişte mevcut nesneleri denetleyin, eski önbelleği temizleyin.

```ts
// container.ts
const configured = Boolean(env.R2_ACCOUNT_ID && env.R2_ACCESS_KEY_ID && env.R2_SECRET_ACCESS_KEY);
return env.ENVIRONMENT === 'development' && !configured;
// dev-media.service.ts
const type = obj.contentType && allowedType('post_hero', obj.contentType);
if (!type || !key.endsWith('.' + EXTENSIONS[type])) return null;
```

#### Y8 · Onaylanan PDF sonradan değiştirilebiliyor — 2–3 gün

İmzalı yükleme adresiyle yazılan dosya, alıcıya sunulan dosyanın kendisi. İmza geçerliyken aynı anahtara tekrar yazılırsa kaydedilen özet ve doğrulanan içerik artık teslim edilenle uyuşmayabilir. Önizlemede yardımcı PUT da yalnız anahtar biçimini denetliyor. Gerçek bir değiştirme doğrulanmadı.

**Kanıt** — `src/services/admin/upload.service.ts:56–59,73–85,104–107,142–143` önce `signPut(policy.bucket, key, type)` sonra `setVariantPdf(..., { key: input.key, ... })` kullanıyor. `src/services/payments/delivery.service.ts:116–121` yeniden özet doğrulamadan `store.get(file.pdfR2Key)` çağırıyor.

**Düzeltme** — İmzayı özel geçici alana verin. Tek kullanımlık yükleme kaydını yöneticiye, türe ve hedefe bağlayın. Kontrol edilecek kopyayı yeni, istemciye yazma izni verilmeyen anahtara alın. Kopyanın kendisi doğrulandıktan sonra D1’e bağlayın. Büyük PDF’yi belleğe almadan akıtın.

```ts
const finalKey = prefix + deps.newId() + '.' + EXTENSIONS[type];
await deps.staging.copyVersion(input.key, etag, policy.bucket, finalKey);
const verified = await verifyStoredFile(store, finalKey, policy);
if (!verified) return { ok: false, error: 'type' };
await deps.products.setVariantPdf(input.entityId, { key: finalKey, ...verified }, audit);
```

#### Y9 · İndirme başlamadan hak düşüyor — ½–1 gün

Dosya bulunamazsa alıcı 404 görüyor ama on hakkından biri gidiyor. Yalnız başlık isteyen HEAD isteği de GET yoluna girebiliyor. İmzada baskı kimliği doğrulansa da son sayaç sorgusu bu kimlikle eşleştirmiyor.

**Kanıt** — `src/services/payments/delivery.service.ts:109–121` içinde `consumeDownload(check.orderId)` dosya sorgusundan önce. `src/repositories/orders.ts:163–169`, `src/db/schema.ts:169–172`, `src/app/api/download/[token]/route.ts:13–24` ve kurulu `node_modules/next/dist/server/route-modules/app-route/helpers/auto-implement-methods.js:36–42` içinde `methods.HEAD = handlers.GET`. `src/services/payments/delivery.service.test.ts:101–106` yalnız 404’ü kontrol ediyor.

**Düzeltme** — İmzadan ve hız kontrolünden sonra baskı dosyasını açın. Akışı vermeden hemen önce tek koşullu UPDATE ile sipariş, baskı, ödeme, inceleme ve kota kontrolünü yapın. Hak yoksa akışı iptal edin. Bağlantının aktarım ortasında kopması ayrı bir durumdur.

```ts
// Route Handler
export function HEAD() {
  return new Response(null, { status: 405, headers: { Allow: 'GET' } });
}
// Serviste, dosya check.variantId ile bulunup açıldıktan sonra
if (!(await deps.orders.consumeDownload(check.orderId, check.variantId))) {
  await obj.body.cancel();
  return { status: 403, error: 'not_entitled' };
}
// Mevcut 404 testine
expect(missing.fake.orders.get(ORDER)?.downloadCount).toBe(0);
```

#### Y10 · Çeviri hazırlanırken kaydedilen insan emeği silinebilir — 1–2 gün

Yönetici İngilizce metni yayımlarken daha önce başlatılmış çeviri biterse, yeni yayın onay sorulmadan taslağa dönüşebilir. Tersi yönde eski açık editör de yeni çeviriyi ezebilir.

**Kanıt** — `src/services/admin/post-translate.service.ts:107–130` başta `if (protectedText && !input.overwrite)` kontrolü yapıyor, sonra `isPublished: false` yazıyor. `src/repositories/admin-posts.ts:236,273–290` normal kayıtta sürüm kontrolü kullanırken yapay zekâ yolunda yalnız `.onConflictDoUpdate(...)` var. Ana yazının sürümü ilerlemiyor.

**Düzeltme** — İlk okumadaki `post.updatedAt` değerini çeviri yazımına taşıyın. Mevcut korumayı ve normal kayıttaki artan sürüm yöntemini kullanın. Çakışmada işlemi geri alıp yeni metni gösterin. Başarıda editöre yeni sürümü döndürün.

```ts
const next = new Date(Math.max(Math.floor(now.getTime() / 1000),
  Math.floor(expectedUpdatedAt.getTime() / 1000) + 1) * 1000);
await db.batch([
  guardUpdatedAt(db, 'posts', postId, expectedUpdatedAt),
  db.update(posts).set({ updatedAt: next }).where(eq(posts.id, postId)),
  translationUpsert, auditInsert(db, audit)
]);
```

### Orta

#### O1 · İngilizce ve Arapça kategori adları boş — ½–1 gün

On iki kategorinin tamamı iki dilde de boş. Arşiv Türkçe gösterirken favorilerde kategori adı kaybolabiliyor. Yazarın yerel tanıtımı boşsa Türkçesi görünüyor.

**Kanıt** — `messages/en.json:70–81` ve `messages/ar.json:70–81` içinde `"ekmekler": ""`. `src/i18n/category-label.ts:11–19` içinde `t(key) || fallback(key)`, `src/components/recipe/FavoritesList.tsx:21–28` içinde `k ? tc(k) : ''`, `src/services/settings/author.service.ts:51` içinde `a.bio[locale] || a.bio.tr`. Ayrıca üç sözlükte `Admin.admins.errors` altında 382–383. satırlarda boş değerler var. Bunların kullanıcıya gösterildiği doğrulanmadı.

**Düzeltme** — 24 kategori çevirisini tamamlayın. Eksik biyografiyi ilgili dilde gizleyin. Yayın öncesi sözlük testine ekleyin.

```ts
for (const messages of [en, ar]) {
  expect(Object.keys(messages.Categories).sort()).toEqual(Object.keys(tr.Categories).sort());
  for (const label of Object.values(messages.Categories)) expect(label.trim()).not.toBe('');
}
```

#### O2 · Dil değiştirince tarif kaybolabiliyor — 1 gün

Türkçe ve İngilizce adresleri farklı tariflerde menü sadece dil önekini değiştiriyor. Ziyaretçi 404’e veya aynı adresi kullanan başka bir yazıya gidebilir. Yayındaki içerikte böyle bir çift bulunduğu doğrulanmadı.

**Kanıt** — `src/components/layout/LocaleSwitcher.tsx:12–24` içinde `href={pathname}`. `src/app/[locale]/blog/[slug]/page.tsx:67–69` doğru dil adreslerini `article.alternates` ile zaten oluşturuyor. `src/repositories/posts.ts:175–181` adresleri yazı kimliğiyle buluyor.

**Düzeltme** — Tarif sayfasının yayımlanmış alternatiflerini ortak dil seçicisine bir sağlayıcıyla aktarın. Çeviri yoksa menüde o dili tarif için devre dışı bırakın. next-intl bağlantısına dil öneksiz yolu verin.

```tsx
const alt = alternates.find(item => item.locale === locale);
if (!alt) return null;
return <Link key={locale} locale={locale} href={'/blog/' + alt.slug}>
  {LOCALE_META[locale].label}
</Link>;
```

#### O3 · Arama tüm arşivi okuyor, kategori listesi her başlık için ayrı sorgu yapıyor — 2–3 gün

Bir arama sonucu sayfası 24 kart gösterse de bütün dilin malzeme listeleri yüklenip metne dönüştürülüyor. Arşivde dolu kategori sayısı N ise kapaklar için sayım dahil 1 + N sorgu var. Üç tarifle bugünkü 503’lerin nedeni olduğu doğrulanmadı.

**Kanıt** — `src/repositories/posts.ts:144–160` içinde `ingredients: postTranslations.ingredientsJson`, `src/services/content/search.ts:59–67` içinde `(await deps.posts.listSearchable(locale)).filter(...)`, `src/services/content/posts.service.ts:149–155` içinde `listPosts(deps, locale, { category, limit: 1 })`.

**Düzeltme** — Kaydederken mevcut `foldText` ile başlık, anahtar kelime ve malzeme adlarının arama metnini üretin. Eski kayıtları da doldurun. Her kelimeyi parametreli `instr` ile ve diğer filtreleri SQL’de uygulayın. Yalnız istenen sayfayı çekin. Kategori için depo katmanında tek pencere sorgusu kullanın.

```ts
const ranked = db.select({
  category: posts.category, image: posts.heroImageKey,
  total: sql<number>`count(*) over (partition by ${posts.category})`.as('total'),
  rn: sql<number>`row_number() over (partition by ${posts.category}
    order by ${posts.publishedAt} desc, ${posts.id})`.as('rn')
}).from(posts).innerJoin(postTranslations, eq(posts.id, postTranslations.postId))
  .where(and(isPublic, eq(postTranslations.locale, locale))).as('ranked');
return db.select().from(ranked).where(eq(ranked.rn, 1));
```

#### O4 · Kategoride 49. tariften itibaren eski yazılara geçiş yok — ½ gün

Ziyaretçi eski tarifi arama veya doğrudan bağlantıyla bulabilir ama kategoriyi gezerek ulaşamaz.

**Kanıt** — `src/app/[locale]/blog/kategori/[category]/page.tsx:36–54` içinde `{ category, limit: 48 }` sabit. `src/services/content/posts.service.ts:126–133` zaten `offset: (page - 1) * limit` destekliyor.

**Düzeltme** — Sayfayı doğrulayın, serviste kategori sayımından son sayfayı hesaplayın ve arşiv altına çevrilmiş önceki/sonraki bağlantılarını ekleyin. Eşit tarihli tarifleri kimlikle sıralayın.

```ts
const pageSchema = z.coerce.number().int().min(1).max(10000).catch(1);
const page = pageSchema.parse((await searchParams).page);
const posts = await listPosts(deps, locale, { category, limit: 48, page });
```

#### O5 · İki ödeme sekmesi aynı sipariş çerezini kullanıyor — 1–2 gün

Aynı tarayıcıda ikinci kitabın ödeme ekranını açan alıcı, ilk ödemeye döndüğünde ikinci kitabın durumunu görebilir. Bu, başka müşterinin siparişine erişim kanıtı değildir.

**Kanıt** — `src/app/api/checkout/route.ts:12–16` içinde `ORDER_COOKIE_NAME` tek ve `Path=/`. `src/services/payments/checkout.service.ts:42–46` sabit `/checkout/success` adresini veriyor. `src/app/api/orders/status/route.ts:11–14` ve `src/app/api/download/token/route.ts:15–18` aynı çerezi okuyor.

**Düzeltme** — Her başlangıçta ayrı rastgele işlem kimliği kullanın. Başarı, sorgulama ve indirme isteklerinde Zod ile doğrulanan bu kimlik ilgili HttpOnly çerezini seçsin. Yetkiyi imzalı çerezden okumaya devam edin. İki sağlayıcının dönüşüne aynı sözleşmeyi uygulayın.

```ts
const flow = deps.newId();
const target = new URL('/' + input.locale + '/checkout/success', deps.siteUrl);
target.searchParams.set('flow', flow);
const cookieName = ORDER_COOKIE_NAME + '_' + flow;
```

#### O6 · Yorum hatası yanlış açıklanıyor, yıldızlar klavyede radyo grubu gibi davranmıyor — ½ gün

Örneğin boşluklardan oluşan bir yorum reddedildiğinde güvenlik doğrulaması açık olan ziyaretçiye yanlışlıkla robot kontrolü hatası gösteriliyor. Puan düğmelerinde ok tuşlarıyla seçim uygulanmamış.

**Kanıt** — `src/app/api/comments/route.ts:8,14–19` iki ayrı hatada 400 veriyor. `src/components/community/CommentForm.tsx:48,62–78` içinde `siteKey ? 'captcha' : 'invalid'`, `[state as 'invalid']` ve `role="radio"` ile yalnız `onClick` var.

**Düzeltme** — Yanıtın hata kodunu ayrıştırın. Mesajlar için `Partial<Record<State, string>>` kullanın. Mevcut fieldset ve legend içinde yerel radyo alanlarına geçin. İsteğe bağlı puanı temizleme seçeneği ekleyin.

```tsx
const failure = z.object({ error: z.string() }).safeParse(await res.json().catch(() => null));
const captcha = failure.success && failure.data.error === 'captcha';
setState(res.status === 429 ? 'rate_limited' : res.status === 400
  ? (captcha ? 'captcha' : 'invalid') : 'error');
// Yıldız döngüsünde
<input type="radio" name="rating" checked={rating === n}
  aria-label={t('stars', { count: n })} onChange={() => setRating(n)} />
```

#### O7 · Eksik ödeme ayarı veya sağlayıcı hatası beklenen uyarıya dönüşmüyor — ½–1 gün

Kullanıcı satın alma düğmesine bastığında geçici kesintiyle eksik kurulum ayırt edilemiyor. İmza ayarı eksikse bağımlılıklar oluşturulurken hata atılıyor. Hata, ödeme servisinin 503 yanıtına ulaşmıyor.

**Kanıt** — `src/app/api/checkout/route.ts:12` içinde `startCheckout(checkoutDeps(), ...)`, `src/services/container.ts:182–189` içinde `getPaymentEnv()`, `src/validators/env.ts:55–66` içinde `throw new EnvValidationError(...)`. `src/services/payments/lemonsqueezy.ts:105` başarısız API yanıtında hata atıyor, `src/services/payments/checkout.service.ts:47–49` yalnız `ProviderNotConfiguredError` yakalıyor.

**Düzeltme** — Servis katmanında bağımlılık üretimini de kapsayan giriş işlevi ekleyin. Sağlayıcı uyarlayıcıları ağ ve geçici yanıt hatalarını ayrı bir tipe çevirsin. Arayüzde sözlükten geçici hata mesajı gösterin.

```ts
try {
  return await startCheckout(makeDeps(), input, opts);
} catch (err) {
  if (err instanceof EnvValidationError)
    return { ok: false, status: 503, error: 'provider_not_configured' };
  if (err instanceof ProviderUnavailableError)
    return { ok: false, status: 503, error: 'provider_unavailable' };
  throw err;
}
```

#### O8 · Sağlık kontrolü eksik veritabanına yeşil ışık veriyor — ½ gün

Panel tabloları veya kitaplık bağlantısı sütunu eksik olsa bile dokuz tablo yeterli sayılıyor. Şemada 14 uygulama tablosu var. Eksik geçiş ancak alıcı veya yönetici ilgili özelliğe ulaştığında fark edilebilir.

**Kanıt** — `src/services/health.service.ts:4,21–24` içinde `EXPECTED_TABLES = 9`, `src/repositories/health.repo.ts:10–16` içinde `count(*)`. `src/db/schema.ts:21–301` ve `src/services/health.service.test.ts:12–22`. Test de aynı sabiti doğru kabul ediyor. Ayrıca `src/app/api/health/route.ts:1–9` doğrudan `createHealthRepo(getDb())` çağırarak CLAUDE.md katman kuralını aşıyor.

**Düzeltme** — Depoda beklenen tablo ve kritik sütunların varlığını denetleyin. Sadece sayıyı 14 yapmak eksik sütunu yakalamaz. Bağımlılıkları container üzerinden verin. 0010 öncesi ve sonrası yerel şemada test edin.

```ts
// repositories/health.repo.ts içinde kritik sütun denetimi örneği
await db.select({ requested: orders.libraryRequestedAt }).from(orders).limit(0);
// services/container.ts
export function healthDeps() {
  return { repo: createHealthRepo(getDb()), env: getEnv() };
}
// app/api/health/route.ts
const report = await checkHealth(healthDeps());
```

#### O9 · Kitap sayfası olmayan dil sürümlerini arama motorlarına önerebiliyor — ½–1 gün

Yalnız İngilizce metni ve baskısı olan bir kitap Türkçe ve Arapçada açılamazken sayfa üç dilin tamamına bağlantı bildiriyor. Ayrıca göreli dil adresleri için ortak site kökü belirtilmemiş. Üretilen son HTML’de hangi alan adının çıktığı doğrulanmadı.

**Kanıt** — `src/app/[locale]/ebooks/[slug]/page.tsx:24–34` içinde `routing.locales.map(...)`, `src/services/catalog/catalog.service.ts:54–61` içinde `if (!translation || !variant) return null`. `src/services/seo/sitemap.service.ts:37–44` yalnız uygun dilleri ekliyor. `src/app/[locale]/layout.tsx:30–39` içinde `metadataBase` yok.

**Düzeltme** — Site haritası ve sayfa aynı uygun dil listesini kullansın. Kökü doğrulanmış `SITE_URL` üzerinden alın.

```ts
const base = new URL(contentDeps().siteUrl);
return {
  metadataBase: base,
  alternates: { languages: Object.fromEntries(availableLocales.map(l =>
    [l, new URL('/' + l + '/ebooks/' + ebook.slug, base).href])) }
};
```

#### O10 · Hız sınırı bağlantısı eksikse koruma sessizce kalkıyor — ½ gün

Giriş kodu, yorum ve bülten gibi uçlarda servis hız sınırını çağırsa bile eksik bağlantıda her isteğe izin veriliyor. Mevcut iki yapılandırmada da beş sınır tanımlı. Uzakta eksik oldukları doğrulanmadı. Yeni canlı ortam tanımlanırken bu hatayı yakalamak önemli.

**Kanıt** — `src/lib/cloudflare/rate-limit.ts:9–14` içinde `if (!binding) return true`. `wrangler.jsonc:36–40,83–87` yerel ve önizleme tanımları. `src/services/admin/account.service.ts:59,78,101,117` bu karara güveniyor.

**Düzeltme** — Canlı yapılandırmanın yüklenmesi sırasında gerekli bağlantıları denetleyin. Eksikse dağıtımı engelleyin ve sağlık kontrolünde 503 üretin. Yerel testlerde açıkça sahte sınırlayıcı verin.

```ts
// lib/cloudflare içinde
const b = getBindings();
const limitsReady = Boolean(b.LOGIN_LIMITER && b.CHECKOUT_LIMITER &&
  b.SUBSCRIBE_LIMITER && b.COMMENT_LIMITER && b.DOWNLOAD_LIMITER);
```

### Düşük

#### D1 · Yazar fotoğrafının yolu önizleme filtresinden geçmiyor — 1–2 saat

Fotoğraf panelde kayıtlı olsa da önizleme ziyaretçisine kırık görsel çıkabilir. Üretim medya alan adı bu yardımcı yolu kullanmıyor.

**Kanıt** — `src/services/admin/upload-policy.ts:44–45,64–76` içinde `'site/author/'`, `src/services/settings/author.service.ts:52` içinde `mediaUrl(...)`, `src/services/media/dev-media.service.ts:8–15` içinde `(posts|products)`. `src/app/media/[...key]/route.ts:7–8` eşleşmezse 404 döndürüyor.

**Düzeltme** — Mevcut örnek içerik yollarını koruyun, sadece üretilen medya anahtarlarını ekleyin. Y7’deki içerik türü kontrolü de geçerli olsun.

```ts
if (deps.environment === 'production') return null;
if (!MEDIA_KEY.test(key) && !isGeneratedKey('media', key)) return null;
```

#### D2 · Ziyaretçi sayfası yönetim çevirilerini de taşıyor — 2–4 saat

Türkçe sözlüğün sıkıştırılmamış JSON gösteriminde 41.262 karakterin 22.845’i yönetim bölümüne ait. Bunlar arayüz metinleri. Gizli veri bulunduğu anlamına gelmiyor. Gerçek aktarım boyutu ve CPU kazancı doğrulanmadı.

**Kanıt** — `src/i18n/request.ts:12–15` içinde `messages: messages.default` ve `src/app/[locale]/layout.tsx:78` içinde sınırsız `<NextIntlClientProvider>`. Panelin kendi sağlayıcısı `src/app/admin/layout.tsx:22–27` içinde.

**Düzeltme** — Ziyaretçi düzeninden yönetim sözlüğünü çıkarın. Paneli değiştirmeyin.

```tsx
const { Admin: _admin, ...publicMessages } = await getMessages({ locale });
<NextIntlClientProvider messages={publicMessages}>{children}</NextIntlClientProvider>
```

#### D3 · Yükleme anahtarı için yalnız testte kullanılan ikinci ad var — 15 dakika

Ziyaretçiye görünen bir hata yok. Testin farklı bir güvenlik denetimini kapsadığı sanılabilir. Bültenin `prepareUnsubscribeToken` yardımcısı da uygulama içinden çağrılmıyor, ancak mimari belgede gelecek kampanyalara ayrıldığı için kaldırılmasını önermiyorum.

**Kanıt** — `src/services/admin/upload.service.ts:131–143` içinde `export { isGeneratedKey as isDevUploadKey }`. Uygulama `isGeneratedKey` kullanıyor. İkinci ad yalnız `src/services/admin/admin-services.test.ts:15,359–360` içinde tüketiliyor. Bülten yardımcısı `src/services/newsletter/subscribe.service.ts:58–63`.

**Düzeltme** — Takma dışa aktarımı kaldırın. Test doğrudan gerçek politikayı çağırsın.

```ts
import { isGeneratedKey } from './upload-policy';
expect(isGeneratedKey('media', 'ebooks/invalid.pdf')).toBe(false);
```

## 4. Yayına çıkmadan önce yapılacaklar

### Kod ve teknik doğrulama

1. [ ] **Ortamları ayırın.** K1–K2 kontrollerini dağıtıma bağlayın. Yönetici kodu, yenileme ve kitaplık adreslerinin günlüklerde görünmediğini sahte verilerle sınayın. Canlı ayarlarda test ödeme yolunun 404 verdiğini doğrulayın.
2. [ ] **Paneli ve dosyaları koruyun.** Y6–Y8 için eşzamanlı giriş, onaysız yükleme, yanlış dosya türü, tekrar yazma ve yetkisiz erişim testlerini tamamlayın. Yönetici çıkarılınca eski oturumun reddedildiğini denetleyin. Y10 için çeviri sürerken elle yayın yapmayı sınayın.
3. [ ] **Tarif yayınına hazırlanın.** Sağlık kontrolünü 0010’a göre düzeltin. Y1 ve O3 sonrası üç dilde ana sayfa, arşiv ve tarif için aynı trafik dizisini tekrarlayın. Önbellekte yayından kaldırılan içeriğin kalmadığını kontrol edin. O1, O2, O6, O9 ve yazar görselini düzeltin.
4. [ ] **Satış için ayrı kabul testi yapın.** Mağaza kapalıyken yeni ödeme reddedilmeli, eski alıcı erişebilmeli. Test ortamında geçerli, bozuk, tekrarlanan, ters sırada gelen ve eşleşmeyen bildirimleri deneyin. İki sekmede iki kitap alın. Sonuçta her tahsilatın tek siparişi, doğru baskısı ve izlenebilir makbuzu olmalı.
5. [ ] **Teslim ve bakım denemesi yapın.** Başarısız e-posta sonrası tekrar gönderimi, eksik PDF’yi, HEAD isteğini, son hakka iki eşzamanlı isteği ve iadeden sonra eski bağlantının reddini sınayın. Günlük temizliği kopya veriyle çalıştırıp kullanılan PDF’nin korunduğunu kontrol edin.
6. [ ] **Sürümü sabitleyin.** Tür, lint, Vitest ve yerel D1 bütünleşme testlerini çalıştırın. Bildirilen altı bağımlılık uyarısını kilit dosyasındaki sürümlerle eşleştirin. OpenNext derlemesinin ardından hangi sürümün önizlendiğini kaydedin. Bu denetimde testlerin geçtiği doğrulanmadı.

### Site sahibinin hazırlayacağı bilgiler ve kararlar

1. [ ] **Hesaplar ve adresler.** Canlı site ve medya alan adını, Cloudflare planını, ayrı depolama kaynaklarını, e-posta gönderen alan adını ve sahip hesabını doğrulayın. Önce sahip girişi ve şifre kurtarmayı deneyin. Ardından Access’in ikinci kapı olarak kalıp kalmayacağına karar verin. Eski değişkenleri kullanan başka servis olmadığını doğrulamadan kaldırmayın.
2. [ ] **İçerik.** Bildirilen üç tarif, bir deneme yazısı ve boş kategoriler uzaktan doğrulanmadı. Panelde deneme içeriğini ayırın. İlk ziyaretçinin izleyebileceği börek, poğaça/açma, ekmek ve baklava tariflerini seçin. İngilizce ve Arapça malzeme, miktar, fırın sıcaklığı ve süreleri insan kontrolünden geçirin.
3. [ ] **Kimlik ve metinler.** Sahibin bildirdiği eksik kimlik ve taslak durumu doğrulanmadı. `/admin/legal` bilgilerini doldurun. Üç dilde gizlilik, bülten onayı, satış ve iade metinlerini gerçek satıcı, sağlayıcı, iletişim ve teslim koşullarıyla yetkin bir hukukçuya kontrol ettirin.
4. [ ] **Anahtarlar ve ödeme hesabı.** Seçilen sağlayıcının canlı mağazasını, API ve bildirim imzasını, indirme imzasını ve ayrı R2 yazma yetkilerini güvenli ayar ekranında tanımlatın. Özel PDF kovasının dışarıdan okunmadığını doğrulatın. Panelde her etkin baskının dosyasını ve sağlayıcı kimliğini eşleştirin. TRY, USD ve SAR vitrin fiyatlarını ödeme ekranıyla karşılaştırın.
5. [ ] **Açılış kararı.** Önce tarif sitesinin küçük bir kitlede hatasız açıldığını görün. Satışı yalnız gerçek alıcı adresinde makbuz, doğru dilde PDF ve kontrollü iade denemesi tamamlandığında açın. Destek taleplerini ve eşleşmeyen ödemeleri kimin izleyeceğini belirleyin.

## 5. Sonraki özellik önerileri

1. **Videodan tarife doğrudan geçiş.** Sahibin bildirdiği Instagram 456 bin ve YouTube 31,8 bin takipçi sayıları doğrulanmadı. En çok izlenen her video için dil seçebilen kalıcı bir tarif bağlantısı oluşturun. Hangi yayının ziyaret ve kitap satışına dönüştüğünü kişisel bilgi toplamadan toplu sayılarla izleyin.
2. **Konuya göre kitap örneği.** Börek tarifinin sonunda aynı kitaptan bir örnek sayfa, içindekiler ve baskı dili sunun. Mevcut kitap kutusunu kullanın. Böylece alıcı ücretsiz tarifin ötesinde ne satın aldığını görür.
3. **Dile göre tarif bülteni.** Mevcut onaylı aboneleri kullanarak önce tek bir tarif serisi deneyin. Yalnız etkin abonelere gönderin. Her iletide mevcut ayrılma mekanizmasını kullanın. İlk ölçüt, gönderilen e-posta sayısı yerine tarife geri dönen okuyucu sayısı olsun.
