<div align="center">

<img src="docs/icon.png" width="96" height="96" alt="SkillHub Daily Upload" />

# SkillHub Daily Upload

**Bir MCP beceri kataloğunu her gün onar onar Gumroad'a yükleyen ve her beceriden sonra defterini depoya işleyen bir yükleyici.**

[![Lisans: MIT](https://img.shields.io/github/license/muhammertasci11/skillhub-daily-upload?style=flat-square&label=license)](LICENSE)
![Node.js 18+](https://img.shields.io/badge/Node.js-18%2B-339933?style=flat-square&logo=nodedotjs&logoColor=white)
![Bağımlılık: 0](https://img.shields.io/badge/dependencies-0-1b6a61?style=flat-square)
![Katalog: 832 kayıt](https://img.shields.io/badge/catalog-832%20entries-99331f?style=flat-square)
![Testler: 14 başarılı](https://img.shields.io/badge/tests-14%20passing-1b6a61?style=flat-square)

[Web sitesi](https://muhammertasci11.github.io/skillhub-daily-upload/) &nbsp;·&nbsp; [Depo](https://github.com/muhammertasci11/skillhub-daily-upload) &nbsp;·&nbsp; [Sorunlar](https://github.com/muhammertasci11/skillhub-daily-upload/issues)

[English](README.md) &nbsp;·&nbsp; **Türkçe** &nbsp;·&nbsp; [Deutsch](README.de.md)

</div>

<p align="center">
  <img src="docs/shots/demo.gif" width="880" alt="Terminal kaydı: npm run status 832 katalog kaydı, 487 yüklenen, 345 başarısız ve 0 bekleyen gösteriyor; npm run dry-run aynı toplamları ve bekleyen olmadığını yazıyor." />
</p>

<p align="center"><sub><code>npm run status</code> ve <code>npm run dry-run</code> komutlarının bu depodaki katalog ve deftere karşı gerçek çıktısı. Hiçbir ağ çağrısı yapılmaz.</sub></p>

SkillHub Daily Upload, tek dosyalık bir Node.js betiği ile bir GitHub Actions iş akışından oluşur. Katalog `skills-index.json` içinde yaşar (832 beceri; her birinin klasör adı, görünen adı ve açıklaması vardır), durum ise `upload-progress.json` içinde tutulur (`uploaded`, `failed`, `lastRun`). Betik her çalışmada iki defter listesinin hiçbirinde bulunmayan en fazla on beceri seçer, her birini Gumroad'un `/v2/products` uç noktasına gönderir, defteri her beceriden sonra kaydeder ve istekler arasında 1,5 saniye bekler. İş akışı güncellenen defteri işler; böylece sonraki çalışma yeni durumdan başlar.

Kuyruk şu anda boşalmış durumda: 832 katalog kaydından **487 yüklendi, 345 başarısız, 0 bekliyor**. Bu, `upload-progress.json` içindeki gerçek anlık görüntüdür ve dosya en son `2026-08-08T10:19:33.110Z` zamanında yazılmıştır. Bekleyen bir şey yokken zamanlanmış çalışmalar no-op mesajı basar ve Gumroad API'sine hiç çağrı yapmadan çıkar.

> **Resmî bağlantılar**
>
> - Web sitesi: [muhammertasci11.github.io/skillhub-daily-upload](https://muhammertasci11.github.io/skillhub-daily-upload/)
> - Kod: [github.com/muhammertasci11/skillhub-daily-upload](https://github.com/muhammertasci11/skillhub-daily-upload)
> - Ham veri: [`skills-index.json`](skills-index.json) · [`upload-progress.json`](upload-progress.json)
> - İş akışı: [`.github/workflows/daily-upload.yml`](.github/workflows/daily-upload.yml)

## Neden SkillHub Daily Upload

- **Durum, depodaki bir dosyadır.** Veritabanı, sunucu veya gizli bir imleç yoktur. Katalog ve defter önünüzdeyken kuyruğu kümeler farkıyla tam olarak hesaplayabilirsiniz.
- **Her beceri kaydedilir.** `saveProgress()` defteri her istekten sonra yeniden yazar; yarı yolda ölen bir çalışma tamamladığı her şeyi korur.
- **Araç boş kuyruk konusunda dürüsttür.** Boşalmış kuyruk boş olarak bildirilir — `--status` 0 bekleyen gösterir, `--dry-run` hiçbir çağrı yapılmayacağını söyler ve yükleme döngüsü bir HTTP isteği oluşturmadan döner. Artık 832 becerinin tamamının yüklendiğini iddia etmez.
- **Sıfır bağımlılık.** Yalnızca Node.js yerleşikleri: `fs`, `path`, `https`, `URLSearchParams`. `package.json` hiç bağımlılık bildirmez; Actions kurulum adımının çekeceği bir şey yoktur.
- **Salt okuma incelemesi bedavadır.** `--status` ve `--dry-run` hiçbir dosya yazmaz ve Gumroad API'sini çağırmaz; bir test defterin bayt bayt aynı kaldığını doğrular.
- **Gerçek bir test paketi.** On dört `node:test` vakası argüman ayrıştırmayı, defter özetlerini, durum/dry-run biçimlendirmesini, ilerleme dosyası yazımını, boş kuyruk yolunu ve CLI davranışını kapsar.

## Hızlı başlangıç

**Node.js 18 veya üstü** gerekir. `npm install` gerekmez.

```bash
git clone https://github.com/muhammertasci11/skillhub-daily-upload.git
cd skillhub-daily-upload

npm run status     # katalog + defter toplamları, salt okuma
npm run dry-run    # sıradaki grup önizlemesi, salt okuma
npm test           # 14 node:test vakası
```

Gerçek bir yükleme, Gumroad erişim jetonunu **konumsal argüman** olarak alır:

```bash
node daily-uploader.js "$GUMROAD_ACCESS_TOKEN"
```

PowerShell:

```powershell
node daily-uploader.js $env:GUMROAD_ACCESS_TOKEN
```

Betiğin kendisi hiçbir ortam değişkeni okumaz. GitHub Actions'ta jeton `GUMROAD_ACCESS_TOKEN` depo sırrından gelir ve iş akışı tarafından komut satırında verilir.

> **Bu depo şu anda hiçbir şey yüklemez.** Bekleyen sayısı 0'dır; bu yüzden doğru çağrılmış gerçek bir çalışma bile no-op mesajı basar. Gerçek bir yükleme denemek için kendi Gumroad jetonunuz ve en az bir bekleyen beceri gerekir (bkz. [Başarısız becerileri yeniden denemek](#retry)).

## Defterin güncel durumu

| Ölçü | Sayı | Not |
|---|---:|---|
| Katalog kaydı | 832 | `skills-index.json` |
| Yüklendi (katalogda) | 487 | kataloğun %58,5'i |
| Başarısız (katalogda) | 345 | kataloğun %41,5'i |
| Bekliyor | 0 | iki defter listesinde de yok |
| Ham `uploaded` kaydı | 488 | fazladan bir ad, `TestA`, katalogda yok |
| Son çalışma | `2026-08-08T10:19:33.110Z` | `upload-progress.json` içindeki `lastRun` |

Güncel veride `uploaded` ve `failed` hiç çakışmaz ve her katalog kaydı tam olarak bunlardan birindedir. `TestA`, `skills-index.json` içinde karşılığı olmayan artık bir ilerleme kaydıdır; CLI katalog üyeliğini sayar (487) ve katalog dışı kaydı ayrıca bildirir.

## Nasıl çalışır

```mermaid
flowchart TD
    C["cron 0 10 * * * UTC<br/>veya workflow_dispatch"] --> W["GitHub Actions<br/>Daily Gumroad Upload"]
    W --> L["skills-index.json ve<br/>upload-progress.json dosyalarını oku"]
    L --> P{"Bekleyen beceri var mı?"}
    P -- "0" --> N["No-op mesajı bas<br/>API isteği yok"]
    P -- "1-10+" --> B["Katalog sırasıyla ilk 10<br/>bekleyen beceriyi al"]
    B --> U["POST /v2/products<br/>her seferinde tek beceri"]
    U -- "success + short_url" --> OK["klasör adını uploaded'a ekle"]
    U -- "hata / zaman aşımı / bozuk JSON" --> ER["klasör adını failed'a ekle"]
    OK --> S["Her beceriden sonra saveProgress<br/>ardından 1,5 sn bekle"]
    ER --> S
    S --> M{"Grupta beceri kaldı mı?"}
    M -- "evet" --> U
    M -- "hayır" --> G{"Defter değişti mi?"}
    G -- "evet" --> CM["Commit ve push<br/>Update upload progress [skip ci]"]
    G -- "hayır" --> E["Çalışma bitti"]
```

1. **Tetikleme.** İş akışı `schedule: cron '0 10 * * *'` (10:00 UTC) zamanlamasıyla ve elle `workflow_dispatch` ile çalışır.
2. **Checkout.** `actions/checkout@v4` varsayılan dalı çeker; `actions/setup-node@v4` Node 20 kurar. İş akışı `npm install --omit=dev --ignore-scripts` (sıfır bağımlılıkla hiçbir şey kurmaz) ve ardından `node daily-uploader.js ${{ secrets.GUMROAD_ACCESS_TOKEN }}` komutlarını çalıştırır.
3. **Seçim.** `summarize()` `uploaded` ve `failed` kümelerini kurar, kataloğu ikisinde de olmayan kayıtlara süzer ve `runUpload()` ilk 10'unu alır. Dilim boşsa şunu basar:
   ```text
   No pending skills. 487 uploaded, 345 failed in a 832-entry catalog.
   Nothing to upload. Remove a skill from "failed" in upload-progress.json to retry it.
   ```
   ve hiçbir HTTP isteği oluşturmadan döner.
4. **İstek.** Her beceri için `https://api.gumroad.com/v2/products` adresine dört form alanlı bir `POST`: `access_token`, `name` (`MCP Skill: <name>`), `price` (`700`) ve `description` (`desc`; boşsa `MCP integration skill for <name>`). İsteğin 30 saniyelik zaman aşımı vardır.
5. **Kayıt.** Bir yanıt yalnızca `success: true` ve boş olmayan bir `product.short_url` içeren geçerli JSON olarak ayrıştırılırsa başarılı sayılır; bu URL onay işaretinden sonra günlüğe yazılır. Geri kalan her şey — 2xx dışı durum, Gumroad hata JSON'u, geçersiz JSON, zaman aşımı — `failed` listesine eklenir ve çarpı işaretiyle loglanır. Defter her beceriden sonra kaydedilir ve döngü 1,5 saniye bekler.
6. **Commit.** `upload-progress.json` değiştiyse iş akışı onu `Update upload progress [skip ci]` iletisiyle işler ve işin `GITHUB_TOKEN` jetonuyla gönderir. İş akışı yalnızca `schedule` ve `workflow_dispatch` ile tetiklendiği için bu push onu yeniden başlatmaz.

### Zamanlamanın garanti ettikleri ve etmedikleri

- 10:00 UTC, GitHub'ın işi *zamanladığı* saattir; zamanlanmış çalışmalar özellikle yoğun saatlerde daha geç başlayabilir.
- GitHub, 60 gün etkinlik olmayan depolarda zamanlanmış iş akışlarını devre dışı bırakır. İş akışı, etkinsizlik nedeniyle devre dışı kaldıktan sonra 30 Aralık 2026'da yeniden etkinleştirildi; güncel durumu Actions sekmesinden kontrol edin.
- Boşalmış kuyruk, zamanlanmış çalışmaların güvenli no-op olması demektir. Yine çalışırlar, no-op mesajını basar ve 0 ile çıkarlar.
- İş akışı dosyası `actions/checkout@v4`, `actions/setup-node@v4` ve Node 20 sürümlerini sabitler. Bu sürümleri yükseltmek için `workflow` yetkisi olan bir jetonla iş akışı değişikliği göndermek gerekir.

## Özellikler

| Özellik | Davranış |
|---|---|
| Katalog | `skills-index.json` içinden 832 beceri; her kayıtta `dirName`, `name` ve boş olmayan `desc` var |
| Grup sınırı | `DAILY_LIMIT = 10`, kodda sabit |
| Fiyat | `PRODUCT_PRICE = '700'` (Gumroad küçük birimi → 7,00 ABD doları) |
| Tempo | Her beceriden sonra, başarılı ya da başarısız, 1,5 sn bekleme |
| Zaman aşımı | İstek başına 30 sn |
| Kayıt noktası | Defter her beceriden sonra yazılır: başarı, hata ve zaman aşımı dâhil |
| Hata yalıtımı | Başarısız bir beceri gruptaki diğerlerini asla durdurmaz |
| Yeniden deneme | Otomatik yok; bir adı `failed` listesinden çıkararak yeniden sıraya alın |
| Modlar | gerçek yükleme, `--status`, `--dry-run`, `--help` |
| Bağımlılık | yok — yalnızca Node.js 18+ yerleşikleri |
| Testler | 14 `node:test` vakası, `npm test` |
| Jeton | konumsal CLI argümanı; Actions'ta `GUMROAD_ACCESS_TOKEN` sırrı; yalnızca HTTPS form gövdesinde gönderilir |

## Ekran görüntüleri

| | |
|---|---|
| ![Açılış sayfası hero bölümü](docs/shots/landing-hero.png) | ![Açılış sayfası katalog bölümü](docs/shots/landing-catalog.png) |
| Açılış sayfası — İngilizce ve Türkçe editoryal defter tasarımı, açık ve koyu tema | 832 gerçek katalog kaydının tamamı aranabilir ve defter durumuna göre süzülebilir |
| ![Terminal durum çıktısı](docs/shots/status-terminal.png) | ![Terminal dry-run çıktısı](docs/shots/dryrun-terminal.png) |
| `npm run status` — katalog, yüklenen, başarısız, bekleyen, son çalışma ve katalog dışı not | `npm run dry-run` — sıradaki grup önizlemesi ya da kuyruk boşken bunu söyleyen açık mesaj |
| ![Mobil açılış sayfası](docs/shots/landing-mobile.png) | ![Animasyonlu terminal demosu](docs/shots/demo.gif) |
| 390 pikselde açılış sayfası, yatay taşma yok | Açılış sayfasına gömülü demo kaydı |

Terminal görüntüleri gerçek dosyalardan `98d8592` sürümünde alındı. Açılış sayfası ekran görüntüleri, derlenmiş `docs/` sitesinden 1440×900 ve 390×844 boyutlarında, hareket azaltma açıkken yakalandı.

## Mimari

```text
skillhub-daily-upload/
├── daily-uploader.js            # CLI, Gumroad isteği, defter mantığı (~311 satır)
├── skills-index.json            # katalog: 832 × { dirName, name, desc }
├── upload-progress.json         # defter: { uploaded[], failed[], lastRun }
├── package.json                 # betikler, engines, sıfır bağımlılık
├── test/
│   └── uploader.test.js         # 14 node:test vakası
├── .github/workflows/
│   └── daily-upload.yml         # zamanlama + elle tetikleme + defter commit'i
├── docs/                        # GitHub Pages sitesi (kendi kendine yeterli, dış istek yok)
│   ├── index.html               # açılış sayfası: EN/TR, gömülü aranabilir katalog
│   ├── icon.png · og.png        # 512 px simge, 1200×630 sosyal kart
│   ├── robots.txt · sitemap.xml · .nojekyll
│   └── shots/                   # gerçek görüntüler ve demo.gif
├── CONTRIBUTING.md
├── SECURITY.md
└── LICENSE
```

### `skills-index.json`

```json
[
  {
    "dirName": "-21risk-automation",
    "name": "-21risk-automation",
    "desc": "Automate 21risk tasks via Rube MCP (Composio). Always search tools first for current schemas."
  }
]
```

`dirName` defterde kullanılan kimliktir. `name` Gumroad'a gönderilen görünen addır (832 kaydın 64'ünde klasör adından farklıdır). `desc` ürün açıklaması olarak gönderilir.

### `upload-progress.json`

```json
{
  "uploaded": ["acculynx-automation", "accredible-certificates-automation", "…"],
  "failed": ["active-campaign-automation", "addresszen-automation", "…"],
  "lastRun": "2026-08-08T10:19:33.110Z"
}
```

### `daily-uploader.js`

| Dışa aktarım | Amaç |
|---|---|
| `parseArgs(argv)` | `--status`, `--dry-run`, `--help` ve en fazla bir jetonu ayrıştırır; bilinmeyen bayrakları ve çakışan modları reddeder |
| `loadProgress(file)` / `saveProgress(progress, file)` | Varsayılanlarla okur; sonunda satır sonu olan düzgün JSON yazar ve `lastRun` günceller |
| `getCatalog(file)` | `skills-index.json` dosyasını ayrıştırır |
| `summarize(catalog, progress)` | Katalog sayıları, bekleyen beceri nesneleri, ham ilerleme sayıları ve katalog dışı kayıtlar |
| `formatStatus` / `formatDryRun` / `formatHelp` | İnsan okunur CLI çıktısı |
| `uploadProduct(skill, token)` | Zaman aşımlı tek form kodlu POST; `short_url` ile çözer ya da reddeder |
| `runUpload(catalog, progress, token, file)` | Grubu döngüye alır, her beceriden sonra kaydeder, `{ uploaded, failed, remaining }` döner |
| `main(argv)` | CLI giriş noktası; yalnızca dosya doğrudan çalıştırıldığında çalışır |

## Komut başvurusu

| Komut | Gumroad'u çağırır mı? | Dosya yazar mı? | Davranış |
|---|---|---|---|
| `node daily-uploader.js --status` | Hayır | Hayır | Katalog, yüklenen, başarısız, bekleyen, son çalışma ve katalog dışı notları basar; ardından sıradaki adım ipucunu verir |
| `node daily-uploader.js --dry-run` | Hayır | Hayır | Toplamları ve ya sıradaki en fazla 10 beceriyi ya da kuyruğun boş olduğu mesajını basar |
| `node daily-uploader.js --help` | Hayır | Hayır | Kullanım, dosyalar ve jeton notları |
| `node daily-uploader.js <jeton>` | Yalnızca bekleyen > 0 ise | Evet | En fazla 10 bekleyen beceriyi yükler, her birinden sonra kaydeder |
| `npm run status` / `npm run dry-run` / `npm test` | Hayır | Hayır | Paket betiği kısayolları |
| `node --check daily-uploader.js` | Hayır | Hayır | Sözdizimi denetimi |

Bu anlık görüntüdeki gerçek `--status` çıktısı:

```text
SkillHub Daily Upload — status

  Catalog    832 skills
  Uploaded   487 in catalog (488 progress records)
  Failed     345 in catalog (345 progress records)
  Pending    0
  Last run   2026-08-08T10:19:33.110Z
  Note       1 uploaded record(s) not in the catalog: TestA

No pending skills. To retry a failed skill, remove it from "failed" in upload-progress.json.
```

Çıkış kodları: `--status`, `--dry-run`, `--help` ve tamamlanan çalışmalar (boş kuyruk no-op'ları dâhil) için `0`; bilinmeyen bayrak, çakışan mod, birden fazla konumsal argüman veya eksik jeton için `1`. Çalışma hataları grubu durdurmak yerine beceri başına kaydedilir.

## Gumroad isteği

```http
POST /v2/products HTTP/1.1
Host: api.gumroad.com
Content-Type: application/x-www-form-urlencoded
Content-Length: <kodlanmış gövdeden hesaplanır>

access_token=<GUMROAD_ACCESS_TOKEN>&name=MCP+Skill%3A+<name>&price=700&description=<desc>
```

- `price=700` Gumroad'un küçük para birimi cinsindendir, yani **7,00 ABD doları**.
- `name` tam olarak `MCP Skill: ${skill.name}` olur.
- `description` için `skill.desc` kullanılır; boş olsaydı kod `MCP integration skill for ${skill.name}` yedeğine düşerdi. Güncel katalogda her kaydın açıklaması doludur.
- Gövde `URLSearchParams` ile kurulur; adlar ve açıklamalar form kodlamasından geçer.
- Başarılı sayılmak için geçerli JSON, truthy `json.success` ve mevcut bir `json.product.short_url` gerekir. JSON hata mesajı `Error: <mesaj>` olarak yüzeye çıkar; JSON olmayan gövde `Invalid response (HTTP <kod>): <ilk 100 karakter>` olur; zaman aşımı `Request timed out after 30s` mesajına dönüşür.

<a id="retry"></a>
## Başarısız becerileri yeniden denemek

Başarısız beceriler otomatik olarak asla yeniden denenmez. Denetim dosyası defterin kendisidir:

1. `upload-progress.json` dosyasını açın.
2. Klasör adını `"failed"` dizisinden çıkarın (ya da 345 kaydın tamamını yeniden sıraya almak için diziyi `[]` yapın).
3. Sonraki çalışma çıkarılan adları bekleyen sayar ve katalog sırasıyla ilk onunu alır.

`--limit` bayrağı yoktur; grup sınırı `DAILY_LIMIT` sabitidir. Saklanan hata nedeni de yoktur: hata metni yalnızca onu yaşayan çalışmanın stdout/stderr'ine gider ve eski Actions günlükleri silinir. Yinelenme koruması da mutlak değildir: süreç, Gumroad ürünü oluşturduktan sonra ama `saveProgress()` çalışmadan önce ölürse sonraki çalışma o beceriyi yeniden gönderir; çünkü istek idempotency anahtarı kullanmaz ve mevcut ürünleri sorgulamaz.

## Testler

```bash
npm test
# 14 test, 14 başarılı
```

Paket `node:test` ve `node:assert/strict` kullanır. Kapsadığı konular:

- argüman ayrıştırma: status, dry-run, help, jeton, çakışan modlar, bilinmeyen bayraklar, birden fazla jeton;
- `summarize()`: katalog sayıları, uploaded'ın failed'a göre önceliği, lastRun aktarımı, katalog dışı uploaded ve failed kayıtları;
- `formatStatus()` / `formatDryRun()` / `formatHelp()`: boş ve bekleyen çıktılar, sıradaki grup dilimi, dosya yazılmadığı mesajı;
- ilerleme G/Ç: eksik dosya için varsayılanlar, kayıt biçimi, son satır sonu, güncellenen `lastRun`;
- `runUpload()`: boş kuyruk ağa ve diske dokunmadan sıfırlarla döner;
- CLI alt süreç kontrolleri: `--status` ve `--dry-run`, `upload-progress.json` dosyasını bayt bayt aynı bırakır; eksik jeton ve bilinmeyen bayraklar 1 ile çıkar.

Testler yerelde çalışır. Henüz işlenmiş bir CI iş akışı yoktur; bkz. [Yol haritası](#roadmap).

## SSS

<details>
<summary><strong>Şu anda bir şey yükleniyor mu?</strong></summary>

Hayır. Bekleyen sayısı 0. Zamanlanmış çalışmalar no-op mesajı basar ve Gumroad'u çağırmaz. Bu yalnızca `"failed"` listesinden bir kayıt çıkarılırsa ya da kataloğa defter kaydı olmayan bir giriş eklenirse değişir.
</details>

<details>
<summary><strong>Neden 345 başarısız kayıt ve 0 bekleyen var?</strong></summary>

`uploaded` içinde bulunmayan her katalog kaydı `failed` içinde kayıtlıdır. Yükleyici başarısızlıkları kendi kendine yeniden denemediği için bekleyen kümesinde bir şey kalmaz. `failed` listesi bu denemelerin tek kaydıdır; hata mesajları iş günlüklerine basıldı ve JSON içinde saklanmıyor.
</details>

<details>
<summary><strong><code>TestA</code> nedir?</strong></summary>

`upload-progress.json` içinde `skills-index.json` karşılığı olmayan yüklenmiş bir kayıt. Bu yüzden ham `uploaded` dizisi 488 ad içerirken katalogdaki 487 kayıt yüklenmiş durumdadır. `--status` katalog dışı kaydı kendi satırında bildirir; açılış sayfası da 487 katalog içi yüklemenin yanında 488 ham kaydı gösterir.
</details>

<details>
<summary><strong>Başarısız yüklemelerin hepsini nasıl yeniden başlatırım?</strong></summary>

`upload-progress.json` içinde `"failed": []` yapın, işleyin ve zamanlamanın çalışmasını bekleyin — ya da iş akışını Actions sekmesinden elle başlatın. 345 girişin tamamı bekleyen olur ve her çalışmada onar işlenir. Bunu yapmadan önce Gumroad jetonunuzun geçerli ve sırrın tanımlı olduğundan emin olun.
</details>

<details>
<summary><strong>Aynı beceri iki kez yüklenebilir mi?</strong></summary>

Evet, dar bir aralıkta. Kayıt, istek tamamlandıktan sonra yapılır, öncesinde değil; ayrıca idempotency anahtarı gönderilmez. Gumroad ürünü oluşturur ve süreç defter yazılmadan önce çökerse beceri bekleyen kalır ve sonraki çalışma onu yeniden dener. Yinelenen adların Gumroad'da elle temizlenmesi gerekir.
</details>

<details>
<summary><strong>Cron her gün 10:00'da çalışmayı garanti eder mi?</strong></summary>

Hayır. `0 10 * * *` UTC'dir ve GitHub zamanlanmış iş akışlarını geciktirebilir. GitHub ayrıca 60 gün depo etkinliği olmayınca zamanlamaları devre dışı bırakır; iş akışı 30 Aralık 2026'da yeniden etkinleştirildi. İş akışı etkinse `workflow_dispatch` ile istediğiniz zaman başlatabilirsiniz.
</details>

<details>
<summary><strong>İş akışı commit'i neden <code>[skip ci]</code> diyor?</strong></summary>

Bu, CI sistemlerine ilerleme commit'i için çalışmamalarını söyleyen bir gelenektir. Bu depodaki iş akışı yalnızca `schedule` ve `workflow_dispatch` ile tetiklendiğinden push zaten onu çalıştırmaz. Gelecekte `push` ile tetiklenen bir CI iş akışı, `[skip ci]` commit'lerini veya yalnızca ilerleme değişikliklerini açıkça atlamalıdır.
</details>

<details>
<summary><strong>Jeton nasıl korunuyor?</strong></summary>

Jeton depoda asla saklanmaz. İş akışı `GUMROAD_ACCESS_TOKEN` sırrını CLI argümanı olarak verir; betik de onu `api.gumroad.com` adresine giden HTTPS form gövdesinde gönderir. Betik jetonu yazdırmaz. GitHub kayıtlı sırları günlüklerde maskeler; yine de jetonu komut geçmişinizi veya süreç listenizi kontrol edemediğiniz bir kabukta kullanmaktan kaçının.
</details>

<details>
<summary><strong>Fiyat neden 700?</strong></summary>

Gumroad API'si fiyatları küçük birimde alır; yani `700`, 7,00 ABD dolarıdır. `daily-uploader.js` içindeki `PRODUCT_PRICE` sabitidir. Değiştirmek bir kod değişikliğidir ve yalnızca değişiklikten sonra gönderilen istekleri etkiler; mevcut ürünler fiyatını korur.
</details>

<details>
<summary><strong>Başka bir katalogla kullanabilir miyim?</strong></summary>

Evet, o da bir Gumroad ürün listesiyse. İki JSON dosyasını aynı biçimlerle değiştirin, betiği aynı dizinde tutun (yollar `__dirname` göre çözülür) ve gerekirse uç nokta, fiyat veya grup sınırı sabitlerini düzenleyin. Ardından `npm test` çalıştırın: birkaç test yalnızca CLI kontrolleri için gerçek katalog ve defteri okur; birim testleri sentetik fikstür kullanır.

<a id="roadmap"></a>
## Yol haritası

- Başarısız her becerinin yanına kısa bir hata nedeni kaydetmek (örneğin `{ "dirName": "…", "error": "…" }`), mevcut 345 kayıt için geçişle birlikte.
- Varsayılanı 10'da bırakarak isteğe bağlı bir `--limit N` bayrağı eklemek.
- Push'larda `node --check` ve `npm test` çalıştıran bir CI iş akışı işlemek; `workflow` yetkili bir jeton hazır olduğunda yükleme iş akışını güncel `actions/checkout` / `actions/setup-node` sürümlerine yükseltmek.
- Yüklemeden önce mevcut Gumroad ürünlerini isteğe bağlı olarak listeleyerek yinelenen adlara karşı bir dry-run koruması eklemek.

## Katkıda bulunma

Sorunlar ve pull request'ler memnuniyetle karşılanır. Önce [CONTRIBUTING.md](CONTRIBUTING.md) dosyasını okuyun — yerel kurulumu, test komutunu ve katalog ile deftere dokunma kurallarını anlatır. Güvenlik bildirimleri [SECURITY.md](SECURITY.md) izini takip etmelidir.

## Diller

- **English** — [README.md](README.md)
- **Türkçe** — bu dosya
- **Deutsch** — [README.de.md](README.de.md)

[muhammertasci11.github.io/skillhub-daily-upload](https://muhammertasci11.github.io/skillhub-daily-upload/) adresindeki açılış sayfası iki dillidir (İngilizce / Türkçe) ve sayfa yenilenmeden dil değiştirir.

## Geliştirici

**Muhammer Taşçı** — yazılım geliştirici, mekatronik mühendisliği öğrencisi.

- Web sitesi: [muhammertasci11.github.io](https://muhammertasci11.github.io/)
- GitHub: [@muhammertasci11](https://github.com/muhammertasci11)

## Lisans

MIT — bkz. [LICENSE](LICENSE).
