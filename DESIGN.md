---
version: alpha
name: Naif-Mutfak-design-system
description: Naif Mutfak için sıcak, mobil öncelikli bir tarif blogu ve tek e-kitap vitrini. Krem zemin (#FBF7F0), koyu kahve mürekkep (#2B2118) ve logodan türeyen terrakota (#B45309) tek vurgu rengi olarak her birincil eylemi ("Satın Al", "Tarifi oku", aktif sekme) taşır; zeytin yeşili ve toprak tonları yardımcı rollerdedir. Başlıklar Plus Jakarta Sans 700/800, metin Inter 400–600, Arapça IBM Plex Sans Arabic; Latin fontlar `latin-ext` alt kümesiyle ç, ğ, ı, İ, ö, ş, ü harflerini eksiksiz gösterir. Fotoğraf öne çıkar, krom sessiz kalır; yumuşak köşeler, hap biçimli butonlar ve yalnızca `transform` + `opacity` ile yapılan kısa animasyonlar.

colors:
  primary: "#b45309"
  primary-active: "#92400e"
  primary-disabled: "#f1dcc4"
  primary-tint: "#f8e7d2"
  brand-logo: "#ee8005"
  primary-error-text: "#b42318"
  primary-error-text-hover: "#8f1c13"
  olive: "#4f5d27"
  olive-tint: "#e8ecd6"
  earth: "#7a5230"
  ink: "#2b2118"
  body: "#4a3f35"
  muted: "#6b5e52"
  muted-soft: "#a89886"
  hairline: "#e6dccd"
  hairline-soft: "#efe7da"
  border-strong: "#8f7f6d"
  canvas: "#fbf7f0"
  surface-soft: "#f5eee3"
  surface-card: "#fffdf9"
  surface-strong: "#ede3d4"
  on-primary: "#ffffff"
  on-dark: "#fbf7f0"
  link: "#92400e"
  scrim: "#1c1612"

colors-dark:
  primary: "#f0a35e"
  primary-active: "#f5b479"
  primary-disabled: "#5a3a1e"
  primary-tint: "#3a2a1c"
  brand-logo: "#ee8005"
  primary-error-text: "#f28b7b"
  primary-error-text-hover: "#f6a598"
  olive: "#a9b87a"
  olive-tint: "#2c3120"
  earth: "#d2a47a"
  ink: "#f3ece0"
  body: "#d9cfc2"
  muted: "#b3a696"
  muted-soft: "#7d6d5c"
  hairline: "#3a3128"
  hairline-soft: "#2f2820"
  border-strong: "#7d6d5c"
  canvas: "#1c1612"
  surface-soft: "#221b16"
  surface-card: "#262019"
  surface-strong: "#2f2820"
  on-primary: "#1c1612"
  on-dark: "#f3ece0"
  link: "#f0a35e"
  scrim: "#000000"

typography:
  display-xl:
    fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif"
    fontSize: clamp(2.125rem, 1.5rem + 2.6vw, 3.75rem)
    fontWeight: 800
    lineHeight: 1.06
    letterSpacing: -0.035em
  display-lg:
    fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif"
    fontSize: clamp(1.75rem, 1.35rem + 1.8vw, 2.75rem)
    fontWeight: 800
    lineHeight: 1.1
    letterSpacing: -0.03em
  display-md:
    fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif"
    fontSize: clamp(1.5rem, 1.3rem + 1vw, 2rem)
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: -0.02em
  display-sm:
    fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif"
    fontSize: 21px
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: -0.015em
  title-md:
    fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif"
    fontSize: 18px
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: -0.01em
  title-sm:
    fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif"
    fontSize: 16px
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: 0
  price-display:
    fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif"
    fontSize: 32px
    fontWeight: 800
    lineHeight: 1.1
    letterSpacing: -0.02em
  body-lg:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: 18px
    fontWeight: 400
    lineHeight: 1.75
    letterSpacing: 0
  body-md:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: 0
  body-sm:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: 0
  caption:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 1.4
    letterSpacing: 0
  caption-sm:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1.4
    letterSpacing: 0
  badge:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: 0
  micro-label:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 1.33
    letterSpacing: 0
  eyebrow:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: 0.08em
    textTransform: uppercase
  button-md:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: 0
  button-sm:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: 0
  link:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: inherit
    fontWeight: 500
    lineHeight: inherit
    letterSpacing: 0
  nav-link:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: 0

rounded:
  none: 0px
  xs: 4px
  sm: 8px
  md: 16px
  lg: 20px
  xl: 32px
  full: 9999px

spacing:
  xxs: 2px
  xs: 4px
  sm: 8px
  md: 12px
  base: 16px
  lg: 24px
  xl: 32px
  xxl: 48px
  section: 64px

breakpoints:
  base: 0px
  sm: 640px
  md: 768px
  lg: 1024px
  xl: 1280px

touch:
  min-target: 44px
  comfortable-target: 48px
  min-gap: 8px

motion:
  duration-instant: 150ms
  duration-fast: 200ms
  duration-base: 300ms
  duration-slow: 400ms
  stagger: 60ms
  stagger-max-items: 6
  ease-out: "cubic-bezier(0.2, 0.7, 0.2, 1)"
  ease-standard: "cubic-bezier(0.4, 0, 0.2, 1)"
  distance-rise: 16px
  distance-lift: -4px
  scale-image-hover: 1.04
  scale-press: 0.97

components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.button-md}"
    rounded: "{rounded.full}"
    padding: 14px 24px
    height: 48px
  button-primary-active:
    backgroundColor: "{colors.primary-active}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.full}"
  button-primary-disabled:
    backgroundColor: "{colors.primary-disabled}"
    textColor: "{colors.muted}"
    rounded: "{rounded.full}"
  button-secondary:
    backgroundColor: "{colors.surface-card}"
    textColor: "{colors.ink}"
    typography: "{typography.button-md}"
    rounded: "{rounded.full}"
    padding: 13px 23px
    height: 48px
  button-tertiary-text:
    backgroundColor: transparent
    textColor: "{colors.link}"
    typography: "{typography.button-md}"
    height: 44px
  button-buy:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.button-md}"
    rounded: "{rounded.full}"
    padding: 14px 28px
    height: 52px
  search-pill:
    backgroundColor: "{colors.surface-card}"
    textColor: "{colors.ink}"
    typography: "{typography.body-md}"
    rounded: "{rounded.full}"
    padding: 0 8px 0 20px
    height: 48px
  icon-button-circle:
    backgroundColor: "{colors.surface-strong}"
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
    height: 44px
  icon-button-outline:
    backgroundColor: "{colors.surface-card}"
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
    height: 44px
  top-nav:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.nav-link}"
    height: 64px
  nav-link-active:
    backgroundColor: "{colors.primary-tint}"
    textColor: "{colors.ink}"
    typography: "{typography.nav-link}"
    rounded: "{rounded.full}"
  nav-link-inactive:
    backgroundColor: transparent
    textColor: "{colors.body}"
    typography: "{typography.nav-link}"
  category-strip:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.muted}"
    typography: "{typography.button-sm}"
    height: 48px
  category-tab-active:
    backgroundColor: transparent
    textColor: "{colors.ink}"
    typography: "{typography.button-sm}"
    rounded: "{rounded.none}"
    height: 48px
  category-tab-inactive:
    backgroundColor: transparent
    textColor: "{colors.muted}"
    typography: "{typography.button-sm}"
    height: 48px
  category-tab-indicator:
    backgroundColor: "{colors.primary}"
    height: 3px
    rounded: "{rounded.full}"
  recipe-card:
    backgroundColor: "{colors.surface-card}"
    textColor: "{colors.ink}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.lg}"
  recipe-card-photo:
    rounded: "{rounded.md}"
    aspectRatio: "4 / 3"
  category-badge:
    backgroundColor: "{colors.surface-card}"
    textColor: "{colors.ink}"
    typography: "{typography.badge}"
    rounded: "{rounded.full}"
    padding: 6px 12px
  recipe-meta-chip:
    backgroundColor: "{colors.surface-soft}"
    textColor: "{colors.body}"
    typography: "{typography.micro-label}"
    rounded: "{rounded.full}"
    padding: 4px 10px
  video-recipe-block:
    backgroundColor: "{colors.surface-card}"
    textColor: "{colors.ink}"
    typography: "{typography.body-md}"
    rounded: "{rounded.xl}"
    padding: 16px
  video-facade:
    backgroundColor: "{colors.scrim}"
    rounded: "{rounded.md}"
    aspectRatio: "16 / 9"
  video-play-button:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.full}"
    height: 64px
  article-header:
    backgroundColor: transparent
    textColor: "{colors.ink}"
    typography: "{typography.display-xl}"
  article-body:
    backgroundColor: transparent
    textColor: "{colors.body}"
    typography: "{typography.body-lg}"
    maxWidth: 68ch
  reading-time:
    backgroundColor: transparent
    textColor: "{colors.muted}"
    typography: "{typography.caption}"
  author-card:
    backgroundColor: "{colors.surface-soft}"
    textColor: "{colors.ink}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.lg}"
    padding: 24px
  ebook-sale-block:
    backgroundColor: "{colors.surface-card}"
    textColor: "{colors.ink}"
    typography: "{typography.body-md}"
    rounded: "{rounded.xl}"
    padding: 24px
  ebook-cover:
    rounded: "{rounded.sm}"
    aspectRatio: "3 / 4"
  price-display:
    backgroundColor: transparent
    textColor: "{colors.ink}"
    typography: "{typography.price-display}"
  delivery-note:
    backgroundColor: "{colors.olive-tint}"
    textColor: "{colors.ink}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.md}"
    padding: 12px 16px
  servings-stepper-cell:
    backgroundColor: transparent
    textColor: "{colors.ink}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.full}"
    height: 44px
  servings-stepper-cell-selected:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.on-dark}"
    rounded: "{rounded.full}"
  text-input:
    backgroundColor: "{colors.surface-card}"
    textColor: "{colors.ink}"
    typography: "{typography.body-md}"
    rounded: "{rounded.sm}"
    padding: 14px 12px
    height: 52px
  footer-light:
    backgroundColor: "{colors.surface-soft}"
    textColor: "{colors.ink}"
    typography: "{typography.body-sm}"
    padding: 48px 16px
  footer-link:
    backgroundColor: transparent
    textColor: "{colors.ink}"
    typography: "{typography.body-sm}"
    height: 44px
  legal-band:
    backgroundColor: "{colors.surface-soft}"
    textColor: "{colors.muted}"
    typography: "{typography.caption-sm}"
---

## Overview

Naif Mutfak, ev mutfağından çıkan tarifleri anlatan bir blog ve tek bir e-kitabın satıldığı küçük bir vitrindir. Sitenin işi iki şeydir: ziyaretçinin bir tarifi **bulup mutfakta rahatça uygulaması** ve beğendiyse **e-kitabı satın alması**. Tasarım bu iki işe hizmet eder; geri kalan her şey sessizdir.

Zemin saf beyaz değil, **krem** (`{colors.canvas}` — #FBF7F0); metin siyah değil, **koyu kahve** (`{colors.ink}` — #2B2118). Tek vurgu rengi logodan türeyen **terrakota** (`{colors.primary}` — #B45309): "Satın Al", "Tarifi oku", aktif kategori sekmesinin alt çizgisi ve metin içi linkler. Logonun kendi turuncusu (`{colors.brand-logo}` — #EE8005) yalnızca dekoratif yüzeylerde (logo, e-kitap kapağı, ışıltı katmanları) kullanılır; metin rengi olarak kontrastı yetersizdir. **Zeytin yeşili** (`{colors.olive}`) başarı ve "teslimat" mesajlarını, **toprak** (`{colors.earth}`) ikincil etiketleri taşır.

Başlıklar **Plus Jakarta Sans** 700/800, metin **Inter** 400–600. İkisi de `latin-ext` alt kümesiyle yüklenir, böylece "Peynir, Turşu & Konserve", "Poğaça, Açma & Çörek", "İçecekler" gibi başlıklarda Türkçe harflerin tamamı doğru görünür. Arapça arayüzde (`ar`, RTL) üç rol de **IBM Plex Sans Arabic**'e geçer.

Şekil dili yumuşaktır: hap biçimli butonlar (`{rounded.full}`), 20px köşeli tarif kartları (`{rounded.lg}`), 16px köşeli görseller (`{rounded.md}`). Derinliği gölge değil fotoğraf ve krem üstünde hafifçe açık kart yüzeyi (`{colors.surface-card}`) verir.

**Key Characteristics:**
- Tek vurgu rengi: `{colors.primary}` (#B45309) her birincil eylemi taşır ve bir ekranın %10'undan azını kaplar. E-kitap satış bloğu tek istisnadır.
- Logo: `public/brand/logo-{96,192}.webp`, turuncu daire içinde "NAİF MUTFAK" yazısı. Yanında "Naif Mutfak" kelime markası (Jakarta 800, her dilde soldan sağa) yer alır. Logo yeniden çizilmez, renklendirilmez, gölge almaz.
- Kategori sekmeleri: yatayda kaydırılabilen tek satır, aktif sekmenin altında kayan 3px terrakota çizgi (`{component.category-tab-indicator}`).
- Tarif kartları fotoğrafla başlar: 4:3 görsel, sol-üstte (`start`) kategori etiketi, altında süre ve zorluk çipleri, ardından başlık.
- Video tarifler YouTube kanalından (`@naifmutfak4255`) gelir ve **asla kendiliğinden oynamaz**. Önce bir kapak görseli ve oynat düğmesi görünür; oynatıcı yalnızca tıklamayla yüklenir.
- Tek e-kitap: kapak, fiyat, "Satın Al" ve teslimat notu ("Ödemeden sonra PDF e-postanıza gönderilir") tek blokta bulunur.
- Mobil öncelikli: tasarım 360px genişlikte başlar, yukarıya doğru genişler. Her dokunma alanı en az 44×44px'tir.
- Hareket kısa ve hafiftir: 150–400ms, yalnızca `transform` ve `opacity`. `prefers-reduced-motion` açıksa kayma, büyüme ve kalkma efektleri tamamen kapanır.
- Açık ve koyu tema aynı token adlarını kullanır; koyu tema değerleri `colors-dark` altında tanımlıdır.

## Colors

Tüm metin/zemin çiftleri WCAG 2.2 AA'yı karşılar: normal metin ≥ 4.5:1, büyük metin (≥ 24px ya da ≥ 19px kalın) ve arayüz sınırları ≥ 3:1. Oranlar aşağıda her token'ın yanında verilmiştir.

### Brand & Accent
- **Terrakota** (`{colors.primary}` — #B45309): Birincil butonlar, "Satın Al", aktif sekme çizgisi, odak halkası. Beyaz yazı üzerinde 5.0:1, kremde metin olarak 4.7:1. `{colors.surface-soft}` üzerinde metin olarak kullanılmaz (4.4:1); orada `{colors.link}` kullanılır.
- **Terrakota Koyu** (`{colors.primary-active}` — #92400E): Basılı/hover durumu ve krem, açık yüzey veya `{colors.primary-tint}` üzerindeki tüm terrakota metinler. Kremde 6.6:1, beyaz yazıyla 7.1:1.
- **Terrakota Pasif** (`{colors.primary-disabled}` — #F1DCC4): Devre dışı buton zemini. Üzerindeki yazı `{colors.muted}` olur, imleç `not-allowed`.
- **Terrakota Açık** (`{colors.primary-tint}` — #F8E7D2): Aktif menü linki zemini, alıntı kutusu, adım numarası daireleri. Mürekkep 13.0:1.
- **Logo Turuncusu** (`{colors.brand-logo}` — #EE8005): Yalnızca logo, e-kitap kapağı ve dekoratif ışıltılar. Kremde 2.6:1 olduğu için **hiçbir zaman metin ya da ikon rengi değildir**.
- **Zeytin** (`{colors.olive}` — #4F5D27): Başarı, tamamlanan adım, teslimat notu ikonu. Kremde 6.7:1.
- **Zeytin Açık** (`{colors.olive-tint}` — #E8ECD6): Teslimat notu zemini, işaretlenmiş malzeme satırı. Mürekkep 13.1:1, zeytin 5.9:1.
- **Toprak** (`{colors.earth}` — #7A5230): İkincil etiketler, yazar satırı, dekoratif ayırıcı ikonlar. Kremde 6.4:1.

### Surface
- **Krem** (`{colors.canvas}` — #FBF7F0): Bütün public sayfaların zemini.
- **Açık Yüzey** (`{colors.surface-soft}` — #F5EEE3): Footer, yazar kartı, meta çipleri, devre dışı alanlar.
- **Kart** (`{colors.surface-card}` — #FFFDF9): Tarif kartı, e-kitap bloğu, video bloğu, input. Kremden çok az açık olduğu için kartı gölgesiz ayırır.
- **Güçlü Yüzey** (`{colors.surface-strong}` — #EDE3D4): Dairesel ikon butonları, iskelet yükleme blokları. Üzerinde `{colors.muted}` 4.9:1.

### Hairlines & Borders
- **Çizgi** (`{colors.hairline}` — #E6DCCD): Varsayılan 1px ayırıcı. Kart kenarı, footer sütunları, sekme şeridinin alt çizgisi. Dekoratiftir, kontrast şartı yoktur.
- **Yumuşak Çizgi** (`{colors.hairline-soft}` — #EFE7DA): Uzun yazı içindeki bölüm ayırıcıları.
- **Güçlü Kenar** (`{colors.border-strong}` — #8F7F6D): Input ve checkbox kenarları. Kremde 3.6:1 (arayüz bileşeni için ≥ 3:1 şartını karşılar).

### Text
- **Mürekkep** (`{colors.ink}` — #2B2118): Başlıklar, birincil metin, menü linkleri. Kremde 14.8:1. Saf siyah kullanılmaz.
- **Gövde** (`{colors.body}` — #4A3F35): Uzun yazı paragrafları, tarif adımları. Kremde 9.6:1.
- **Soluk** (`{colors.muted}` — #6B5E52): Okuma süresi, tarih, pasif sekme, kart meta satırı. Kremde 5.9:1, açık yüzeyde 5.3:1.
- **Soluk Pasif** (`{colors.muted-soft}` — #A89886): Yalnızca devre dışı ve dekoratif öğeler (2.6:1). Okunması gereken metinde kullanılmaz.
- **Link** (`{colors.link}` — #92400E): Metin içi linkler, altı çizili. Kremde 6.6:1.
- **Birincil Üstü** (`{colors.on-primary}` — #FFFFFF): Terrakota buton yazısı.

### Semantic
- **Hata** (`{colors.primary-error-text}` — #B42318): Form doğrulama ve ödeme hataları. Kremde 6.2:1. Hata yalnızca renkle değil, ikon ve metinle de belirtilir.
- **Hata Hover** (`{colors.primary-error-text-hover}` — #8F1C13): Hata linklerinin hover durumu.
- **Başarı**: `{colors.olive}` metin + `{colors.olive-tint}` zemin.

### Scrim
- **Perde** (`{colors.scrim}` — #1C1612, %55 opaklık): Mobil menü ve dil seçici gibi kaplamaların arkası. Hex tabandır, opaklık çizimde uygulanır.

### Dark Theme
Koyu tema `prefers-color-scheme: dark` ile ya da kullanıcının seçimine göre `<html data-theme="dark">` ile açılır. Token adları aynıdır, değerler `colors-dark` bloğundan gelir.

| Token | Koyu değer | Kontrast |
|---|---|---|
| `canvas` | #1C1612 | — |
| `surface-card` | #262019 | — |
| `surface-strong` | #2F2820 | — |
| `ink` | #F3ECE0 | zeminde 15.3:1 |
| `body` | #D9CFC2 | zeminde 11.6:1 |
| `muted` | #B3A696 | zeminde 7.5:1, kartta 6.8:1 |
| `primary` | #F0A35E | buton yazısı #1C1612 ile 8.6:1; kartta metin olarak 7.8:1 |
| `primary-active` | #F5B479 | koyu yazıyla 10.0:1 |
| `primary-tint` | #3A2A1C | üzerinde mürekkep 11.7:1, terrakota 6.6:1 |
| `olive` | #A9B87A | zeminde 8.4:1 |
| `primary-error-text` | #F28B7B | zeminde 7.5:1 |
| `border-strong` | #7D6D5C | zeminde 3.6:1 |

Koyu temada birincil butonun yazısı **beyaz değil koyu** olur (`{colors-dark.on-primary}` — #1C1612). Fotoğraflar karartılmaz. Logo dairesi zaten turuncu zeminli olduğu için iki temada da aynı dosya kullanılır.

## Typography

### Font Family
- **Başlık** (display, H1–H3, fiyat, kelime markası): Plus Jakarta Sans 700/800.
- **Metin ve arayüz** (paragraf, buton, form, meta): Inter 400/500/600.
- **Arapça** (`ar`, RTL): IBM Plex Sans Arabic 400–700 her iki rolün yerine geçer. Harf aralığı 0 olur, satır yüksekliği artar (`body` 1.9).

Fontlar `next/font/google` ile kendi sunucumuzdan yüklenir. Alt kümeler `latin` + `latin-ext` (Arapça için `arabic`), `display: swap`. **Türkçe kontrolü:** her yeni font ya da ağırlık eklenmeden önce "Çılgın Şöför İğne Ğ ı İ ö ü ş ç" satırıyla test edilir. Büyük harf dönüşümü `text-transform: uppercase` ile yapılıyorsa öğe `lang="tr"` içinde olmalıdır, yoksa "i" harfi "I" olur ("İ" olması gerekir). İtalik kullanılmaz (Arapçada karşılığı yok).

### Hierarchy

| Token | Size | Weight | Line Height | Letter Spacing | Use |
|---|---|---|---|---|---|
| `{typography.display-xl}` | 34→60px (clamp) | 800 | 1.06 | -0.035em | Ana sayfa başlığı, blog yazısı H1 |
| `{typography.display-lg}` | 28→44px (clamp) | 800 | 1.1 | -0.03em | Kategori sayfası başlığı, e-kitap başlığı |
| `{typography.display-md}` | 24→32px (clamp) | 700 | 1.15 | -0.02em | Bölüm başlıkları ("Son tarifler", "Video tarifler") |
| `{typography.display-sm}` | 21px | 700 | 1.3 | -0.015em | Yazı içi H3, tarif kartı içindeki "Malzemeler" |
| `{typography.title-md}` | 18px | 700 | 1.3 | -0.01em | Tarif kartı başlığı |
| `{typography.title-sm}` | 16px | 700 | 1.3 | 0 | Footer sütun başlıkları |
| `{typography.price-display}` | 32px | 800 | 1.1 | -0.02em | E-kitap fiyatı ("₺349,00") |
| `{typography.body-lg}` | 18px | 400 | 1.75 | 0 | Blog yazısı gövdesi, giriş (dek) |
| `{typography.body-md}` | 16px | 400 | 1.6 | 0 | Arayüz metni, video tarif özeti |
| `{typography.body-sm}` | 14px | 400 | 1.5 | 0 | Kart açıklaması, teslimat notu |
| `{typography.caption}` | 14px | 500 | 1.4 | 0 | Okuma süresi, tarih |
| `{typography.caption-sm}` | 13px | 400 | 1.4 | 0 | Telif satırı |
| `{typography.badge}` | 12px | 600 | 1.2 | 0 | Kategori etiketi |
| `{typography.micro-label}` | 12px | 600 | 1.33 | 0 | Süre / zorluk çipleri |
| `{typography.eyebrow}` | 12px | 600 | 1.2 | 0.08em (büyük harf, yalnızca Latin) | "TARİF", "VİDEO TARİF" üst etiketleri |
| `{typography.button-md}` | 16px | 600 | 1.25 | 0 | Birincil butonlar, "Satın Al" |
| `{typography.button-sm}` | 15px | 600 | 1.3 | 0 | Kategori sekmeleri |
| `{typography.link}` | inherit | 500 | inherit | 0 | Metin içi linkler |
| `{typography.nav-link}` | 15px | 600 | 1.3 | 0 | Üst menü |

### Principles
Başlıklar kalın ve kısa, metin rahat ve okunaklıdır. Gövde metni 16px'in altına inmez; mobilde de blog yazısı 18px kalır, çünkü tarif mutfak tezgâhında, kolun uzunluğu kadar uzaktan okunur. Başlıklarda `text-wrap: balance`, paragraflarda `text-wrap: pretty` kullanılır. 12px yalnızca etiketlerde kullanılır; 12px'in altına inilmez.

Fiyat (`{typography.price-display}`) sistemin tek "yüksek sesli" rakamıdır. Satın alma kararının merkezinde durduğu için bu ağırlığı alır.

Sayılar, fiyatlar ve süreler `Intl.NumberFormat(locale)` ile biçimlenir (`tr` → "₺349,00", "1 sa 20 dk").

### Note on Font Substitutes
Plus Jakarta Sans yüklenemezse sistem yazı tipine (`system-ui`) düşülür; Inter için de aynısı geçerlidir. Her ikisi de Türkçe karakterleri destekler. **Yerine geçecek bir font seçilirken `latin-ext` desteği zorunludur.** "ğ", "ş", "İ" glifleri eksik olan bir font, sistem fontuyla karışık harfler (glif düşmesi) üretir; bu kabul edilmez.

## Layout

### Spacing System
- **Taban birim:** 4px (2px ara adımla).
- **Token'lar:** `{spacing.xxs}` 2px · `{spacing.xs}` 4px · `{spacing.sm}` 8px · `{spacing.md}` 12px · `{spacing.base}` 16px · `{spacing.lg}` 24px · `{spacing.xl}` 32px · `{spacing.xxl}` 48px · `{spacing.section}` 64px.
- **Bölüm boşluğu (dikey):** mobilde `{spacing.xxl}` (48px), `md` ve üstünde `{spacing.section}` (64px).
- **Kart iç boşluğu:** tarif kartı meta bloğu `{spacing.base}` (16px); e-kitap ve video blokları mobilde `{spacing.base}`, `md` üstünde `{spacing.lg}` (24px).
- **Kenar boşluğu (sayfa yan boşluğu):** mobilde 16px, `sm` üstünde 24px, `lg` üstünde 32px.
- **Aralıklar:** kart ızgarasında mobilde 16px, `md` üstünde 24px. Dokunulabilir öğeler arasında en az `{spacing.sm}` (8px).

### Grid & Container
- **Maksimum genişlikler:** sayfa (ana sayfa, kategori listeleri) 1280px; blog yazısı metni 720px (`68ch`); yazı kapak görseli ve e-kitap detayı 1152px.
- **Tarif kartı ızgarası:** mobilde 1 sütun → `sm` 2 → `lg` 3 → `xl` 4 sütun. Satırlar asla yeniden dizilmez, yalnızca sütun sayısı değişir.
- **Video tarif bloğu:** mobilde üstte oynatıcı, altta özet (tek sütun). `lg` ve üstünde 7/5 oranlı iki sütun: oynatıcı `start` tarafında, özet `end` tarafında.
- **E-kitap satış bloğu:** mobilde kapak üstte (en fazla 200px genişlik, ortalı), altında başlık, fiyat, buton, teslimat notu. `md` ve üstünde kapak `start` tarafında (240px), içerik `end` tarafında.
- **Footer:** mobilde tek sütun, `md` üstünde 3 sütun (Keşfet / Kategoriler / Bizi takip edin).

### Whitespace Philosophy
Tarif listeleri sık dizilir (kartlar arası 16–24px), çünkü ziyaretçi göz gezdirip seçer. Yazı sayfası ise geniş nefes alır (paragraflar arası 1em, bölümler arası 48px), çünkü okunur ve uygulanır. Krem zemin boşluğu "boş" değil "sıcak" gösterir; bu yüzden boşluğu doldurmak için dekor eklenmez.

## Elevation

Sistemde iki gölge seviyesi vardır; yüzeylerin çoğu düzdür.

- **Düz (gölgesiz):** sayfa, footer, yazı gövdesi, sekme şeridi. Yüzeylerin %90'ı.
- **Kart (dinlenme):** `0 1px 2px rgb(43 33 24 / 0.05), 0 8px 24px -12px rgb(43 33 24 / 0.12)` — tarif kartı, e-kitap bloğu, video bloğu.
- **Kart (yükselmiş):** `0 2px 4px rgb(43 33 24 / 0.06), 0 20px 40px -16px rgb(43 33 24 / 0.24)` — tarif kartının hover hali, mobil menü, dil seçici açılır listesi.
- **Perde:** `{colors.scrim}` %55 opaklıkla, kaplamaların arkası.

Gölgeler kahve tonundandır (`rgb(43 33 24)`), saf siyah değildir. Koyu temada gölge yerine 1px `{colors-dark.hairline}` kenar kullanılır, çünkü koyu zeminde gölge görünmez. Gölgeler arası geçiş, `box-shadow` animasyonla değiştirilmeden yapılır (bkz. Motion).

## Motion

Hareket bilgi verir, gösteri yapmaz. Bütün animasyonlar şu kurallara uyar:

1. **Süre:** 150–400ms. Gecikmeler dahil hiçbir animasyon 1 saniyeyi geçmez.
2. **Easing:** giriş ve tepkiler için `{motion.ease-out}` = `cubic-bezier(0.2, 0.7, 0.2, 1)`, yer değiştiren göstergeler için `{motion.ease-standard}` = `cubic-bezier(0.4, 0, 0.2, 1)`. `linear` ve zıplayan (bounce, elastic) eğriler kullanılmaz.
3. **Özellikler:** yalnızca `transform` (`translate`, `scale`) ve `opacity`. `width`, `height`, `top`, `left`, `margin`, `padding` ve `box-shadow` animasyonla değiştirilmez. Gölge değişimi, kartın altındaki bir sahte öğenin (`::after`) `opacity`'si ile yapılır.
4. **`will-change`** yalnızca animasyon sürerken eklenir, kalıcı bırakılmaz.
5. **İçerik JS'siz de görünür olmalıdır.** Giriş animasyonları başlangıçta gizli durumu yalnızca `<html class="js">` varken uygular; JS çalışmazsa kartlar doğrudan görünür.
6. **İstisna — ana sayfa açılışı:** ilk ziyarette oynayan buğdaydan ekmeğe giriş animasyonu (`HomeIntro`) toplamda en fazla 6 saniye sürer; tek tek her tween 1 saniyenin altında, ease-out/sine eğrili ve yalnızca transform/opacity'dir. "Geç" düğmesi ve Esc ile atlanır; reduced-motion'da yalnız son kare görünür ve 150ms opacity ile kapanır.

7. **İstisna — ana sayfa yemek sahnesi** Buğday girişi kapanınca `HomeHero` yaklaşık 2,5 saniyede yufkaları serer, peyniri serpiştirir ve üstüne sos sürer. Kısa bir fırın ışığıyla börek kızarır ve metin belirir. Sonraki iki ekran boyunca doğal kaydırma önce açmaların burulmasını, kabarmasını ve pişmesini, ardından baklavanın katlarını, cevizini, kesimini, pişmesini ve şerbetini yönetir. Yalnızca `transform` ve `opacity` değişir. Hareket azaltıldığında, ekran kısa olduğunda veya JavaScript çalışmadığında üç yemek de son hâli ve metniyle alt alta görünür.

### Tokens

| Token | Değer | Kullanım |
|---|---|---|
| `{motion.duration-instant}` | 150ms | Buton basma, renk değişimi |
| `{motion.duration-fast}` | 200ms | Hover kalkışı, sekme metin rengi |
| `{motion.duration-base}` | 300ms | Sekme alt çizgisi kayması |
| `{motion.duration-slow}` | 400ms | Kart fade-up, görsel büyüme, video bloğu girişi |
| `{motion.stagger}` | 60ms | Kartlar arası gecikme |
| `{motion.stagger-max-items}` | 6 | Gecikme alan en fazla kart sayısı |
| `{motion.distance-rise}` | 16px | Fade-up başlangıç kayması |
| `{motion.distance-lift}` | -4px | Hover kalkışı |
| `{motion.scale-image-hover}` | 1.04 | Görsel büyüme (%4) |
| `{motion.scale-press}` | 0.97 | Buton basma |

### Öğe bazında animasyonlar

| Öğe | Tetik | Animasyon | Süre / easing |
|---|---|---|---|
| İçerik kartları (tarif kartı, blog kartı, e-kitap bloğu) | Sayfa açılışı ve kaydırmada görünür alana girince (IntersectionObserver, `threshold: 0.15`, bir kez) | `opacity: 0 → 1`, `translateY(16px) → 0` (aşağıdan yukarı hafifçe belirme) | 400ms, `ease-out`. Kart başına 60ms gecikme, en fazla 6 kart: son kart 300ms gecikme + 400ms = 700ms'de biter. 7. karttan itibaren gecikme 300ms'de sabit kalır. |
| Tarif kartı | `:hover` (yalnızca `@media (hover: hover)`), `:focus-visible` | Kart `translateY(-4px)`; gölge katmanı (`::after`, yükselmiş gölge) `opacity: 0 → 1` | 200ms, `ease-out` |
| Tarif kartı görseli | Kartın hover'ı | `scale(1) → scale(1.04)`; görsel kabı `overflow: hidden` ile kırpılır, köşeler sabit kalır | 400ms, `ease-out` |
| Kategori sekmesi alt çizgisi | Sekme değişimi | Tek gösterge öğesi yeni sekmenin altına kayar: `translateX(x)` + genişlik farkı `scaleX(w / baseW)` (`transform-origin: inline-start`). Konum `offsetLeft` yerine mantıksal başlangıçtan hesaplanır, RTL'de değer ters çevrilir. | 300ms, `ease-standard` |
| Kategori sekmesi metni | Sekme değişimi | Renk `muted → ink` (renk değişimi layout tetiklemez) | 200ms, `ease-out` |
| "Satın Al" butonu | `:active` / pointer-down | `scale(0.97)`, bırakınca `scale(1)` | 150ms, `ease-out` |
| Video tarif bloğu | Görünür alana girince (bir kez) | `opacity: 0 → 1`, `translateY(8px) → 0` | 400ms, `ease-out`, gecikme yok |
| Video oynat düğmesi | Hover | `scale(1) → scale(1.06)` | 200ms, `ease-out` |

### Reduced motion
`@media (prefers-reduced-motion: reduce)` açıkken:

- Fade-up ve video bloğu girişi: kayma yok, kademeli gecikme yok. İçerik ya doğrudan görünür ya da tek seferlik 150ms `opacity` geçişiyle gelir.
- Kart hover kalkışı ve görsel büyüme: **kapalı.** Hover yalnızca başlığın rengini `{colors.link}` yapar.
- Sekme alt çizgisi: kaymaz, yeni sekmenin altında anında belirir.
- "Satın Al" basma efekti: ölçek yok; yalnızca zemin `{colors.primary-active}` olur.
- Smooth scroll (`scroll-behavior: smooth`) kapalı; "Tarife geç" anında atlar.
- Uygulama: global olarak `transition-duration` ve `animation-duration` 0.01ms'ye çekilir, gerekli opaklık geçişleri açıkça 150ms ile yeniden tanımlanır.

### Video kuralı (hareketle ilgili)
YouTube oynatıcısı **otomatik başlamaz ve kendiliğinden ses çıkarmaz**: sayfa açılışında da, kaydırınca da, görünür alana girince de oynamaz. Oynatma yalnızca kullanıcının oynat düğmesine tıklamasıyla başlar (bkz. Video Recipe Block).

## Components

### Ana sayfa yemek sahnesi

`HomeHero` her iki temada da ekranı kaplayan ahşap masa üzerinde yer alır. Metnin altındaki koyu örtü en az 4,5:1 kontrast sağlar. Metin satır başında, tepsi satır sonundadır. Arapçada düzen aynalanır, fotoğrafların ışık yönü korunur. Telefonda tepsi metnin üstündedir. Menü görünür kalır. İlk sahnede sayfanın tek H1’i, tarif bağlantısı, mağaza açıksa e-kitap bağlantısı ve küçük bir satırda peynirli tepsi böreği yer alır. Börek, tereyağlı açma ve cevizli ev baklavası sırasıyla Börek ve Katmer, Ekmekler ve Tatlılar kategorilerine bağlanır. Alt şeritte en az 44 × 44 piksellik üç yemek düğmesi, etkin seçim göstergesi ve kaydırma ipucu bulunur. Öne çıkan tarif ayrı bir karttır.

Sunucu, katmanları kırpılmış fotoğrafların oranlarına göre 1000 × 900 birimlik ortak bir alana yerleştirir. `HeroStage` yalnızca hareket açıkken ve yeterli alan varsa sahneyi başlığın altında sabitler. Kaydırma ya da yemek seçimi ilk animasyonun bitmesini beklemez.

### Buttons

**`button-primary`** — Terrakota zemin, beyaz yazı, hap biçimi (`{rounded.full}`), 48px yükseklik, 14×24px dolgu, 600 ağırlık. "Tarifi oku", "Bülten kaydı" gibi birincil eylemler. Hover'da zemin `{colors.primary-active}` olur.

**`button-primary-active`** — Basılı durum: zemin `{colors.primary-active}`. Ölçek efekti yalnızca `button-buy` üzerindedir.

**`button-primary-disabled`** — `{colors.primary-disabled}` zemin, `{colors.muted}` yazı, `aria-disabled="true"`.

**`button-secondary`** — Kart zemini, mürekkep yazı, 1px `{colors.border-strong}` kenar, hap biçimi, 48px. "Tüm tarifler", "Vazgeç".

**`button-tertiary-text`** — Zeminsiz, `{colors.link}` renginde, altı çizili. Görünen yüksekliği küçük olsa da tıklama alanı 44px'tir (dikey dolguyla).

**`button-buy`** — "Satın Al". Terrakota zemin, beyaz yazı, hap biçimi, 52px yükseklik, mobilde tam genişlik. Sonunda ok ikonu (`rtl:-scale-x-100`). Basınca `scale(0.97)` (bkz. Motion). Yüklenirken metin yerinde kalır, yanında döner ikon belirir, buton genişliği değişmez. Ekran okuyucu metni ürün adını içerir ("Satın Al: <e-kitap adı>").

**Odak:** tüm etkileşimli öğelerde 2px `{colors.primary}` çerçeve (outline), 3px boşluk. `outline: none` ile kaldırılmaz.

### Search Surface

**`search-pill`** — Tarif arama alanı. Kart zemini, hap biçimi, 48px yükseklik, 1px `{colors.border-strong}` kenar. `start` tarafında büyüteç ikonu, `end` tarafında 44px dairesel temizle düğmesi. Mobilde üst menünün altında tam genişlik; `lg` üstünde menü içinde 320px. Yer tutucu metin: "Tarif ara: mercimek, poğaça…". Arama sonuçları tarif kartı ızgarasında listelenir.

Arama ilk sürümde zorunlu değildir; eklendiğinde bu kurallara uyar.

### Top Navigation

**`top-nav`** — Krem zemin, mobilde 64px, `lg` üstünde 72px yükseklik, altında 1px `{colors.hairline}` çizgi. Kaydırınca sabit kalır (`position: sticky`) ve zemini `canvas / 85%` + arka plan bulanıklığı alır. `start` tarafında logo (40px daire) ve "Naif Mutfak" kelime markası, `end` tarafında dil seçici (TR · EN · ع) ve menü düğmesi.

Menü öğeleri: **Tarifler**, **E-kitap**, **Hakkında** (ayrı bir "Video Tarifler" sayfası eklenirse o da buraya gelir). Öğe sayısı az olduğu için `md` altında hamburger yerine logonun altında yatay kaydırılan ikinci bir satır kullanılır; her link 44px yüksekliğindedir. Menü 5 öğeyi geçerse `lg` altında 44px hamburger düğmesi ve alttan açılan panel (48px öğeler) kullanılır.

**`nav-link-active`** — Mürekkep yazı, `{colors.primary-tint}` hap zemin, `aria-current="page"`.

**`nav-link-inactive`** — `{colors.body}` yazı, zeminsiz. Hover'da `{colors.surface-soft}` zemin.

### Category Tabs

Kategoriler: Ekmekler · Poğaça, Açma & Çörek · Börek & Katmer · Tatlılar · Kekler · Kurabiyeler · Kahvaltılıklar · Ana Yemekler · Pizza & Sokak Lezzetleri · Çorba, Meze & Salata · Peynir, Turşu & Konserve · İçecekler. Liste `messages/*.json` içindeki `Categories` anahtarından gelir; tasarım sabit sayıya bağlı değildir.

**`category-strip`** — Tek satır, yatayda kaydırılır (`overflow-x: auto`, `scroll-snap-type: x proximity`), kaydırma çubuğu gizli. Altında 1px `{colors.hairline}` çizgi. Kaydırılabilir olduğunu göstermek için `end` kenarında 24px'lik krem renk geçişi (gradient) bulunur. İlk sekme her zaman **Tüm kategoriler**'dir ve Tarifler sayfasındaki kategori kartlarına döner.

**`category-tab-active`** / **`category-tab-inactive`** — 48px yükseklik, 16px yatay dolgu, `{typography.button-sm}`. Aktif sekme mürekkep, pasif sekme soluk renktedir. Sekmeler arası boşluk 4px; dokunma alanları üst üste binmez.

**`category-tab-indicator`** — Şeridin altında tek bir 3px terrakota çizgi. Aktif sekmenin altına kayar (bkz. Motion). Sekmeye tıklanınca aktif sekme görünür alanın ortasına kaydırılır.

**Davranış:**
- Her sekme gerçek bir linktir (`/tr/blog/kategori/peynir-tursu-konserve`): yeni sayfa açılır, adres paylaşılabilir, JS'siz çalışır. Bu yüzden rol olarak `tablist` değil, `<nav aria-label="Kategoriler">` içinde `aria-current="page"` kullanılır.
- Kategori sayfası: üstte kategori başlığı (`{typography.display-lg}`) ve tek satır açıklama, altında şerit, altında tarif kartı ızgarası. Boş kategoride "Bu kategoride henüz tarif yok." mesajı ve "Tüm tarifler" butonu görünür.

### Category Cards

**`category-card`** — "Tarifler" sayfasının girişi tarif listesi değil kategori kartlarıdır; tarifler yalnızca kategori sayfasında listelenir. Kart tek bir linktir: 4:3 görsel (kategorideki en yeni tarifin görseli, yoksa tonlu yüzey), kategori adı ve tarif sayısı. Mobilde 2, `lg` üstünde 3, `xl` üstünde 4 sütun. Yalnızca yayımlanmış tarifi olan kategoriler gösterilir. Hover ve belirme davranışı tarif kartıyla aynıdır.

### Listing Cards

Naif Mutfak'ta "listeleme kartı" tarif kartıdır.

**`recipe-card`** — Bütün kart tek bir linktir (başlık linki kartı kaplayacak şekilde genişletilir), kart içinde başka tıklanabilir öğe yoktur. `{colors.surface-card}` zemin, `{rounded.lg}`, 1px `{colors.hairline}` kenar, dinlenme gölgesi.

```
┌──────────────────────────────┐
│ ┌──────────────────────────┐ │
│ │ [Peynir, Turşu & Konserve]│ │ ← category-badge, start/top 12px
│ │          4:3 görsel       │ │
│ └──────────────────────────┘ │
│  ⏱ 45 dk   ▮▮▯ Orta          │ ← recipe-meta-chip × 2
│  Ev Yapımı Lor Peyniri       │ ← title-md, en fazla 2 satır
│  Sütten peynire tek gecede…  │ ← body-sm muted, en fazla 2 satır
└──────────────────────────────┘
```

- **Görsel** (`recipe-card-photo`): 4:3, `{rounded.md}`, kart içinde 8px boşlukla. `loading="lazy"` (ilk satır hariç), `sizes` ızgaraya uygun. Görseli olmayan tarifte kategori rengine göre tonlanmış bir yüzey ve kase ikonu gösterilir; boş gri kutu gösterilmez.
- **Kategori etiketi** (`category-badge`): görselin üstünde, `start` ve üst kenardan 12px içeride. Kart zemini, mürekkep yazı, 12px/600. Etiket kartın içinde ayrı bir link değildir (kartın linkiyle çakışır); kategoriye gitmek sekmeler ve tarif sayfasındaki etiket linkiyle olur.
- **Süre çipi**: saat ikonu + toplam süre ("1 sa 20 dk").
- **Zorluk çipi**: 3 çubuklu gösterge (Kolay ▮▯▯, Orta ▮▮▯, İleri ▮▮▮) + metin. Çubuklar dekoratiftir (`aria-hidden`), metin her zaman yazılır; zorluk yalnızca renkle anlatılmaz.
- **Video rozeti**: tarifin videosu varsa görselin `end`-alt köşesinde 32px dairesel ▶ rozeti (dekoratif, tıklanamaz) ve ekran okuyucu için "Video tarif" metni.
- **Başlık**: `{typography.title-md}`, en fazla 2 satır (`line-clamp`), hover'da `{colors.link}`.
- Hover: kart hafifçe kalkar, görsel %4 büyür (bkz. Motion).

### Video Recipe Block

YouTube kanalı `@naifmutfak4255`'teki videolar sitede "video tarif" olarak gösterilir. Bu blok tarif sayfasında ve ana sayfadaki "Video Tarifler" bölümünde kullanılır.

**`video-recipe-block`** — Kart zemini, `{rounded.xl}`, dinlenme gölgesi. Mobilde tek sütun, `lg` üstünde 7/5 iki sütun.

```
mobil                         lg ve üstü
┌───────────────────────┐     ┌──────────────────────┬────────────────┐
│ ┌───────────────────┐ │     │ ┌──────────────────┐ │ VİDEO TARİF    │
│ │   16:9 kapak      │ │     │ │   16:9 kapak     │ │ Başlık (h3)    │
│ │       (▶)         │ │     │ │      (▶)         │ │ Özet, 3 satır  │
│ └───────────────────┘ │     │ └──────────────────┘ │ ⏱ 45 dk ▮▮▯ Orta│
│ VİDEO TARİF           │     │                      │ • 4 malzeme…   │
│ Başlık                │     │                      │ [Tarifi oku →] │
│ Özet…                 │     │                      │                │
│ ⏱ 45 dk  ▮▮▯ Orta     │     └──────────────────────┴────────────────┘
│ [Tarifi oku →]        │
└───────────────────────┘
```

- **Oynatıcı kapağı** (`video-facade`): sayfa açılışında iframe **yüklenmez**. YouTube küçük resmi (`i.ytimg.com/vi/<id>/hqdefault.jpg`, `loading="lazy"`), üzerinde 64px terrakota oynat düğmesi (`video-play-button`) ve video süresi görünür. Düğme gerçek bir `<button>` öğesidir: `aria-label="<başlık> videosunu oynat"`.
- **Tıklayınca:** kapak, `youtube-nocookie.com/embed/<id>` iframe'i ile değiştirilir. Oynatma, kullanıcının tıklaması sayesinde başlar. Sayfa yüklenirken, kaydırırken veya görünür alana girince **otomatik oynatma yoktur**, sessiz otomatik oynatma da yoktur. `mute=1` ile otomatik başlatma kullanılmaz. Odak iframe'e taşınır.
- **Özet sütunu:** eyebrow "VİDEO TARİF", başlık (`{typography.display-sm}`), 2–3 satır özet, süre ve zorluk çipleri, en fazla 4 öne çıkan malzeme, "Tarifi oku" ikincil butonu (tarif kartına `#recipe` ile atlar).
- **Erişilebilirlik:** iframe `title="<başlık> videosu"`. Altyazı YouTube'dan gelir. Video tarifin yerini tutmaz; adımlar her zaman metin olarak da sayfada bulunur.
- **Gizlilik:** iframe yalnızca tıklamadan sonra yüklendiği için YouTube çerezleri tıklamadan önce yerleşmez.
- **Animasyon:** blok görünür alana girince nazikçe belirir (bkz. Motion).

### Blog Article Layout

Tarif yazısı ve düz blog yazısı aynı düzeni kullanır.

```
[Kategori etiketi linki]                     ← category-badge (link)
Başlık — display-xl, en fazla 3 satır
Giriş (dek) — body-lg, muted, 1–3 cümle
Naif Mutfak · 3 Aralık 2026 · 6 dk okuma      ← reading-time satırı
[Tarife geç ↓]  [▶ Videoyu izle]              ← yalnızca tarif yazısında
┌─────────────── kapak görseli 16:10 ───────────────┐
Gövde metni — 68ch, body-lg
…
[Tarif kartı #recipe]
[E-kitap satış bloğu — en fazla 1 kez, ilk ekranda değil]
[Yazar kartı]
```

- **Başlık** (`article-header`): `{typography.display-xl}`, `text-wrap: balance`. Sayfada tek `<h1>`.
- **Giriş (dek):** `{typography.body-lg}`, `{colors.muted}` değil `{colors.body}` renginde (okunması gerekir), en fazla 60 kelime.
- **Okuma süresi** (`reading-time`): gövde kelime sayısı / 200, yukarı yuvarlanır, en az 1 dk. Tarif kartındaki malzeme ve adımlar sayıma dahil edilmez. "6 dk okuma" biçiminde, tarih ve yazarla aynı satırda, noktalarla ayrılmış (`{typography.caption}`, `{colors.muted}`). Tarih `<time datetime>` ile verilir.
- **İçerik genişliği** (`article-body`): metin `68ch` (≈ 720px); kapak görseli ve tarif kartı 1152px'e kadar taşabilir. Mobilde 16px yan boşluk.
- **Gövde ritmi:** paragraflar arası 1em, H2 öncesi 48px, H3 öncesi 32px. Görseller metin genişliğinde, `{rounded.md}`, altında `{typography.caption}` açıklama. Alıntılar `{colors.primary-tint}` zeminli, `border-s` 3px terrakota.
- **"Tarife geç"**: tarif kartına (`#recipe`) atlar; yapışkan başlık için `scroll-margin-top: 88px`.
- **`author-card`**: yazının sonunda logo, "Naif Mutfak" adı, tek satır tanıtım ve Instagram (`@naifmutfakk`) ile YouTube (`@naifmutfak4255`) linkleri (44px ikon butonları).

### E-book Sale Block

Tek e-kitap satılır. Bu blok e-kitap sayfasında tam haliyle, blog yazısının sonunda ve ana sayfada aynı yapıyla yer alır.

**`ebook-sale-block`** — Kart zemini, `{rounded.xl}`, 1px `{colors.hairline}` kenar, dinlenme gölgesi. Arka planda kapağın arkasından vuran hafif bir logo turuncusu ışıltı (dekoratif, %20 opaklık) bulunabilir.

```
mobil                               md ve üstü
┌─────────────────────────┐         ┌──────────┬──────────────────────────┐
│      ┌──────────┐       │         │┌────────┐│ E-KİTAP                  │
│      │  kapak   │       │         ││ kapak  ││ Başlık (display-lg)      │
│      │   3:4    │       │         ││  3:4   ││ Alt başlık (body-lg)     │
│      └──────────┘       │         ││        ││ 120 sayfa · PDF          │
│ E-KİTAP                 │         │└────────┘│ ₺349,00                  │
│ Başlık                  │         │          │ [   Satın Al →   ]       │
│ Alt başlık              │         │          │ ✓ Ödemeden sonra PDF     │
│ 120 sayfa · PDF         │         │          │   e-postanıza gönderilir │
│ ₺349,00                 │         └──────────┴──────────────────────────┘
│ [      Satın Al →     ] │
│ ✓ Ödemeden sonra PDF    │
│   e-postanıza gönderilir│
└─────────────────────────┘
```

- **Kapak** (`ebook-cover`): 3:4, `{rounded.sm}`, yükselmiş gölge. Mobilde en fazla 200px, `md` üstünde 240px. `alt` metni ürün çevirisinden gelir.
- **Fiyat** (`price-display`): `Intl.NumberFormat(locale, { style: 'currency', currency })`. Türkiye'deki ziyaretçi TRY, yurt dışındaki ziyaretçi USD görür (para birimi sunucuda belirlenir; istemciden fiyat alınmaz). Altında `{typography.caption-sm}` ile "Vergiler ödeme adımında hesaplanır" notu.
- **"Satın Al"** (`button-buy`): mobilde tam genişlik, `md` üstünde en az 240px. Ödeme sağlayıcısının (Merchant of Record) kaplama penceresini açar. Kart, PayPal, Apple Pay ve Google Pay seçenekleri o pencerede sunulur.
- **Teslimat notu** (`delivery-note`): `{colors.olive-tint}` zemin, zeytin onay ikonu, `{typography.body-sm}`: "Ödemeden sonra PDF, e-posta adresinize gönderilir. İndirme bağlantısı 72 saat geçerlidir." Bu not her zaman butonun **hemen altında** durur.
- **Yerleşim:** blog yazısında en fazla bir kez, ilk ekranda değil, malzeme listesinin içinde değil. Ana sayfada tek bölüm olarak.
- **Durumlar:** yükleniyor (buton içinde döner ikon), hata (`{colors.primary-error-text}`, butonun altında, `role="alert"`), stokta yok gibi bir durum yoktur (dijital ürün).

### Listing Detail

Naif Mutfak'ta "detay sayfası" tarif yazısıdır. Tarif kartı (`#recipe`) mevcut `docs/design/editorial-system.md` §4'teki yapıyı izler: süre/porsiyon meta karoları `{colors.surface-soft}` zeminli, malzemeler 44px yüksekliğinde işaretlenebilir satırlar, adımlar `{colors.primary-tint}` daire numaralı (tamamlanınca `{colors.olive}`). Bu belgedeki renk ve boşluk token'ları o yapıya uygulanır.

**`author-card`** — Yazının sonunda, `{colors.surface-soft}` zemin, `{rounded.lg}`, 24px dolgu (bkz. Blog Article Layout).

### Date Picker

Naif Mutfak'ta tarih seçici yoktur. Bu başlık altındaki dairesel hücre kalıbı **porsiyon seçicide** kullanılır.

**`servings-stepper-cell`** — 44×44px daire, `{typography.body-sm}`, zeminsiz, mürekkep yazı. "½×", "1×", "2×", "3×" ön ayarları ve −/+ düğmeleri.

**`servings-stepper-cell-selected`** — Mürekkep zemin, krem yazı, tam daire. Değişiklik `aria-live="polite"` ile duyurulur.

### Forms

**`text-input`** — Kart zemini, 1px `{colors.border-strong}` kenar, `{rounded.sm}`, 52px yükseklik, 14×12px dolgu. Etiket her zaman inputun üstünde görünür (yer tutucu etiket yerine geçmez). Mobil klavye için doğru `type`/`inputmode` (`email`, `search`) verilir. Odakta kenar 2px `{colors.primary}` olur. Hatada kenar `{colors.primary-error-text}` olur, altında ikon + metin, `aria-describedby` ile bağlı. Bülten formunda input ve buton tek bir hap içinde birleşir; mobilde alt alta iner.

### Footer

**`footer-light`** — `{colors.surface-soft}` zemin, üstte 1px çizgi, dikey 48px dolgu. Sütunlar: **Keşfet** (Tarifler, E-kitap, Hakkında), **Kategoriler** (ilk 6 kategori + "Tümü"), **Bizi takip edin**. En üstte logo ve slogan: "Sade malzemelerle, sabırla pişirilen tarifler."

**`footer-link`** — Mürekkep yazı, `{typography.body-sm}`, 44px dokunma yüksekliği.

**Sosyal linkler** — 44px dairesel ikon butonları: Instagram → `https://www.instagram.com/naifmutfakk` (`@naifmutfakk`), YouTube → `https://www.youtube.com/@naifmutfak4255`. Linkler `rel="noopener"` ile yeni sekmede açılır; erişilebilir adı "Instagram hesabımız" ve "YouTube kanalımız"dır.

**`legal-band`** — En altta "© 2026 Naif Mutfak. Tüm hakları saklıdır.", dil seçici, gizlilik ve iade koşulları linkleri. `{colors.muted}`, `{typography.caption-sm}`.

## Responsive Behavior

Tasarım **mobil önceliklidir**: temel stiller 360px genişlik için yazılır, `min-width` medya sorgularıyla genişletilir. `max-width` sorguları kullanılmaz.

| Name | Width | Key Changes |
|---|---|---|
| Base (mobil) | 0–639px | Tek sütun kart ızgarası; üst menü logo + dil seçici + hamburger; kategori şeridi yatay kaydırmalı; video bloğu oynatıcı üstte, özet altta; e-kitap bloğu kapak üstte, "Satın Al" tam genişlik; 16px yan boşluk. |
| sm | ≥ 640px | Kart ızgarası 2 sütun; yan boşluk 24px. |
| md | ≥ 768px | E-kitap bloğu iki sütun (kapak `start`); footer 3 sütun; bölüm boşluğu 64px. |
| lg | ≥ 1024px | Üst menü linkleri görünür, hamburger kalkar; kart ızgarası 3 sütun; video bloğu 7/5 iki sütun; yan boşluk 32px. |
| xl | ≥ 1280px | Kart ızgarası 4 sütun; içerik 1280px'te sabitlenir, kalan genişliği kenar boşlukları alır. |

Kırılım noktaları Tailwind'in varsayılan değerleriyle aynıdır. Bileşenler kendi kabına göre değişiyorsa (ör. video bloğu bir kenar sütununa konursa) container query (`@container`) tercih edilir.

### Touch Targets
- **Her dokunulabilir öğe en az 44×44px'tir** (WCAG 2.5.5 AAA). Görsel boyut küçükse (ör. 20px ikon) tıklama alanı dolguyla 44px'e tamamlanır.
- Birincil butonlar 48px, "Satın Al" 52px, video oynat düğmesi 64px.
- Kategori sekmeleri 48px yükseklik; menü panelindeki öğeler 48px.
- Malzeme satırı checkbox'ları: satırın tamamı tıklanır, en az 44px.
- Bitişik dokunma alanları arasında en az 8px boşluk bulunur; alanlar birbirine binmez.
- Hover'a bağlı bilgi yoktur: hover ile görünen her şey dokunmatik ekranda da görünür ya da gereksizdir.

### Collapsing Strategy
- Menü linkleri `lg` altında alttan açılan bir panele taşınır; panel `{colors.scrim}` perdesi üstünde açılır, odak panel içinde tutulur ve Esc ile kapanır.
- Kategori sekmeleri hiçbir genişlikte alt satıra kırılmaz; her zaman yatay kaydırılır.
- Kart ızgaraları yalnızca sütun sayısını azaltır, kart içi düzen değişmez.
- Video ve e-kitap blokları `lg`/`md` altında iki sütundan dikey yığına geçer; sıra her zaman görsel → metin → eylemdir.
- Mobilde e-kitap sayfasında, ana blok görünür alanın dışına çıkınca altta yapışkan bir çubuk belirir: fiyat + "Satın Al" (52px, güvenli alan `env(safe-area-inset-bottom)` hesaba katılır).

## Do's and Don'ts

### Yapılması gerekenler
- Tek vurgu rengi kullan: birincil eylemler `{colors.primary}`, krem üstündeki terrakota metinler `{colors.link}`.
- Her yeni renk çiftinin kontrastını ölç: metin ≥ 4.5:1, büyük metin ve arayüz sınırları ≥ 3:1. Koyu temayı da ölç.
- Yalnızca mantıksal CSS kullan (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`, `border-s`). Yön bildiren ikonlara `rtl:-scale-x-100` ekle.
- Fontları `latin-ext` ile yükle; yeni başlıkları "Peynir, Turşu & Konserve", "İçecekler" ve "Ğ ı İ ş" ile dene.
- Her dokunma alanını en az 44×44px yap, aralarında 8px boşluk bırak.
- Videoyu kapak görseli + oynat düğmesiyle göster; iframe'i yalnızca tıklamayla yükle.
- E-kitap fiyatını `Intl.NumberFormat` ile yerelleştir; teslimat notunu "Satın Al" butonunun hemen altına koy.
- Animasyonda yalnızca `transform` ve `opacity` kullan, süreyi 150–400ms aralığında tut, `prefers-reduced-motion`'a uy.
- Zorluk ve durum bilgisini renkle birlikte metinle de ver.
- Kategori ve tarif sayfalarını JS'siz de çalışan gerçek linklerle kur.

### Kaçınılması gerekenler
- Logo turuncusunu (#EE8005) metin, ikon ya da ince çizgi rengi olarak kullanma (kremde 2.6:1).
- Saf beyaz zemin veya saf siyah metin kullanma; krem ve kahve tonlarında kal.
- Videoyu otomatik başlatma: sessiz otomatik oynatma da dahil. Sayfa açılışında video penceresi açma.
- `width`, `height`, `top`, `margin`, `box-shadow` animasyonu yapma. Zıplayan easing ve 1 saniyeyi geçen hareket kullanma.
- Kart içine iç içe link veya ikinci bir buton koyma (bütün kart tek linktir).
- "Satın Al"ı ilk ekrana veya malzeme listesinin içine koyma; bir yazıda birden fazla satış bloğu kullanma.
- `ml-*`, `mr-*`, `pl-*`, `pr-*`, `left-*`, `right-*`, `text-left`, `text-right` kullanma.
- Gövde metnini 16px'in, etiketleri 12px'in altına düşürme. İtalik kullanma.
- Kategori sekmelerini birden fazla satıra kırma ya da bir açılır listede (dropdown) saklama.
- Başka bir markanın logosunu, adını, renk kodunu veya yazı tipini kullanma.
- Gerçek olmayan yorum, puan veya "son 3 kopya" gibi sahte aciliyet ögeleri ekleme.

## Known Gaps

- **Koyu tema görselleri:** e-kitap kapağı ve kategori görselsiz yüzeylerinin koyu temadaki tonları, gerçek görsellerle denenmedi.
- **Arapça başlık ölçeği:** IBM Plex Sans Arabic ile `display-xl` satır yüksekliği (1.3) gerçek içerikle doğrulanmalı.
