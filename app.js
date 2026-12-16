'use strict';
/* ustaz-hifz UI. Audio is always user-supplied human recitation:
   a configurable URL template or local files. No TTS, no bundled audio/text. */
const S = window.USTAZ_SCHEDULE;
const SURAHS = window.USTAZ_SURAHS;
const $ = (id) => document.getElementById(id);

const I18N = {
  ar: { tagline:'مخطّط تكرار ومراجعة حفظ القرآن الكريم', range:'نطاق الحفظ', surah:'السورة', fromAyah:'من آية', toAyah:'إلى آية',
    repeatsPerAyah:'تكرار كل آية', rangeRepeats:'تكرار النطاق كاملًا', gap:'صمت ثابت احتياطي (ثوانٍ)', gapMode:'وضع الصمت', gapSmart:'ذكي: بقدر مدة الآية', gapFixed:'ثابت بالثواني', gapMultiplier:'مضاعف الصمت الذكي', cumulative:'ربط تراكمي (١، ٢، ١+٢…)', exportBackup:'نسخة احتياطية', importBackup:'استيراد نسخة', tierNew:'حفظ جديد', tierRecent:'ماضٍ قريب', tierDistant:'ماضٍ بعيد', backupDone:'تم تنزيل النسخة الاحتياطية.', backupImported:'تم استيراد النسخة الاحتياطية.', backupBad:'ملف نسخة غير صالح.',
    audio:'صوت التلاوة (من عندك)', audioHint:'المشروع لا يحتوي أي نص أو صوت للقرآن. الصق قالب رابط صوت تلاوة بشرية تملك حق استخدامه، أو اختر ملفات صوت من جهازك. لا تحويل نص إلى صوت أبدًا.',
    urlTemplate:'قالب رابط الصوت', localFiles:'أو ملفات صوت محلية (بترتيب الآيات)', play:'▶ تشغيل التكرار', pause:'إيقاف مؤقت', stop:'إنهاء',
    plan:'خطة الحفظ والمراجعة المتباعدة', ayahsPerDay:'آيات جديدة يوميًا', startDate:'تاريخ البدء', makePlan:'إنشاء الخطة',
    footer:'مشروع مفتوح المصدر برخصة MIT من أُستاذ. تقدّمك يُحفظ في متصفحك فقط.',
    now:(s,a,r,rr)=>`السورة ${s} · آية ${a} · تكرار ${r} · جولة ${rr}`, needAudio:'أضف قالب رابط صوت أو ملفات محلية أولًا.',
    done:'تم', newSession:'حفظ جديد', review:'مراجعة', stats:(d,t,p)=>`أنجزت ${d} من ${t} جلسة (${p}%)`, finished:'انتهت جلسة التكرار. تقبل الله.' },
  en: { tagline:"Qur'an memorisation repetition & spaced-review planner", range:'Memorisation range', surah:'Surah', fromAyah:'From ayah', toAyah:'To ayah',
    repeatsPerAyah:'Repeats per ayah', rangeRepeats:'Whole-range repeats', gap:'Fallback fixed silence (seconds)', gapMode:'Silence mode', gapSmart:'Smart: as long as the ayah', gapFixed:'Fixed seconds', gapMultiplier:'Smart silence multiplier', cumulative:'Cumulative linking (1, 2, 1+2…)', exportBackup:'Backup', importBackup:'Import backup', tierNew:'New', tierRecent:'Recent past', tierDistant:'Distant past', backupDone:'Backup downloaded.', backupImported:'Backup imported.', backupBad:'Invalid backup file.',
    audio:'Recitation audio (bring your own)', audioHint:"This project bundles no Qur'an text or audio. Paste a URL template for human recitation audio you have the right to use, or pick audio files from your device. Never text-to-speech.",
    urlTemplate:'Audio URL template', localFiles:'Or local audio files (in ayah order)', play:'▶ Play repetition', pause:'Pause', stop:'Stop',
    plan:'Memorisation & spaced-review plan', ayahsPerDay:'New ayahs per day', startDate:'Start date', makePlan:'Create plan',
    footer:'Open source (MIT) by USTAZ. Your progress stays in your browser only.',
    now:(s,a,r,rr)=>`Surah ${s} · Ayah ${a} · Repeat ${r} · Round ${rr}`, needAudio:'Add an audio URL template or local files first.',
    done:'Done', newSession:'New', review:'Review', stats:(d,t,p)=>`${d} of ${t} sessions done (${p}%)`, finished:'Repetition session finished.' },
};
let lang = localStorage.getItem('ustaz-hifz-lang') || 'ar';
let currentPlan = [];
let progress = JSON.parse(localStorage.getItem('ustaz-hifz-progress') || '{}');
let settings = JSON.parse(localStorage.getItem('ustaz-hifz-settings') || '{}');

function t() { return I18N[lang]; }
function applyLang() {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t()[el.dataset.i18n]; });
  $('langToggle').textContent = lang === 'ar' ? 'English' : 'العربية';
  localStorage.setItem('ustaz-hifz-lang', lang);
  fillSurahs(); renderPlan();
}
function fillSurahs() {
  const sel = $('surah'); const keep = sel.value || settings.surah || 1;
  sel.innerHTML = SURAHS.map((s) => `<option value="${s.number}">${s.number}. ${lang === 'ar' ? s.arabicName : s.name} (${s.ayahs})</option>`).join('');
  sel.value = keep; clampAyahs();
}
function currentSurah() { return SURAHS[Number($('surah').value) - 1]; }
function clampAyahs() {
  const max = currentSurah().ayahs;
  $('fromAyah').max = max; $('toAyah').max = max;
  if (Number($('toAyah').value) > max) $('toAyah').value = max;
  if (Number($('fromAyah').value) > max) $('fromAyah').value = 1;
}
function saveSettings() {
  settings = { surah: $('surah').value, fromAyah: $('fromAyah').value, toAyah: $('toAyah').value,
    repeatsPerAyah: $('repeatsPerAyah').value, rangeRepeats: $('rangeRepeats').value,
    gapSeconds: $('gapSeconds').value, gapMode: $('gapMode').value, gapMultiplier: $('gapMultiplier').value,
    cumulative: $('cumulative').checked, urlTemplate: $('urlTemplate').value,
    ayahsPerDay: $('ayahsPerDay').value, startDate: $('startDate').value };
  localStorage.setItem('ustaz-hifz-settings', JSON.stringify(settings));
}
function restoreSettings() {
  for (const [k, v] of Object.entries(settings)) { if (!$(k) || v === '') continue; if ($(k).type === 'checkbox') $(k).checked = !!v; else $(k).value = v; }
  if (!$('startDate').value) $('startDate').value = new Date().toISOString().slice(0, 10);
}

// --- Repetition player ---
let audio = new Audio(); let queue = []; let qIndex = 0; let gapTimer = null; let playing = false; let localUrls = {};
let paused = false; let playAttempt = 0;
function sourceFor(item) {
  if (localUrls[item.ayah]) return localUrls[item.ayah];
  return S.audioUrl($('urlTemplate').value.trim(), item.surah, item.ayah);
}
function resumeAudio() {
  // A delayed rejection from a superseded play() must not cancel the new ayah.
  const attempt = ++playAttempt;
  audio.play().catch(() => { if (attempt === playAttempt) stopPlayer(t().needAudio); });
}
function playNext() {
  clearTimeout(gapTimer);
  if (!playing) return;
  if (qIndex >= queue.length) { stopPlayer(t().finished); return; }
  const item = queue[qIndex];
  const src = sourceFor(item);
  if (!src) { stopPlayer(t().needAudio); return; }
  $('nowPlaying').textContent = t().now(item.surah, item.ayah, item.repeatIndex, item.rangeRepeatIndex);
  $('queueProgress').value = Math.round((qIndex / queue.length) * 100);
  audio.src = src;
  if (!paused) resumeAudio();
}
audio.addEventListener('ended', () => {
  if (!playing || paused || !audio.ended) return;
  if (qIndex + 1 >= queue.length) { stopPlayer(t().finished); return; }
  const fallback = Math.max(0, Number($('gapSeconds').value) || 0) * 1000;
  const gap = $('gapMode').value === 'smart'
    ? S.smartGapMs(audio.duration, Number($('gapMultiplier').value), fallback)
    : fallback;
  // Keep the displayed ayah current for arrow navigation during a gap.
  gapTimer = setTimeout(() => { qIndex++; playNext(); }, gap);
});
function stopPlayer(msg) {
  playing = false; playAttempt++; clearTimeout(gapTimer); audio.pause(); audio.removeAttribute('src');
  if (msg) $('nowPlaying').textContent = msg;
  $('queueProgress').value = msg === t().finished ? 100 : 0;
}
$('playBtn').addEventListener('click', () => {
  try {
    const opts = { surah: currentSurah(), fromAyah: Number($('fromAyah').value), toAyah: Number($('toAyah').value),
      repeatsPerAyah: Number($('repeatsPerAyah').value), rangeRepeats: Number($('rangeRepeats').value) };
    queue = $('cumulative').checked ? S.buildCumulativeQueue(opts) : S.buildQueue(opts);
  } catch (e) { $('nowPlaying').textContent = e.message; return; }
  saveSettings(); qIndex = 0; playing = true; paused = false; playNext();
});
$('pauseBtn').addEventListener('click', () => {
  if (!playing) return;
  paused = !paused;
  if (paused) { playAttempt++; clearTimeout(gapTimer); audio.pause(); }
  else if (audio.ended) { qIndex++; playNext(); }
  else resumeAudio();
});
$('stopBtn').addEventListener('click', () => stopPlayer(''));

function moveAyah(step) {
  // Follow the actual queue (including cumulative linking), skipping repeats.
  let next = qIndex + step;
  while (queue[next]?.ayah === queue[qIndex].ayah) next += step;
  if (!queue[next]) return;
  while (queue[next - 1]?.ayah === queue[next].ayah) next--;
  qIndex = next;
  playNext();
}
document.addEventListener('keydown', (e) => {
  if (e.defaultPrevented || e.isComposing || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
  if (e.target.isContentEditable || e.target.closest?.('input, textarea, select, a[href], summary')) return;
  // Preserve native button activation; allow arrows just after clicking Play.
  if (e.target.closest?.('button') && (e.key === ' ' || !e.target.closest('#playBtn, #pauseBtn, #stopBtn'))) return;
  if (e.key === ' ') {
    e.preventDefault();
    if (!e.repeat) $(playing ? 'pauseBtn' : 'playBtn').click();
  } else if (playing && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
    e.preventDefault();
    const forward = document.documentElement.dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
    if (!e.repeat) moveAyah(e.key === forward ? 1 : -1);
  }
});
$('localFiles').addEventListener('change', (e) => {
  localUrls = {};
  const from = Number($('fromAyah').value) || 1;
  [...e.target.files].forEach((f, i) => { localUrls[from + i] = URL.createObjectURL(f); });
});

// --- Spaced-review plan ---
function renderPlan() {
  const list = $('planList');
  if (!currentPlan.length) { list.innerHTML = ''; $('planStats').textContent = ''; return; }
  const surah = currentSurah();
  list.innerHTML = currentPlan.map((s, i) => {
    const key = S.sessionKey(s); const done = progress[key] && progress[key].done;
    return `<div class="plan-item ${done ? 'done' : ''}">
      <span><span class="badge tier-${s.tier || S.tierFor(s)}">${{new:t().tierNew,recent:t().tierRecent,distant:t().tierDistant}[s.tier || S.tierFor(s)]}</span>
      ${s.date} · ${lang === 'ar' ? surah.arabicName : surah.name} ${s.fromAyah}–${s.toAyah}</span>
      <label><input type="checkbox" data-plan-index="${i}" ${done ? 'checked' : ''}> ${t().done}</label></div>`;
  }).join('');
  const st = S.completionStats(currentPlan, progress);
  $('planStats').textContent = t().stats(st.done, st.total, st.percent);
  list.querySelectorAll('input[type=checkbox]').forEach((cb) => cb.addEventListener('change', () => {
    const s = currentPlan[Number(cb.dataset.planIndex)];
    if (cb.checked) progress = S.markSessionDone(progress, S.sessionKey(s), new Date().toISOString().slice(0, 10));
    else delete progress[S.sessionKey(s)];
    localStorage.setItem('ustaz-hifz-progress', JSON.stringify(progress));
    renderPlan();
  }));
}
$('planBtn').addEventListener('click', () => {
  try {
    currentPlan = S.buildPlan({ surah: currentSurah(), fromAyah: Number($('fromAyah').value), toAyah: Number($('toAyah').value),
      ayahsPerDay: Number($('ayahsPerDay').value), startDate: $('startDate').value });
  } catch (e) { $('planStats').textContent = e.message; return; }
  saveSettings(); renderPlan();
});
function download(name, text, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click();
  URL.revokeObjectURL(a.href);
}
$('exportJson').addEventListener('click', () => download('ustaz-hifz-plan.json', JSON.stringify(currentPlan, null, 2), 'application/json'));
$('exportCsv').addEventListener('click', () => download('ustaz-hifz-plan.csv', S.planToCsv(currentPlan), 'text/csv'));

$('surah').addEventListener('change', () => { clampAyahs(); saveSettings(); });
['fromAyah','toAyah','repeatsPerAyah','rangeRepeats','gapSeconds','gapMode','gapMultiplier','cumulative','urlTemplate','ayahsPerDay','startDate']
  .forEach((id) => $(id).addEventListener('change', saveSettings));
$('langToggle').addEventListener('click', () => { lang = lang === 'ar' ? 'en' : 'ar'; applyLang(); });

$('exportBackup').addEventListener('click', () => {
  saveSettings();
  download('ustaz-hifz-backup.json', JSON.stringify({ app:'ustaz-hifz', version:1, exportedAt:new Date().toISOString(), settings, progress, lang }, null, 2), 'application/json');
  $('planStats').textContent = t().backupDone;
});
$('importBackup').addEventListener('change', async (e) => {
  try {
    const data = JSON.parse(await e.target.files[0].text());
    if (data.app !== 'ustaz-hifz' || typeof data.progress !== 'object') throw new Error('bad');
    progress = data.progress || {}; settings = data.settings || {};
    localStorage.setItem('ustaz-hifz-progress', JSON.stringify(progress));
    localStorage.setItem('ustaz-hifz-settings', JSON.stringify(settings));
    restoreSettings(); fillSurahs(); renderPlan();
    $('planStats').textContent = t().backupImported;
  } catch { $('planStats').textContent = t().backupBad; }
  e.target.value = '';
});

// Dark mode (persisted, respects system preference first time)
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  $('themeToggle').textContent = theme === 'dark' ? '☀️' : '🌙';
  localStorage.setItem('ustaz-hifz-theme', theme);
}
applyTheme(localStorage.getItem('ustaz-hifz-theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
$('themeToggle').addEventListener('click', () => applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'));

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

restoreSettings();
applyLang();
