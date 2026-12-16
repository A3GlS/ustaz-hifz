# ustaz-hifz

A free, open-source **Qur'an memorisation (hifz) repetition player and spaced-review planner** by [USTAZ](https://ustaz-online.com).

**▶ Live demo:** https://aboelheml1.github.io/ustaz-hifz/ — try it in 5 seconds, no install, no account.

Pick a surah and ayah range, set how many times each ayah repeats, and let the **smart silence gap** (1.0× / 1.2× / 1.5× the ayah's duration) give you room to shadow-recite — optionally with **cumulative linking** (1, 2, 1+2, 3, 1+2+3…). Listen to human recitation audio **you supply**, and generate a daily memorisation plan with **3-tier spaced reviews** (new · recent past · distant past) that you can export as JSON or CSV. Works offline as an installable PWA, with dark mode and JSON backup of your progress.

![ustaz-hifz demo](docs/demo.svg)

## Principles

- **No Qur'an text or audio is bundled.** The app ships only public surah metadata (names and ayah counts). Recitation audio comes from a URL template you configure or from files on your own device.
- **Human recitation only.** There is deliberately no text-to-speech.
- **Private by design.** Settings and progress live in your browser's `localStorage`. No account, no tracking, works offline as a PWA. Export/import a JSON backup anytime.
- **No music, no synthetic voice.** Silence gaps are silent; any recitation is a real human voice you provide. We say **Allah** in English text.
- **Arabic first, English included.** Full RTL interface with a one-tap language toggle.


## Quick start

No build step. Clone and open `index.html`, or serve the folder:

```sh
git clone https://github.com/aboelheml1/ustaz-hifz.git
cd ustaz-hifz
python3 -m http.server 8000   # then open http://localhost:8000
```

### Audio URL template

Paste a template for per-ayah audio files you have the right to use. Placeholders:

| Placeholder | Example (surah 2, ayah 255) |
|---|---|
| `{surah}` | `2` |
| `{ayah}` | `255` |
| `{surah3}` | `002` |
| `{ayah3}` | `255` |

Example: `https://example.com/audio/{surah3}{ayah3}.mp3`

Or select local audio files (in ayah order) — they never leave your device.

### Player shortcuts

With focus outside form controls, press **Space** to start, pause or resume.
Use **Right** for the next ayah and **Left** for the previous one in English.
In Arabic, **Left** advances and **Right** goes back. The arrows skip consecutive
repeats of the same ayah and follow the order of the current queue.
On a player button, the arrows still work and Space activates the button.

## Features

- All 114 surahs with ayah-count validation (6,236 ayahs total)
- Repetition queue: repeats per ayah × whole-range repeats
- **Smart silence gap**: silence proportional to each ayah's audio duration (1.0×/1.2×/1.5×) for shadow recitation, with fixed-seconds fallback
- **Cumulative linking mode**: 1, 2, 1+2, 3, 1+2+3…
- **3-tier spaced-review plan**: new / recent past (+1,+2,+4 days) / distant past (+7,+14,+30 days)
- Plan export to JSON / CSV, per-session completion tracking with progress %
- **Offline-first PWA** (installable, app shell cached; your audio is never cached or uploaded)
- Dark mode, mobile-first responsive layout, Arabic RTL + English
- JSON backup export/import of settings and progress

## Tests

Schedule logic is pure and unit-tested with Node's built-in runner (no dependencies):

```sh
npm test
```

## Project layout

```
index.html        UI (Arabic RTL / English)
styles.css        USTAZ identity: navy #1F3A5F, gold #B8955A, dark mode
app.js            Player, plan rendering, localStorage, backup
manifest.webmanifest + sw.js + icons/   Offline-first PWA
src/surahs.js     Surah metadata (names + ayah counts only)
src/schedule.js   Pure queue/plan logic (browser + Node)
tests/            Node tests for schedule logic
```

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Bug reports, translations and accessibility improvements are welcome.

## License

[MIT](LICENSE) © USTAZ. **The MIT license applies to this code only.** No Qur'an text or recitation audio is included in this repository; any text or audio you use with it remains under its own rights and must never be altered or generated. If you add Qur'an text in a fork, use a verified source (e.g. Tanzil, CC-BY 3.0) with attribution and no modification.

---

## بالعربية

**ustaz-hifz** مخطّط مجاني مفتوح المصدر لتكرار ومراجعة حفظ القرآن الكريم من أُستاذ.

- اختر السورة ونطاق الآيات، وعدد تكرار كل آية والنطاق كاملًا، ومدة الصمت بين التكرارات.
- الصوت من عندك: قالب رابط تلاوة بشرية تملك حق استخدامها، أو ملفات من جهازك. المشروع لا يحتوي أي نص أو صوت للقرآن، ولا تحويل نص إلى صوت أبدًا.
- صمت ذكي بقدر مدة الآية (1.0 أو 1.2 أو 1.5 ضعف) للترديد بصوتك، وربط تراكمي (١، ٢، ١+٢…).
- خطة حفظ يومية بمراجعات ثلاثية: جديد وماضٍ قريب وماضٍ بعيد، قابلة للتصدير JSON أو CSV.
- تقدّمك وإعداداتك في متصفحك فقط مع نسخة احتياطية JSON، ويعمل دون إنترنت كتطبيق PWA، وفيه وضع ليلي.

خارج حقول الإدخال والأزرار، اضغط على مفتاح المسافة للتشغيل أو الإيقاف المؤقت أو المتابعة. في الواجهة العربية، ينقلك السهم الأيسر إلى الآية التالية والسهم الأيمن إلى الآية السابقة، مع تخطّي التكرارات المتتالية للآية نفسها. عند التركيز على أحد أزرار المشغّل، تبقى الأسهم فعّالة ويُشغّل مفتاح المسافة الزرّ المحدّد.

افتح `index.html` مباشرة، أو شغّل `python3 -m http.server 8000` وافتح `http://localhost:8000`.
