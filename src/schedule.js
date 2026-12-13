// Pure schedule logic for ustaz-hifz. No DOM, no network: unit-testable in Node.
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.USTAZ_SCHEDULE = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const REVIEW_INTERVALS_DAYS = [1, 2, 4, 7, 14, 30];

  function pad3(n) { return String(n).padStart(3, '0'); }

  function validateRange(surah, fromAyah, toAyah) {
    if (!surah || !Number.isInteger(surah.ayahs)) throw new Error('Unknown surah');
    if (!Number.isInteger(fromAyah) || !Number.isInteger(toAyah)) throw new Error('Ayah numbers must be integers');
    if (fromAyah < 1 || toAyah > surah.ayahs || fromAyah > toAyah) {
      throw new Error('Range must be within 1-' + surah.ayahs + ' for surah ' + surah.number);
    }
    return true;
  }

  // Expand a range into a flat playback queue.
  // Each ayah repeats `repeatsPerAyah` times, then the whole range repeats
  // `rangeRepeats` times. Gap is applied by the player between items.
  function buildQueue(opts) {
    const { surah, fromAyah, toAyah } = opts;
    const repeatsPerAyah = opts.repeatsPerAyah == null ? 1 : opts.repeatsPerAyah;
    const rangeRepeats = opts.rangeRepeats == null ? 1 : opts.rangeRepeats;
    validateRange(surah, fromAyah, toAyah);
    if (!Number.isInteger(repeatsPerAyah) || repeatsPerAyah < 1 || repeatsPerAyah > 100) throw new Error('repeatsPerAyah must be 1-100');
    if (!Number.isInteger(rangeRepeats) || rangeRepeats < 1 || rangeRepeats > 100) throw new Error('rangeRepeats must be 1-100');
    const queue = [];
    for (let r = 0; r < rangeRepeats; r++) {
      for (let ayah = fromAyah; ayah <= toAyah; ayah++) {
        for (let i = 0; i < repeatsPerAyah; i++) {
          queue.push({ surah: surah.number, ayah, repeatIndex: i + 1, rangeRepeatIndex: r + 1 });
        }
      }
    }
    return queue;
  }

  // Fill an audio URL template. Supported placeholders:
  // {surah} {ayah} {surah3} {ayah3}  e.g. https://example.com/audio/{surah3}{ayah3}.mp3
  function audioUrl(template, surahNumber, ayah) {
    if (!template) return '';
    return template
      .replaceAll('{surah3}', pad3(surahNumber))
      .replaceAll('{ayah3}', pad3(ayah))
      .replaceAll('{surah}', String(surahNumber))
      .replaceAll('{ayah}', String(ayah));
  }

  function addDays(isoDate, days) {
    const d = new Date(isoDate + 'T00:00:00Z');
    if (isNaN(d)) throw new Error('Invalid date: ' + isoDate);
    d.setUTCDate(d.getUTCDate() + days);
    return d.toISOString().slice(0, 10);
  }

  // Spaced-review plan: split [fromAyah..toAyah] into daily new-memorisation
  // chunks; every chunk gets review sessions at REVIEW_INTERVALS_DAYS after
  // its memorisation day. Returns sessions sorted by date.
  function buildPlan(opts) {
    const { surah, fromAyah, toAyah, startDate } = opts;
    const ayahsPerDay = opts.ayahsPerDay == null ? 5 : opts.ayahsPerDay;
    const intervals = opts.intervals || REVIEW_INTERVALS_DAYS;
    validateRange(surah, fromAyah, toAyah);
    if (!Number.isInteger(ayahsPerDay) || ayahsPerDay < 1) throw new Error('ayahsPerDay must be a positive integer');
    addDays(startDate, 0); // validates date
    const sessions = [];
    let day = 0;
    for (let start = fromAyah; start <= toAyah; start += ayahsPerDay, day++) {
      const end = Math.min(start + ayahsPerDay - 1, toAyah);
      const chunk = { surah: surah.number, fromAyah: start, toAyah: end };
      sessions.push({ date: addDays(startDate, day), type: 'new', tier: 'new', ...chunk });
      for (const iv of intervals) {
        sessions.push({ date: addDays(startDate, day + iv), type: 'review', intervalDays: iv, tier: iv <= 4 ? 'recent' : 'distant', ...chunk });
      }
    }
    sessions.sort((a, b) => a.date.localeCompare(b.date) || a.fromAyah - b.fromAyah || (a.type === 'new' ? -1 : 1));
    return sessions;
  }

  // Smart silence: gap proportional to the ayah audio duration so the
  // student can shadow-recite in the silence. Falls back when unknown.
  function smartGapMs(durationSec, multiplier, fallbackMs) {
    const m = [1, 1.2, 1.5].includes(multiplier) ? multiplier : 1;
    if (!Number.isFinite(durationSec) || durationSec <= 0) return Math.max(0, fallbackMs || 0);
    return Math.round(durationSec * m * 1000);
  }

  // Cumulative linking queue: ayah1, ayah2, ayah1+2, ayah3, ayah1+2+3, ...
  // Each step's ayahs play in order; repeatsPerAyah applies per step.
  function buildCumulativeQueue(opts) {
    const { surah, fromAyah, toAyah } = opts;
    const repeats = opts.repeatsPerAyah == null ? 1 : opts.repeatsPerAyah;
    validateRange(surah, fromAyah, toAyah);
    if (!Number.isInteger(repeats) || repeats < 1 || repeats > 100) throw new Error('repeatsPerAyah must be 1-100');
    const queue = [];
    for (let end = fromAyah; end <= toAyah; end++) {
      for (let r = 0; r < repeats; r++) {
        for (let ayah = (end === fromAyah ? fromAyah : end); ayah <= end; ayah++) {
          queue.push({ surah: surah.number, ayah, repeatIndex: r + 1, rangeRepeatIndex: end - fromAyah + 1, cumulative: end > fromAyah && ayah === end });
        }
        if (end > fromAyah) {
          for (let ayah = fromAyah; ayah <= end; ayah++) {
            queue.push({ surah: surah.number, ayah, repeatIndex: r + 1, rangeRepeatIndex: end - fromAyah + 1, cumulative: true });
          }
        }
      }
    }
    return queue;
  }

  // 3-tier hifz classification for a plan session.
  function tierFor(session) {
    if (!session || session.type === 'new') return 'new';
    return (session.intervalDays || 0) <= 4 ? 'recent' : 'distant';
  }

  function planToCsv(sessions) {
    const lines = ['date,type,surah,from_ayah,to_ayah,interval_days'];
    for (const s of sessions) {
      lines.push([s.date, s.type, s.surah, s.fromAyah, s.toAyah, s.intervalDays == null ? '' : s.intervalDays].join(','));
    }
    return lines.join('\n') + '\n';
  }

  // Progress helpers (storage-agnostic: caller persists the returned object).
  function markSessionDone(progress, key, isoDate) {
    const next = { ...(progress || {}) };
    next[key] = { done: true, date: isoDate };
    return next;
  }
  function sessionKey(s) { return [s.date, s.type, s.surah, s.fromAyah, s.toAyah].join(':'); }
  function completionStats(sessions, progress) {
    const total = sessions.length;
    const done = sessions.filter((s) => progress && progress[sessionKey(s)] && progress[sessionKey(s)].done).length;
    return { total, done, percent: total ? Math.round((done / total) * 100) : 0 };
  }

  return { REVIEW_INTERVALS_DAYS, pad3, validateRange, buildQueue, buildCumulativeQueue, smartGapMs, tierFor, audioUrl, addDays, buildPlan, planToCsv, markSessionDone, sessionKey, completionStats };
});
