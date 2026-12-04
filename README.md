# EMIKIt — The Rate Just Went Up. What Does Your EMI Do Now?

A home-loan EMI calculator built around the RBI MPC decision of **4 Dec 2026**:
the repo rate was raised **50 basis points to 6.00%** (from 5.50%). SDF 5.75%,
MSF / Bank Rate 6.25%, FY27 GDP forecast 7.5%, CPI 5.3%. No account, no backend
— everything is saved only in your browser (localStorage).

**Live:** https://abhiramunni.github.io/emikit/

## What it does

- **EMI calculator** — loan amount (₹1 lakh–₹2 crore), interest rate (6–18%),
  tenure (1–30 years), with sliders and number inputs. Live outputs: monthly
  EMI, total interest, total payable, interest share, and a principal-vs-interest
  SVG donut. A plain-words line reads "For every ₹100 you borrow, you pay back
  about ₹X in total."
- **The 50 bps hike, on your loan** — takes your calculator loan, adds 0.50% to
  the rate, and shows the new EMI, the extra per month, and the extra over the
  full tenure. Two choice cards: (A) pay the higher EMI and keep the tenure, or
  (B) keep the same EMI and stretch the tenure (computed in years + months).
  A one-line verdict states which choice costs less interest overall.
- **Compare two loans** — Loan A vs Loan B, each with amount / rate / tenure.
  Shows EMI and total interest each, with a "cheaper by ₹X interest" badge on
  the winner.
- **Prepayment planner** — extra ₹/month slider (₹0–₹50,000). A month-by-month
  simulation shows months saved, interest saved, and the new payoff month/year
  counted from Dec 2026.
- **FD flip side** — deposit, rate and years to maturity with quarterly
  compounding, plus the note that a hike usually lifts FD rates a little too.
- **Amortisation chart** — yearly remaining-balance bars for the first 10 years
  plus the final year of your loan.
- **Loan-type rate guide** — indicative Dec 2026 starting rates: Home 8.35–9.50%,
  Car 8.70–10.50%, Personal 10.50–16.00%, Education 8.50–12.00%. Labelled
  "Indicative, Dec 2026 — check with your bank".
- **"Ask your bank" checklist** — 6 questions with plain explanations
  (floating vs fixed, reset date, EMI vs tenure, prepayment charge, balance
  transfer, spread over repo), ticks persisted, with a progress ring.
- **Six plain-language guides** — repo rate vs your loan, fixed vs floating,
  reset dates, prepayment charges, balance transfer, FD laddering. 2–4 short
  sentences each, no jargon without an explanation.
- **Saved presets** — name and save the current calculator settings, up to 3,
  load or delete any time.
- **Copy summary / erase-all** — copy a plain-text summary of the calculator
  and hike impact; erase everything with a two-tap confirm.
- **Rate ticker** — scrolling strip at the top with the 4 Dec 2026 MPC figures,
  each labelled "RBI MPC decision, 4 Dec 2026".

## The maths

- Monthly rate r = annual rate / 12 / 100.
- EMI = P × r × (1+r)^n / ((1+r)^n − 1); if r = 0, EMI = P / n.
- Tenure stretch (keep the same EMI at the new rate):
  n2 = ln(EMI / (EMI − P×r2)) / ln(1+r2), with r2 the new monthly rate.
- Prepayment: simulated month by month — interest = balance × r, principal
  part = EMI + extra − interest — stopping when the balance reaches zero
  (capped at 600 months).
- FD maturity = P × (1 + rate/400)^(4 × years) (quarterly compounding).

Ground truths (asserted in the QA suite on every run):

- EMI(₹50,00,000, 8.50%, 240 months) = ₹43,391 (asserted 43,300–43,500).
- Same loan at 9.00% = ₹44,986 (asserted 44,900–45,100); extra ≈ ₹1,595/month.
- Tenure stretch at 9% keeping the old EMI ≈ 267 months (asserted 260–275).
- FD ₹1,00,000 @ 7.00% for 1 year, quarterly = ₹1,07,186 (asserted 107,100–107,300).
- Prepaying ₹5,000/month extra on the default loan saves 53 months and
  about ₹13,89,250 in interest; the loan ends Jul 2042 instead of Dec 2046.

## How to use

1. Set your loan amount, rate and tenure in the calculator.
2. Read the dark "hike" band — it shows what the 50 bps rise does to your EMI
   and which of the two choices costs less.
3. Compare two offers, or test a prepayment amount, before you call your bank.
4. Tick off the 6 bank questions as you get answers, and save the loan as a
   preset to compare later.

## Privacy

No account, no server, no tracking. Everything you type is stored only in your
browser under localStorage key `emikit_v1`. Erase-all wipes it in two taps.

## Disclaimer

Indicative calculator, not financial advice. Rates are indicative for Dec 2026 —
confirm the exact rate, reset date and charges with your lender. Repo, SDF, MSF,
GDP and CPI figures are from the RBI MPC decision of 4 Dec 2026 as reported by
The Hindu, CNBC-TV18 and NDTV Profit.

## Files

- `index.html` — the app with photos embedded (local copy)
- `index-publish.html` — the publish version, referencing the two webp files
- `emikit-hero.webp`, `emikit-flatlay.webp` — photos (repo root, referenced by
  the publish file)
- `qa-test.js` — headless jsdom QA suite (run: `node qa-test.js`)
- `inject.py` — embeds the two webp files into index.html
- `make-publish.py` — builds index-publish.html from index.html
- `split-publish.py` — splits index-publish.html into ~3.5KB pubchunks
- `favicon.svg`, `.nojekyll`, `LICENSE`, `MANIFEST.txt`, `404.html`, `robots.txt`
