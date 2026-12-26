# YuanZen

A bilingual student budget for international students in China. Created by Viktoriia Gavrikova. Independent project.

## Run locally

Open the static website in a modern browser. For local development, run `python3 -m http.server 8080` and open http://localhost:8080. No build, registration or API key. Run `node test.cjs` to check the budget calculations.

## GitHub Pages

Use the contents of this archive as the root of a new repository, with index.html at the top level. Enable Pages from the main branch and root folder. Use a separate origin for other applications that might access the same browser storage.

## Try it

Choose Set up budget. Enter a transfer of 800 USD and a manual rate of 0.2 USD per yuan. Set a monthly savings goal of 500 yuan. Record a 2,500 yuan expense. The available amount is 1,000 yuan and drops to 600 if the expected transfer buys 10% fewer yuan. These are illustrative values.

## Model

All monthly values use China time. Costs and savings are in yuan. Foreign contributions are divided by foreign units per yuan after percentage fees. Only pending transfers are exposed. Move received amounts to the yuan field and reduce the pending amount accordingly. The savings goal is a reservation, not a transfer. Monetary entries use integer cents. Daily allowance rounds down and includes today. Negative balances are shown as shortfalls.

The example is independent of real entries. First save replaces it. All personal records are kept in localStorage on the current origin and browser, without encryption or cloud backup. Clearing browser data removes them. Do not enter sensitive identifiers. The About section includes the founder's public contact. No survey records are included.

## Rates

Frankfurter v2 reference data, https://frankfurter.dev/. Only a generic CNY rates request is sent. The browser caches rates for one hour and allows manual refresh. A dated snapshot ships for offline fallback. Past plans use their last stored rate, or the available rate at entry for backfilled plans. Use a manual quote to record a historical or bank rate. This tool provides estimates and does not execute transactions.

## Assets

Local Inter and Source Serif 4 fonts, Lucide icons and flag-icons. See licenses.txt. Original AI-assisted landscape and brand design.

## Development and attribution

Viktoriia Gavrikova conducted the student survey, identified the planning problem, defined the features, selected the design and supplied the founder avatar. AI tools (ChatGPT and Codex) were used extensively for coding, interface design, testing, writing, translation and research assistance. The landscape and logo were created with AI assistance. The example uses simulated amounts. No participant-level data is distributed.
