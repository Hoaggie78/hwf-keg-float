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
