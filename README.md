# Market Select · Super Store Online

Responsive Nuxt 4 storefront for the existing Super Store POS. This first milestone is a **catalog and cart preview**. Customer accounts, real checkout, shared stock reservations, and the POS Online Orders queue are not active, and no order is placed or stock deducted by the preview.

## Run locally

Requires Node.js 24 and npm.

```sh
npm ci
npm run dev
```

Open http://localhost:3000. The default demo supplies four sample products; it does not connect to a database. Try searching “apple,” selecting a category, opening product details and adding/removing items in the cart. Brown Eggs are deliberately out of stock. The cart retains quantities on refresh in the same browser; demo and connected carts are kept separate.

```sh
npm test
npm run build
npm run preview
```

## Laravel catalog connection

See [.env.example](.env.example). Nuxt's server calls the existing Laravel backend server-to-server. Set `NUXT_STOREFRONT_DEMO=false` and `NUXT_POS_API_BASE` to the backend origin **only after** the Laravel storefront catalog endpoint is available. The POS-only catalog is not used.

Expected endpoint: `GET /api/store/catalog`, unauthenticated and limited to products published for the web. Return `{"products":[{"id":1,"name":"Basmati Rice","category":"Pantry","description":"Aromatic long-grain rice.","unit":"1 kg pack","price_minor":52000,"available":true,"image_url":null}]}`. Prices are PKR minor units; `available` is a boolean based on shared sellable stock, not a stock quantity. Connected product photos are not implemented in this milestone; use null until the dedicated storefront media handler is shipped. Only public fields are forwarded. If the API is unavailable the storefront returns a 503 catalog response, never demo prices or stock.

The approved foundation is additive: online publishing controls, physical-minus-reserved stock enforced consistently under database row locks, and MySQL concurrency tests. After that come isolated customer accounts, COD checkout with server-computed totals and retry protection, and POS Online Orders fulfillment/COD reconciliation. Nothing in this repository requires production credentials or a direct MySQL connection.

Demo imagery is derived from the approved Market Select mockup and is separate from product photos in the future live catalog.
