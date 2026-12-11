# Market Select · Super Store Online

Responsive Nuxt 4 storefront for the existing Super Store POS. The storefront supports **a demo catalog or the published Laravel POS catalog**. Customer accounts, real checkout, shared stock reservations, and the POS Online Orders queue are not active, and no order is placed or stock deducted by the preview.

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

See [.env.example](.env.example). Nuxt's server calls the existing Laravel backend server-to-server. Set `NUXT_STOREFRONT_DEMO=false` and `NUXT_POS_API_BASE` to the backend origin **only after** pulling the backend and running its storefront migration. The POS-only catalog is not used.

Expected endpoint: `GET /api/store/catalog`, unauthenticated and limited to products published for the web. Return `{"products":[{"id":1,"name":"Basmati Rice","category":"Pantry","description":"Aromatic long-grain rice.","unit":"1 kg pack","price_minor":52000,"available":true,"image_url":null}]}`. Prices are PKR minor units; `available` is a boolean based on shared sellable stock, not a stock quantity. Published product photos are re-encoded as thumbnails by Laravel when PHP GD is enabled; otherwise a placeholder is shown. The catalog and image routes are read-only. Only public fields are forwarded. If the API is unavailable the storefront returns a 503 catalog response, never demo prices or stock.

In the POS, open Products → Edit → Publish online, and save. Only active whole-piece or fixed-pack products can be published; the store uses the Sale Price. The backend uses physical stock minus internal reservations for sellable stock. The preview cart still does not reserve stock. Next come isolated customer accounts, COD checkout with server-computed totals and retry protection, and POS Online Orders fulfillment/COD reconciliation. Nothing in this repository requires production credentials or a direct MySQL connection.

Demo imagery is derived from the approved Market Select mockup and is separate from product photos in the future live catalog.

### Windows: catalog module not found in `.nuxt/dev`

Stop the dev server, pull the latest `POS-Store` source and run the following in PowerShell from the folder containing `package.json`:

```powershell
if (Test-Path .nuxt) { Remove-Item .nuxt -Recurse -Force }
npm run dev
```

This rebuilds Nuxt's generated development files. Leave `.env` and the Laravel database as they are.
