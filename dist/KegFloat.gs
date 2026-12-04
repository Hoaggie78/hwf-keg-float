/**
 * @OnlyCurrentDoc
 * Keg Float 0.1.0: a free Hoagie Work Force tool. https://github.com/Hoaggie78/hwf-keg-float
 * Paste this whole file into Extensions > Apps Script (replacing what is there), save, then reload the sheet.
 * Generated from src/ by tools/bundle.js. Edit src/, not this file.
 */
// ===== Core.js =====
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

// ===== Sample.js =====
/**
 * Keg Float: a made-up brewery's accounts and keg moves. Not real businesses or people.
 */

var SAMPLE_ACCOUNTS = [
  ['Bayside Bistro (sample)', 'Morgan', '(707) 555-0144', '400 Test Blvd, Eureka', 'Back door'],
  ['The Plaza Tap (sample)', 'Riley', '(707) 555-0150', '1 Sample Plaza, Arcata', ''],
  ['Fog Bowl Lanes (sample)', 'Casey', '(707) 555-0160', '77 Demo Way, McKinleyville', 'Slow on empties'],
];

var SAMPLE_MOVES = [
  ['2026-09-20', 'Fog Bowl Lanes (sample)', '1/2', 3, 0, 90, 0, 'K101, K102, K103', 'Jo', ''],
  ['2026-10-10', 'The Plaza Tap (sample)', '1/2 bbl', 4, 0, 120, 0, '', 'Jo', ''],
  ['2026-10-10', 'The Plaza Tap (sample)', 'sixtel', 6, 0, 120, 0, '', 'Jo', ''],
  ['2026-10-24', 'The Plaza Tap (sample)', '1/2 bbl', 0, 3, 0, 90, '', 'Jo', ''],
  ['2026-10-24', 'Fog Bowl Lanes (sample)', '1/2 bbl', 0, 1, 0, 30, 'K101', 'Jo', ''],
  ['2026-11-07', 'Bayside Bistro (sample)', '1/2 bbl', 2, 0, 60, 0, 'K104, K105', 'Sam', ''],
  ['2026-11-07', 'The Plaza Tap (sample)', '1/2 bbl', 3, 0, 90, 0, '', 'Sam', ''],
  ['2026-11-21', 'The Plaza Tap (sample)', '1/6 bbl', 0, 6, 0, 120, '', 'Jo', 'All sixtels back'],
  ['2026-11-21', 'Bayside Bistro (sample)', '1/2 bbl', 0, 2, 0, 60, 'K104, K105', 'Jo', ''],
  ['2026-11-28', 'Bayside Bistro (sample)', '1/6 bbl', 4, 0, 80, 0, '', 'Sam', ''],
];

if (typeof module !== 'undefined') module.exports = { SAMPLE_ACCOUNTS: SAMPLE_ACCOUNTS, SAMPLE_MOVES: SAMPLE_MOVES };

// ===== Sheet.js =====
/**
 * Keg Float: the spreadsheet (Apps Script only).
 * Tabs: Settings, Accounts, Moves (every delivery and pickup), Float (worked out), Kegs (where each ID'd keg is).
 */

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Keg float')
    .addItem('Set up (first time)', 'setUp')
    .addItem('Refresh the float', 'refresh')
    .addSeparator()
    .addItem('Load sample brewery (demo)', 'loadSampleData')
    .addToUi();
}

function onEdit(e) {
  var n = e && e.range && e.range.getSheet().getName();
  if (n === 'Moves' || n === 'Accounts') { try { refresh_(); } catch (err) { /* Refresh shows problems */ } }
}

function setUp() {
  var s = header_('Settings', ['Setting', 'Value', 'What it means'], [220, 160, 520]);
  if (s.getLastRow() < 2) s.getRange(2, 1, 2, 3).setValues([['Brewery name', 'Sample Brewing', 'Used in the chase messages.'], ['Chase after (days)', 45, 'Flag an account when its oldest keg has been out longer than this.']]);
  header_('Accounts', ACCOUNT_HEADERS, [220, 120, 130, 260, 240]);
  var m = header_('Moves', MOVE_HEADERS, [100, 220, 90, 140, 140, 140, 150, 180, 90, 200]);
  m.getRange('B2:B').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInRange(sheet_('Accounts').getRange('A2:A'), true).build());
  m.getRange('C2:C').setNumberFormat('@'); // so a typed 1/2 stays a keg size, not a date
  m.getRange('C2:C').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(SIZES).setAllowInvalid(true).build());
  m.getRange('F2:G').setNumberFormat('$#,##0.00');
  sheet_('Float'); sheet_('Kegs');
  var first = SpreadsheetApp.getActive().getSheetByName('Sheet1');
  if (first && first.getLastRow() < 1) SpreadsheetApp.getActive().deleteSheet(first);
  SpreadsheetApp.getActive().setActiveSheet(sheet_('Accounts'));
  SpreadsheetApp.getUi().alert('Set up. List your accounts, then log every delivery and pickup on Moves (one row per account and keg size). Your driver can do it from the Google Sheets phone app. The Float tab updates itself.');
}

function header_(name, headers, widths) {
  var s = sheet_(name);
  if (s.getLastRow() >= 1) return s;
  s.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold');
  s.setFrozenRows(1);
  widths.forEach(function (w, i) { s.setColumnWidth(i + 1, w); });
  return s;
}

function rows_(name, width) {
  var s = sheet_(name);
  return s.getLastRow() < 2 ? [] : s.getRange(2, 1, s.getLastRow() - 1, width).getValues();
}

function setting_(name) {
  var r = rows_('Settings', 2).filter(function (x) { return x[0] === name; })[0];
  return r ? r[1] : '';
}

function today_() { return Utilities.formatDate(new Date(), SpreadsheetApp.getActive().getSpreadsheetTimeZone(), 'yyyy-MM-dd'); }

function refresh() {
  var res = refresh_();
  SpreadsheetApp.getActive().setActiveSheet(sheet_('Float'));
  var chase = res.rows.filter(function (r) { return /^Chase/.test(r.status); }).length;
  SpreadsheetApp.getUi().alert('Kegs out: ' + Object.keys(res.totals).map(function (s) { return res.totals[s] + ' × ' + s; }).join(', ') + (chase ? '. ' + chase + ' to chase.' : '.') + (res.problems.length ? '\n\nCheck:\n' + res.problems.slice(0, 10).join('\n') : ''));
}

function refresh_() {
  var res = computeFloat(rows_('Accounts', ACCOUNT_HEADERS.length), rows_('Moves', MOVE_HEADERS.length), today_(), setting_('Chase after (days)'));
  var f = sheet_('Float');
  f.clear();
  f.getRange(1, 1, 1, FLOAT_HEADERS.length + 1).setValues([FLOAT_HEADERS.concat(['Message to send'])]).setFontWeight('bold');
  f.setFrozenRows(1);
  var rows = floatRows(res.rows);
  if (rows.length) {
    var brewery = String(setting_('Brewery name') || '');
    f.getRange(2, 1, rows.length, FLOAT_HEADERS.length + 1).setValues(rows.map(function (r, i) { return r.concat([/^Chase/.test(res.rows[i].status) ? chaseMessage(res.rows[i], brewery) : '']); }));
    f.getRange(2, 6, rows.length, 1).setNumberFormat('$#,##0.00');
    res.rows.forEach(function (r, i) { if (/^Chase/.test(r.status)) f.getRange(i + 2, 1, 1, FLOAT_HEADERS.length).setBackground('#fde2e1'); });
  }
  var at = rows.length + 3;
  var sizes = Object.keys(res.totals);
  f.getRange(at, 1).setValue('Total kegs out').setFontWeight('bold');
  if (sizes.length) f.getRange(at + 1, 1, sizes.length, 2).setValues(sizes.map(function (s) { return [s, res.totals[s]]; }));
  var dep = res.rows.reduce(function (a, r) { return a + r.deposits; }, 0);
  f.getRange(at + sizes.length + 2, 1, 1, 2).setValues([['Deposits held', dep]]).setFontWeight('bold');
  f.getRange(at + sizes.length + 2, 2).setNumberFormat('$#,##0.00');
  if (res.problems.length) f.getRange(at + sizes.length + 4, 1).setValue('Check: ' + res.problems.join(' | ')).setFontColor('#a33');
  [220, 80, 80, 120, 80, 110, 170, 100, 130, 520].forEach(function (w, i) { f.setColumnWidth(i + 1, w); });
  var k = sheet_('Kegs');
  k.clear();
  k.getRange(1, 1, 1, 5).setValues([['Keg ID', 'Size', 'Last seen at', 'Since', 'Days']]).setFontWeight('bold');
  if (res.kegs.length) k.getRange(2, 1, res.kegs.length, 5).setValues(res.kegs.map(function (g) { return [g.id, g.size, g.where, g.since, g.days]; }));
  else k.getRange(2, 1).setValue('Only filled in if you write keg IDs on the Moves tab (optional).');
  return res;
}

function loadSampleData() {
  var ui = SpreadsheetApp.getUi();
  if (rows_('Accounts', 1).length && ui.alert('Replace Accounts and Moves with the made-up sample brewery?', ui.ButtonSet.YES_NO) !== ui.Button.YES) return;
  if (sheet_('Settings').getLastRow() < 2) setUp();
  [['Accounts', SAMPLE_ACCOUNTS], ['Moves', SAMPLE_MOVES]].forEach(function (x) {
    var s = sheet_(x[0]);
    if (s.getLastRow() > 1) s.getRange(2, 1, s.getLastRow() - 1, s.getLastColumn()).clearContent();
    if (x[0] === 'Moves') s.getRange('C2:C').setNumberFormat('@');
    s.getRange(2, 1, x[1].length, x[1][0].length).setValues(x[1]);
  });
  refresh();
}

function sheet_(name) {
  var ss = SpreadsheetApp.getActive();
  return ss.getSheetByName(name) || ss.insertSheet(name);
}
