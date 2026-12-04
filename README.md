# Keg Float

**Know how many kegs are out at every account, how long the oldest has been gone, what deposits you're holding, and who to chase.**

A free Google Sheet for small breweries, cideries and wineries that deliver their own kegs. Your driver logs each stop (full kegs dropped, empties picked up, deposits) from their phone. The sheet works out the float for every account and keg size, flags accounts whose kegs have been out too long, writes the message to send them, and, if you label kegs, shows where each one was last seen.

*Made by [Hoagie Work Force](https://hoagieworkforce.com), hands-on AI and automation help for small businesses in Humboldt County, California. The brewery and accounts in this guide are made up.*

---

## Contents

1. [The problem this fixes](#1-the-problem-this-fixes)
2. [What it does (and doesn't do)](#2-what-it-does-and-doesnt-do)
3. [What you'll see](#3-what-youll-see)
4. [Before you start](#4-before-you-start)
5. [Set it up, step by step](#5-set-it-up-step-by-step)
6. [Every delivery day](#6-every-delivery-day)
7. [If something goes wrong](#7-if-something-goes-wrong)
8. [Questions people ask](#8-questions-people-ask)
9. [Safety and privacy](#9-safety-and-privacy)
10. [Ask Claude or ChatGPT for help](#10-ask-claude-or-chatgpt-for-help)
11. [Want it done for you?](#11-want-it-done-for-you)
12. [For builders](#12-for-builders)

---

## 1. The problem this fixes

- A brewery software firm cites a Brewers Association estimate that **US breweries lose about 3–5% of their kegs each year**. ([Ekos](https://www.goekos.com/blog/keg-tracking-as-you-grow))
- Brewers on ProBrewer ask each other for a keg-tracking spreadsheet they could share. ([ProBrewer](https://discussions.probrewer.com/forum/probrewer-message-board/sales-and-marketing/sales/311717-keg-sales-tracking?p=315111))
- A craft-brewing guide says to start with an inventory at each retail account and track deliveries and pickups from there. ([Craft Brewing Business](https://craftbrewingbusiness.com/packaging-distribution/ultimate-guide-keg-inventory-management/2))

Keg software is built for big distributors. **Keg Float is the simple version: one row per stop, and the sheet does the counting.**

---

## 2. What it does (and doesn't do)

**It does:**

- Take one **Moves** row per account, per keg size, per stop: full kegs delivered, empties picked up, deposit charged or refunded, optional keg IDs, driver, note.
- Accept sizes however your driver writes them: `1/2`, `half barrel`, `sixtel`, `pony`, `50L`…
- Work out the **Float** for each account and size:

  | Column | Meaning |
  |---|---|
  | Kegs out | Delivered minus picked up |
  | Oldest out since | First in, first out: the oldest keg still at the account |
  | Days out | How long that keg has been out |
  | Deposits held | Charged minus refunded |
  | Status | **Chase** (red), OK, All back, or "All back: refund deposits?" |
  | Message to send | Ready to text for every account to chase |

- Show **totals by size** and **total deposits held**.
- If you write **keg IDs** (K101, K102…), the **Kegs** tab shows where each one was last seen and for how long.
- Flag mistakes: an unknown account, more empties picked up than were out, keg IDs on a mixed delivery-and-pickup row.
- Update by itself when you edit.

**It doesn't:**

- Bill accounts or track beer sales.
- Scan barcodes or QR stickers on kegs (that's a [done-for-you](#11-want-it-done-for-you) add-on).
- Cost anything.

---

## 3. What you'll see

**Float** (sample brewery, Dec 3):

| Account | Size | Kegs out | Oldest out since | Days out | Deposits held | Status |
|---|---|---|---|---|---|---|
| Fog Bowl Lanes | 1/2 bbl | 2 | 2026-09-20 | 74 | $60.00 | **Chase (74 days)** |
| The Plaza Tap | 1/2 bbl | 4 | 2026-10-10 | 54 | $120.00 | **Chase (54 days)** |
| Bayside Bistro | 1/6 bbl | 4 | 2026-11-28 | 5 | $80.00 | OK |
| The Plaza Tap | 1/6 bbl | 0 | | | $0.00 | All back |

**Message to send** (Fog Bowl Lanes):

> Hi Casey, this is Sample Brewing. Our records show 2 1/2 bbl kegs at Fog Bowl Lanes (sample), the oldest since 2026-09-20. Could we pick up any empties on our next delivery? Thanks!

**Total out:** 6 × 1/2 bbl, 4 × 1/6 bbl · **Deposits held:** $260.00

---

## 4. Before you start

- [ ] **A Google account**, plus the Google Sheets app on your driver's phone.
- [ ] **Your account list**, and roughly how many kegs are at each one now. If you don't know, see [section 8](#8-questions-people-ask).
- [ ] **About 15 minutes.**

No coding. Every step says exactly what to click.

---

## 5. Set it up, step by step

1. Go to **[sheets.new](https://sheets.new)** and name it **Keg float**.
2. Click **Extensions → Apps Script**. Click in the code, press **Ctrl+A** (**⌘+A** on a Mac) and delete it.
3. Open **[KegFloat.gs](dist/KegFloat.gs)**, click **Copy raw file** (two squares, top right), paste it in, and click **Save**.
4. Close that tab and **reload the sheet**. A **Keg float** menu appears next to **Help**.
5. Click **Keg float → Set up (first time)**:
   1. **Authorisation required** → **OK** → pick your Google account.
   2. **"Google hasn't verified this app"** → **Advanced** → **Go to … (unsafe)**. It's your own script; see [section 9](#9-safety-and-privacy).
   3. Tick **Select all**, click **Continue**, then **Keg float → Set up (first time)** again.
6. **Settings:** your brewery name, and after how many days to chase (45 to start).
7. **Accounts:** Account, Contact, Phone, Address, Notes.
8. **Starting point:** for each account, add one **Moves** row dated today with the kegs that are there now in **Full kegs delivered**, and the Note "Opening count".
9. **Share** the sheet with your driver as **Editor**.

**Want to see it first?** Click **Keg float → Load sample brewery (demo)**.

---

## 6. Every delivery day

At each stop, the driver opens the sheet in the Google Sheets app and adds a **Moves** row:

| Date | Account | Size | Full kegs delivered | Empties picked up | Deposit charged | Deposit refunded | Keg IDs |
|---|---|---|---|---|---|---|---|
| 2026-12-03 | The Plaza Tap | 1/2 | 2 | 3 | 60 | 90 | |

Two sizes at one stop means two rows. Then check the **Float** tab and send the **Message to send** for anything in red.

---

## 7. If something goes wrong

| What you see | What it means | What to do |
|---|---|---|
| "account … isn't on the Accounts tab" | A typo or a new account. | Pick from the dropdown, or add it to Accounts. |
| "… more empties picked up … than were out" | A delivery wasn't logged, or the size is wrong. | Find the missing delivery, or fix the size. |
| "keg IDs on a row with both a delivery and a pickup" | IDs can't tell which way they went. | Use two rows: one delivery, one pickup. |
| "no date" | The date is blank. | Fill it in. |
| Float didn't update | Big sheets can be slow. | **Keg float → Refresh the float**. |
| No **Keg float** menu | Not reloaded, or script not saved. | Reload; check Extensions → Apps Script. |
| "Google hasn't verified this app" | Normal for your own script. | **Advanced → Go to … (unsafe)**, tick **Select all**, **Continue**. |
| A size shows as a date (like 2026-01-02), or "more empties picked up than were out" | The spreadsheet turned a typed 1/2 or 1/6 into a date. | **Set up** makes the Size column plain text so it can't happen to new rows. Older rows are read back correctly; retype them as 1/2 if you want them to look right.  |

Still stuck? Email **contact@hoagieworkforce.com** or call or text **(707) 502-2302**.

---

## 8. Questions people ask

**Does it cost anything?** No.

**I don't know what's out right now.** Do a one-time count: visit or call each account, count kegs by size, and enter them as an "Opening count". From then on, the sheet keeps it.

**Do I have to label kegs?** No. Counts work without IDs. IDs (paint, stickers, stamped numbers) just tell you exactly which keg is where.

**Different deposit per size?** Type the actual dollars on each row; the sheet just adds them up.

**Can my driver use it offline?** The Google Sheets app saves edits and syncs when back in signal. Turn on offline use in the app's settings.

---

## 9. Safety and privacy

- **Your accounts and numbers stay in your Google account.** Hoagie Work Force can't see them.
- **The script only works on this spreadsheet**, with no outside connections. You can read every line in [`dist/KegFloat.gs`](dist/KegFloat.gs).
- **Why Google says "unverified":** Google only verifies apps published for the public. A script you paste into your own sheet never is.

---

## 10. Ask Claude or ChatGPT for help

Add the free **Keg Float helper** to Claude or ChatGPT. It turns your **old delivery logs into Moves rows**, plans an opening count, writes friendly chase messages, and drafts a one-paragraph keg deposit policy for your accounts. Two-minute instructions: **[ai/README.md](ai/README.md)**.

---

## 11. Want it done for you?

**Hoagie Work Force** can clean your existing delivery logs into this sheet, add a phone form for drivers, and set up QR stickers on kegs that drivers scan at each stop.

That's an **HWF-103 "Spreadsheet cleanup"** plus a small **HWF-101** form: fixed prices agreed in writing first, with 30 days of free fixes.

**[Book a free session](https://hoagieworkforce.com/#contact)** · call or text **(707) 502-2302** · **contact@hoagieworkforce.com**

---

## 12. For builders

| File | What it does |
|---|---|
| `src/Core.js` | Size normalization, first-in-first-out float per account and size, deposits, chase status, totals, per-keg last location, problems, chase message. Unit-tested. |
| `src/Sheet.js` | Menu, tabs, dropdowns, `onEdit` refresh, Float and Kegs output. No outside connections. |
| `src/Sample.js` | The made-up brewery. |
| `dist/KegFloat.gs` | The one file to paste (`npm run bundle`). |
| `ai/` | Claude skill and ChatGPT GPT (`npm run build-ai`). |

```sh
npm test
```

Issues and pull requests are welcome.

## License

[MIT](LICENSE): free for anyone to use, change and share, including in a business.
