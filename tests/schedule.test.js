'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const surahs = require('../src/surahs.js');
const S = require('../src/schedule.js');

test('surah metadata: 114 surahs, 6236 ayahs total', () => {
  assert.equal(surahs.length, 114);
  assert.equal(surahs.reduce((a, s) => a + s.ayahs, 0), 6236);
  assert.equal(surahs[0].name, 'Al-Fatihah');
  assert.equal(surahs[113].ayahs, 6);
});

test('buildQueue repeats each ayah then the whole range', () => {
  const q = S.buildQueue({ surah: surahs[111], fromAyah: 1, toAyah: 2, repeatsPerAyah: 3, rangeRepeats: 2 });
  assert.equal(q.length, 12);
  assert.deepEqual(q.slice(0, 4).map((x) => x.ayah), [1, 1, 1, 2]);
  assert.equal(q[6].rangeRepeatIndex, 2);
});

test('buildQueue rejects out-of-range ayahs', () => {
  assert.throws(() => S.buildQueue({ surah: surahs[111], fromAyah: 1, toAyah: 5 }));
  assert.throws(() => S.buildQueue({ surah: surahs[111], fromAyah: 3, toAyah: 2 }));
});

test('audioUrl fills placeholders', () => {
  assert.equal(S.audioUrl('https://x.test/{surah3}{ayah3}.mp3', 2, 255), 'https://x.test/002255.mp3');
  assert.equal(S.audioUrl('https://x.test/{surah}/{ayah}.mp3', 112, 1), 'https://x.test/112/1.mp3');
  assert.equal(S.audioUrl('', 1, 1), '');
});

test('buildPlan chunks daily and schedules spaced reviews', () => {
  const plan = S.buildPlan({ surah: surahs[77], fromAyah: 1, toAyah: 12, ayahsPerDay: 5, startDate: '2027-01-01' });
  const news = plan.filter((s) => s.type === 'new');
  assert.deepEqual(news.map((s) => [s.date, s.fromAyah, s.toAyah]), [
    ['2027-01-01', 1, 5], ['2027-01-02', 6, 10], ['2027-01-03', 11, 12],
  ]);
  // first chunk reviewed at +1,+2,+4,+7,+14,+30 days
  const firstReviews = plan.filter((s) => s.type === 'review' && s.fromAyah === 1).map((s) => s.date);
  assert.deepEqual(firstReviews, ['2027-01-02', '2027-01-03', '2027-01-05', '2027-01-08', '2027-01-15', '2027-01-31']);
  assert.equal(plan.length, 3 * 7);
});

test('planToCsv and progress stats', () => {
  const plan = S.buildPlan({ surah: surahs[0], fromAyah: 1, toAyah: 7, ayahsPerDay: 7, startDate: '2027-02-01' });
  const csv = S.planToCsv(plan);
  assert.ok(csv.startsWith('date,type,surah,from_ayah,to_ayah,interval_days\n2027-02-01,new,1,1,7,\n'));
  let progress = S.markSessionDone({}, S.sessionKey(plan[0]), '2027-02-01');
  assert.deepEqual(S.completionStats(plan, progress), { total: 7, done: 1, percent: 14 });
});

test('smartGapMs scales with duration and falls back safely', () => {
  assert.equal(S.smartGapMs(4, 1, 2000), 4000);
  assert.equal(S.smartGapMs(4, 1.2, 2000), 4800);
  assert.equal(S.smartGapMs(4, 1.5, 2000), 6000);
  assert.equal(S.smartGapMs(0, 1.5, 2000), 2000);
  assert.equal(S.smartGapMs(NaN, 9, 1500), 1500);
});

test('buildCumulativeQueue links ayahs cumulatively', () => {
  const q = S.buildCumulativeQueue({ surah: surahs[111], fromAyah: 1, toAyah: 3, repeatsPerAyah: 1 });
  assert.deepEqual(q.map((x) => x.ayah), [1, 2, 1, 2, 3, 1, 2, 3]);
  assert.throws(() => S.buildCumulativeQueue({ surah: surahs[111], fromAyah: 1, toAyah: 9 }));
});

test('buildCumulativeQueue plays a single ayah once by default', () => {
  const surah = surahs[111];
  const opts = { surah, fromAyah: surah.ayahs, toAyah: surah.ayahs };
  const q = S.buildCumulativeQueue(opts);
  assert.deepEqual(q.map((x) => [x.ayah, x.repeatIndex, x.cumulative]), [[surah.ayahs, 1, false]]);
  assert.equal(S.buildCumulativeQueue({ ...opts, repeatsPerAyah: 100 }).length, 100);
});

test('buildCumulativeQueue repeats each step from the selected starting ayah', () => {
  const q = S.buildCumulativeQueue({ surah: surahs[111], fromAyah: 2, toAyah: 3, repeatsPerAyah: 2 });
  // Each repeat of step two plays 3 on its own, then links 2 and 3.
  assert.deepEqual(q.map((x) => [x.ayah, x.repeatIndex, x.rangeRepeatIndex]), [
    [2, 1, 1], [2, 2, 1],
    [3, 1, 2], [2, 1, 2], [3, 1, 2],
    [3, 2, 2], [2, 2, 2], [3, 2, 2],
  ]);
});

test('buildCumulativeQueue rejects invalid ranges and repeat counts', () => {
  const surah = surahs[111];
  for (const [fromAyah, toAyah] of [[0, 1], [3, 2], [1.5, 2]]) {
    assert.throws(() => S.buildCumulativeQueue({ surah, fromAyah, toAyah }));
  }
  for (const repeatsPerAyah of [0, 1.5, 101]) {
    assert.throws(() => S.buildCumulativeQueue({ surah, fromAyah: 1, toAyah: 2, repeatsPerAyah }), /repeatsPerAyah/);
  }
});

test('plan sessions carry 3-tier labels', () => {
  const plan = S.buildPlan({ surah: surahs[0], fromAyah: 1, toAyah: 7, ayahsPerDay: 7, startDate: '2027-02-01' });
  assert.deepEqual([...new Set(plan.map((x) => x.tier))].sort(), ['distant', 'new', 'recent']);
  assert.equal(S.tierFor({ type: 'review', intervalDays: 30 }), 'distant');
  assert.equal(S.tierFor({ type: 'review', intervalDays: 2 }), 'recent');
});
