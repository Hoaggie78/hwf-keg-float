/**
 * Keg Float: which kegs are out at which account, the deposits you're holding, how long the oldest keg has
 * been out (first in, first out), and who to chase. Optional keg IDs show where each keg was last seen.
 * Pure functions, unit-tested in Node.
 */

var ACCOUNT_HEADERS = ['Account', 'Contact', 'Phone', 'Address', 'Notes'];
var MOVE_HEADERS = ['Date', 'Account', 'Size', 'Full kegs delivered', 'Empties picked up', 'Deposit charged ($)', 'Deposit refunded ($)', 'Keg IDs (optional)', 'Driver', 'Note'];
var FLOAT_HEADERS = ['Account', 'Size', 'Kegs out', 'Oldest out since', 'Days out', 'Deposits held', 'Status', 'Contact', 'Phone'];
var SIZES = ['1/2 bbl', '1/4 bbl', '1/6 bbl', '50 L', '30 L', '20 L', 'Other'];

function num(v) {
  if (typeof v === 'number') return v;
  var n = parseFloat(String(v === undefined || v === null ? '' : v).replace(/[^0-9.\-]/g, ''));
  return isNaN(n) ? 0 : n;
}
function key(s) { return String(s || '').trim().toLowerCase(); }
function pad(n) { return ('0' + n).slice(-2); }
function r2(x) { return Math.round(x * 100) / 100; }

function normalizeDate(value) {
  if (Object.prototype.toString.call(value) === '[object Date]') return value.getFullYear() + '-' + pad(value.getMonth() + 1) + '-' + pad(value.getDate());
  var s = String(value || '').trim();
  var m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return m[1] + '-' + pad(m[2]) + '-' + pad(m[3]);
  m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);
  if (m) return (m[3].length === 2 ? '20' + m[3] : m[3]) + '-' + pad(m[1]) + '-' + pad(m[2]);
  return '';
}

function daysBetween(a, b) {
  var p = a.split('-').map(Number), q = b.split('-').map(Number);
  return Math.round((Date.UTC(q[0], q[1] - 1, q[2]) - Date.UTC(p[0], p[1] - 1, p[2])) / 86400000);
}

/** "1/2", "half", "50l", "sixtel" → the size names used in the sheet. */
function normalizeSize(s) {
  // Typing 1/2, 1/4 or 1/6 into a spreadsheet makes a date (Jan 2 in US settings, Feb 1 in UK ones). Read it back.
  if (Object.prototype.toString.call(s) === '[object Date]') {
    var m = s.getMonth() + 1, d = s.getDate();
    var frac = m === 1 && [2, 4, 6].indexOf(d) >= 0 ? '1/' + d : d === 1 && [2, 4, 6].indexOf(m) >= 0 ? '1/' + m : '';
    if (frac) return frac + ' bbl';
  }
  var t = key(s).replace(/\s+/g, '');
  if (/^(1\/2|half|1\/2bbl|halfbarrel|15\.5|15\.5gal)$/.test(t)) return '1/2 bbl';
  if (/^(1\/4|quarter|pony|1\/4bbl|7\.75)$/.test(t)) return '1/4 bbl';
  if (/^(1\/6|sixtel|sixth|1\/6bbl|5\.16)$/.test(t)) return '1/6 bbl';
  if (/^50l?$/.test(t)) return '50 L';
  if (/^30l?$/.test(t)) return '30 L';
  if (/^20l?$/.test(t)) return '20 L';
  return String(s || '').trim() || 'Other';
}

/**
 * The float. chaseDays: flag accounts whose oldest keg has been out longer than this.
 * Returns {rows: [{account, size, out, since, days, deposits, status, contact, phone}], totals: {size: out},
 *          kegs: [{id, size, where, since, days}], problems}
 */
function computeFloat(accountRows, moveRows, today, chaseDays) {
  var chase = num(chaseDays) || 45;
  var accounts = {}, problems = [];
  (accountRows || []).forEach(function (r) { if (String(r[0] || '').trim()) accounts[key(r[0])] = { name: String(r[0]).trim(), contact: String(r[1] || ''), phone: String(r[2] || '') }; });
  var moves = [];
  (moveRows || []).forEach(function (r, i) {
    var d = normalizeDate(r[0]);
    var acct = accounts[key(r[1])];
    if (!d && !String(r[1] || '').trim()) return;
    var where = 'Moves row ' + (i + 2);
    if (!acct) { problems.push(where + ': account "' + r[1] + '" isn\'t on the Accounts tab.'); return; }
    if (!d) { problems.push(where + ': no date.'); return; }
    var out = num(r[3]), back = num(r[4]);
    if (out < 0 || back < 0) { problems.push(where + ': use positive numbers (delivered and picked up are separate columns).'); return; }
    moves.push({ date: d, account: acct.name, size: normalizeSize(r[2]), out: out, back: back, depIn: num(r[5]), depOut: num(r[6]), ids: String(r[7] || '').split(/[,\s]+/).filter(Boolean), row: i });
  });
  moves.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : a.row - b.row; });

  var state = {}; // account|size → {queue of delivery dates, deposits}
  var kegs = {};
  moves.forEach(function (m) {
    var k = m.account + '|' + m.size;
    var s = state[k] || (state[k] = { account: m.account, size: m.size, queue: [], deposits: 0, over: 0 });
    for (var n = 0; n < m.out; n++) s.queue.push(m.date);
    var take = m.back;
    while (take > 0 && s.queue.length) { s.queue.shift(); take--; }
    if (take > 0) { s.over += take; problems.push(m.account + ' (' + m.size + '): ' + take + ' more empt' + (take === 1 ? 'y' : 'ies') + ' picked up on ' + m.date + ' than were out. Check the deliveries, or the size.'); }
    s.deposits = r2(s.deposits + m.depIn - m.depOut);
    m.ids.forEach(function (id) {
      var kk = id.toUpperCase();
      if (m.out > 0 && m.back === 0) kegs[kk] = { id: kk, size: m.size, where: m.account, since: m.date };
      else if (m.back > 0 && m.out === 0) kegs[kk] = { id: kk, size: m.size, where: 'Brewery', since: m.date };
      else problems.push(m.account + ' on ' + m.date + ': keg IDs on a row with both a delivery and a pickup can\'t be placed. Put them on separate rows.');
    });
  });

  var rows = Object.keys(state).map(function (k) {
    var s = state[k], a = accounts[key(s.account)] || {};
    var since = s.queue[0] || '';
    var days = since ? daysBetween(since, today) : '';
    var status = !s.queue.length ? (s.deposits > 0 ? 'All back: refund deposits?' : 'All back') : days > chase ? 'Chase (' + days + ' days)' : 'OK';
    return { account: s.account, size: s.size, out: s.queue.length, since: since, days: days, deposits: s.deposits, status: status, contact: a.contact || '', phone: a.phone || '' };
  }).sort(function (a, b) { return (b.days || -1) - (a.days || -1) || (a.account < b.account ? -1 : 1); });

  var totals = {};
  rows.forEach(function (r) { totals[r.size] = (totals[r.size] || 0) + r.out; });
  var kegList = Object.keys(kegs).sort().map(function (id) { var g = kegs[id]; return { id: id, size: g.size, where: g.where, since: g.since, days: daysBetween(g.since, today) }; });
  return { rows: rows, totals: totals, kegs: kegList, problems: problems };
}

function floatRows(rows) {
  return rows.map(function (r) { return [r.account, r.size, r.out, r.since, r.days, r.deposits, r.status, r.contact, r.phone]; });
}

/** Text to send an account about kegs that have been out a while. */
function chaseMessage(row, brewery) {
  return 'Hi' + (row.contact ? ' ' + String(row.contact).split(/\s+/)[0] : '') + ', this is ' + (brewery || 'the brewery') + '. Our records show ' + row.out + ' ' + row.size + ' keg' + (row.out === 1 ? '' : 's') + ' at ' + row.account + ', the oldest since ' + row.since + '. Could we pick up any empties on our next delivery? Thanks!';
}

if (typeof module !== 'undefined') {
  module.exports = { ACCOUNT_HEADERS: ACCOUNT_HEADERS, MOVE_HEADERS: MOVE_HEADERS, FLOAT_HEADERS: FLOAT_HEADERS, SIZES: SIZES, normalizeSize: normalizeSize, computeFloat: computeFloat, floatRows: floatRows, chaseMessage: chaseMessage };
}
