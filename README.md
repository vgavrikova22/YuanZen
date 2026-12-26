# YuanZen

**Can I pay rent on time if my next transfer is late or buys fewer yuan?**

YuanZen is a bilingual cash flow and exchange rate planner for international students in China. It works in English and Russian without an account.

[Open YuanZen](https://vgavrikova22.github.io/YuanZen/) · [Try Risk Lab](https://vgavrikova22.github.io/YuanZen/#risk) · [Research background](https://vgavrikova22.github.io/YuanZen/#about)

![Jade mountains, a lake and a small boat in the YuanZen landscape](lake.webp)

## Try the sample in 30 seconds

Open Risk Lab in a fresh browser session. In the example a student started with ¥3,150 and has spent ¥1,150. A $600 transfer is expected at an illustrative 0.15 USD per CNY.

| Monthly plan | Expected | Rate drops 10% |
|---|---:|---:|
| Cash on hand | ¥2,000 | ¥2,000 |
| Pending transfer | ¥4,000 | ¥3,600 |
| Unpaid bills and daily essentials | ¥4,000 | ¥4,000 |
| Savings goal | ¥1,000 | ¥1,000 |
| **Free budget** | **¥1,000** | **¥600** |

A 10% exchange rate decline cuts the free budget by **40%**. Select **Both + cost** to add a seven-day delay and a ¥300 cost. Open **Calendar** to see the first shortfall. Move the reserve slider to compare the cost of each choice.

## How the research shaped the tool

I asked international students in mainland China how they would cover a hypothetical ¥400 shortfall. In my survey, students who depended entirely on currency conversion more often said they would cut spending to cover the full amount. Among those willing to use savings, both groups planned to withdraw ¥200 on average. These were stated intentions. In Risk Lab each user decides how much of a loss to absorb from savings.

## Plan a month

1. Choose **Set up budget**. Enter opening yuan funds, the foreign amount, commission and an optional bank rate in units per yuan. Enter your savings goal. Expand the reserve section if needed.
2. Choose a transfer date and status in the same form. In Budget use **+ Add** for additional transfers. When it arrives, change its status to Received and enter the actual net credit. Do not also add it to opening funds.
3. Add unpaid bills. Mark a saved bill as paid today to turn it into an expense. Avoid including the same cost in your daily minimum or entering it twice.
4. Test rate declines, delays and one-off purchases. Use the stress map and reverse limits to see which dates and obligations constrain spending.

In Exchange rates, expand **All exchange rates** to search the full list. Historical scenarios show the latest check time. If the exchange rates are unchanged, the app confirms that the check succeeded. Open the comparison below the chart to see each month.

## Assumptions and limitations

- Months are independent, in China time. Transfers without a current or future date are excluded from projections until updated. Manually reschedule a transfer crossing a month boundary. Received money stays fixed.
- The model subtracts a one-off expense immediately. Transfers precede same-day bills. The daily minimum applies from today through month-end. The monthly savings goal is reserved on the last day. Daily discretionary capacity is the minimum over days of cumulative funds remaining divided by days elapsed, rounded down to the fen. A deficit sets that limit to zero.
- The reverse test holds other factors fixed, changing the rate in basis points or the delay in whole days across all pending transfers. Critical rates quote yuan per foreign unit for one transfer at a time. A rate cannot fix a shortfall before arrival.
- The reserve slider tests use of existing savings for the monthly loss. The repeat scenario assumes no replenishment or later recovery. A temporary liquidity gap is shown separately.
- Historical comparison assumes the entire foreign amount is available from the start. Conversions use the first available quote on or after each scheduled date, with percentage and fixed costs per conversion. It compares net receipts, without interest or a model of payment deadlines. These scenarios do not predict future rates.

## Data and privacy

The converter supports 42 currencies including CNY. [Frankfurter](https://frankfurter.dev/) supplies dated reference rates and optional daily history, with stored fallback when available. The included 2025 USD/CNY example uses selected observations from the Federal Reserve Board via [FRED DEXCHUS](https://fred.stlouisfed.org/series/DEXCHUS). Bank rates may differ.

The GitHub Pages site uses Umami for website analytics. Dates and currency codes may be sent for rate lookups. Plans and expenses stay unencrypted in this browser without cloud backup. Clearing site data removes them. No participant-level records are distributed. YuanZen does not move money or connect to bank accounts.

## Development

Run the following commands with Node.js and Python 3. No build step or API key is required.

```sh
node test.cjs
node risk.test.cjs
node --test ui.test.cjs
python3 -m http.server 8080
```

Open [localhost:8080](http://localhost:8080). The cash flow and stress calculations are in [engine.js](engine.js). The tests cover currency selectors, conversions, monthly boundaries, reserve limits, timing and joint shocks.

## Author and credits

[Viktoriia Gavrikova](https://github.com/vgavrikova22) · Founder & Researcher

I conducted the survey, defined the problem and features, selected the design direction and supplied the avatar. I used ChatGPT and Codex extensively for research analysis, writing, translation, interface design, code generation, debugging and testing. AI tools also helped create the landscape and logo.

Third-party assets include Inter, Source Serif 4, Lucide and flag-icons. See [license notices](licenses.txt).
