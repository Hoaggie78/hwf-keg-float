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
