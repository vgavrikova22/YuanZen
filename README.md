# YuanZen

**How much can I spend today if my next transfer buys fewer yuan?**

YuanZen helps international students in China plan spending in CNY while receiving money in another currency. It works in English and Russian without an account.

[Open YuanZen](https://vgavrikova22.github.io/YuanZen/) · [Explore the budget](https://vgavrikova22.github.io/YuanZen/#budget) · [Read the research background](https://vgavrikova22.github.io/YuanZen/#about)

![Jade mountains, a lake and a small boat in the YuanZen landscape](lake.webp)

## Try the sample in 30 seconds

Open the app in a fresh browser session and select **Budget**. In the sample, a student already has ¥2,000 and expects a $600 transfer. The illustrative rate is 0.15 USD per CNY. Look at **Currency risk** to see how much of the plan depends on that transfer.

| Monthly plan | Expected | Transfer buys 10% fewer yuan |
|---|---:|---:|
| Already in CNY | ¥2,000 | ¥2,000 |
| Expected transfer in CNY | ¥4,000 | ¥3,600 |
| Recorded expenses | ¥2,750 | ¥2,750 |
| Savings goal | ¥800 | ¥800 |
| **Available to spend** | **¥2,450** | **¥2,050** |

The ¥400 loss reduces available spending by **16.3%**. The money already held in yuan stays unchanged. All example amounts are simulated.

## Why savings come first

I asked international students in mainland China how they would cover a hypothetical ¥400 shortfall. In my survey, students who depended entirely on currency conversion more often said they would cut spending to cover the full amount. Among those willing to use savings, both groups planned to withdraw ¥200 on average.

The survey captures intentions in a hypothetical situation. It informed a design choice. Users set their own savings goal before the app calculates a daily spending limit.

## How to use your own budget

1. Choose **Set up budget**. Enter existing yuan funds and the expected transfer separately. Select the transfer currency and enter any percentage fee.
2. Use the reference rate or enter the bank's quote in foreign currency units per yuan. Set a monthly savings goal.
3. Record expenses in yuan. When a transfer arrives, move the amount received into yuan funds and reduce the pending transfer to avoid double counting.
4. Review the spending breakdown, daily limit and 10% downside scenario. When the balance is negative, the app shows the shortfall.

The daily limit divides available spending by the remaining calendar days in China, including today. It rounds down to the nearest fen. The stress scenario is illustrative and does not predict exchange rates.

## Data and privacy

- The converter supports 42 currencies, including CNY. [Frankfurter](https://frankfurter.dev/) supplies reference rates. The app shows dates and can fall back to stored rates. Bank quotes may differ.
- The exchange-rate request contains no budget entries. Plans and expenses stay in browser local storage. They are unencrypted and have no cloud backup. Clearing site data removes them.
- No survey responses are included. YuanZen does not move money or connect to bank accounts.

## Development

Static HTML, CSS and JavaScript. No build step or API key is required. From the project root, run the tests with Node.js and serve locally with Python 3.

```sh
node test.cjs
python3 -m http.server 8080
```

Open [localhost:8080](http://localhost:8080). [math.js](math.js) contains the calculations, [app.js](app.js) handles the interface and [test.cjs](test.cjs) checks the budget model, currency pairs and currency selectors.

## Author and credits

[Viktoriia Gavrikova](https://github.com/vgavrikova22) · Founder & Researcher

I conducted the survey, defined the problem and features, selected the design direction and supplied the avatar. I used ChatGPT and Codex extensively for research analysis, writing, translation, interface design, code generation, debugging and testing. AI tools also helped create the landscape and logo.

Third-party assets include Inter, Source Serif 4, Lucide and flag-icons. See [license notices](licenses.txt).
