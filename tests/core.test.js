const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../src/Core.js');
const S = require('../src/Sample.js');

const run = () => C.computeFloat(S.SAMPLE_ACCOUNTS, S.SAMPLE_MOVES, '2026-12-03', 45);

test('sizes the ways drivers write them', () => {
  assert.equal(C.normalizeSize('1/2'), '1/2 bbl');
  // the spreadsheet turned a typed size into a date: US settings (Jan 2, Jan 6) and UK ones (Feb 1, Apr 1)
  assert.equal(C.normalizeSize(new Date(2026, 0, 2)), '1/2 bbl');
  assert.equal(C.normalizeSize(new Date(2026, 0, 6)), '1/6 bbl');
  assert.equal(C.normalizeSize(new Date(2026, 1, 1)), '1/2 bbl');
  assert.equal(C.normalizeSize(new Date(2026, 3, 1)), '1/4 bbl');
  assert.equal(C.normalizeSize('Half barrel'), '1/2 bbl');
  assert.equal(C.normalizeSize('sixtel'), '1/6 bbl');
  assert.equal(C.normalizeSize('pony'), '1/4 bbl');
  assert.equal(C.normalizeSize('50l'), '50 L');
  assert.equal(C.normalizeSize('tote'), 'tote');
});

test('kegs out per account and size, oldest first (first in, first out), deposits held', () => {
  const r = run();
  assert.deepEqual(r.problems, []);
  const by = Object.fromEntries(r.rows.map((x) => [x.account + ' ' + x.size, x]));
  const fog = by['Fog Bowl Lanes (sample) 1/2 bbl'];
  assert.deepEqual([fog.out, fog.since, fog.days, fog.deposits, fog.status], [2, '2026-09-20', 74, 60, 'Chase (74 days)']);
  const plaza = by['The Plaza Tap (sample) 1/2 bbl'];
  assert.deepEqual([plaza.out, plaza.since, plaza.days, plaza.deposits], [4, '2026-10-10', 54, 120], '7 delivered, 3 back: one from Oct 10 is still out');
  assert.equal(by['The Plaza Tap (sample) 1/6 bbl'].status, 'All back');
  assert.equal(by['Bayside Bistro (sample) 1/6 bbl'].status, 'OK');
  assert.deepEqual(r.totals, { '1/2 bbl': 6, '1/6 bbl': 4 });
  assert.equal(r.rows[0].account, 'Fog Bowl Lanes (sample)', 'longest out first');
});

test('keg IDs: where each one was last seen', () => {
  const k = Object.fromEntries(run().kegs.map((x) => [x.id, x]));
  assert.equal(k.K101.where, 'Brewery');
  assert.deepEqual([k.K102.where, k.K102.days], ['Fog Bowl Lanes (sample)', 74]);
  assert.equal(k.K104.where, 'Brewery');
});

test('problems: unknown account, more empties back than out, IDs on a mixed row', () => {
  const moves = S.SAMPLE_MOVES.concat([
    ['2026-12-01', 'Nowhere Pub', '1/2', 1, 0, 0, 0, '', '', ''],
    ['2026-12-01', 'Bayside Bistro (sample)', '1/2', 0, 3, 0, 0, '', '', ''],
    ['2026-12-02', 'Bayside Bistro (sample)', '1/6', 1, 1, 0, 0, 'K200', '', ''],
    ['', 'Bayside Bistro (sample)', '1/6', 1, 0, 0, 0, '', '', ''],
  ]);
  const p = C.computeFloat(S.SAMPLE_ACCOUNTS, moves, '2026-12-03', 45).problems.join('\n');
  assert.match(p, /Moves row 12: account "Nowhere Pub" isn't on the Accounts tab/);
  assert.match(p, /Bayside Bistro \(sample\) \(1\/2 bbl\): 3 more empties picked up on 2026-12-01 than were out/);
  assert.match(p, /keg IDs on a row with both a delivery and a pickup/);
  assert.match(p, /Moves row 15: no date/);
});

test('all back but deposits still held: a reminder to refund', () => {
  const r = C.computeFloat(S.SAMPLE_ACCOUNTS, [['2026-11-01', 'The Plaza Tap (sample)', '1/2', 2, 0, 60, 0, '', '', ''], ['2026-11-10', 'The Plaza Tap (sample)', '1/2', 0, 2, 0, 0, '', '', '']], '2026-12-03', 45);
  assert.equal(r.rows[0].status, 'All back: refund deposits?');
});

test('chase message to send the account', () => {
  const fog = run().rows[0];
  assert.equal(C.chaseMessage(fog, 'Sample Brewing'), 'Hi Casey, this is Sample Brewing. Our records show 2 1/2 bbl kegs at Fog Bowl Lanes (sample), the oldest since 2026-09-20. Could we pick up any empties on our next delivery? Thanks!');
});
