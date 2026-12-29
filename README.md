# BatchQuote · US custom orders

[Try the free calculator](https://narkissos.github.io/batchquote/) · [中文](https://narkissos.github.io/batchquote/#zh) · [Example card](docs/example.png)

Would you take a $500 custom order? In the example, 50 pieces cost $250 in materials, $100 in labor and $15 to ship. The estimate after those costs and fees is $87.05. If a 10% shop coupon applies and Etsy attributes the sale to a 12% Offsite Ad, it falls to −$12.20.

## Check your own order

1. Pick **New quote**. Enter the number of pieces and a single price for the entire bundle. Use one Etsy listing sold at quantity one.
2. Include the money you collect for shipping and the amount you spend on shipping in their separate fields. Add production time, hourly pay, materials, overhead and the amount you want left after labor.
3. Select your shop's ad rate. Use 0% if opted out. Enter a possible seller-funded coupon and an estimated effective sales tax rate. Review all four outcomes.
4. **Use price** replaces your entered bundle price with the lowest positive whole-dollar estimate that reaches your target when both apply. This can lower your offer. Review the draft before sharing.

## Assumptions

US sellers with a US bank account, USD, a single bundle and no gift wrap. The coupon applies only to merchandise. The transaction fee is 6.5% of discounted merchandise plus shipping. The payment fee is 3% of that amount plus applicable tax in the fee base, with $0.25 added per order. One $0.20 listing fee is included. Offsite Ads are modeled at 12% or 15% of pretax revenue including shipping, capped at $100 per attributed order.

The tool rounds each fee to cents. It cannot predict ad attribution, coupon eligibility or whether a buyer will accept a price. Actual statements can differ. Refunds, currency conversion, other advertising, unentered costs and income taxes are excluded. This is an independent estimate. Check the [fees](https://www.etsy.com/legal/fees/), [payment rules](https://www.etsy.com/legal/etsy-payments/) and [Offsite Ads policy](https://help.etsy.com/hc/en-us/articles/360000338367-How-Etsy-s-Offsite-Ads-Work).

## Feedback and privacy

Everything needed for calculations is in [index.html](docs/index.html). Download it for offline use. The calculator has no analytics or automated reporting. GitHub hosts the page and handles web requests. The optional feedback link opens a draft with only two selected answers. Posting on GitHub is public and requires a GitHub account. Never include shop or buyer identifiers, actual order details, receipts or screenshots.

[Report a problem](https://github.com/narkissos/batchquote/issues/new) with invented numbers and the result you expected.

## Local checks

Run `node --test test/quote.test.cjs` with Node.js 22. No packages or build step required.
