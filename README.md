# Market Select · Super Store Online

Responsive Nuxt 4 storefront for the existing Super Store POS. The storefront supports **a demo catalog or the published Laravel POS catalog**. Demo mode does not place orders or change stock. Connected mode supports customer accounts and local/test COD checkout with a shared stock reservation. Staff fulfill those orders from Online Orders in the separate counter POS. Public checkout is still disabled.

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

In the POS, open Products → Edit → Publish online, and save. Only active whole-piece or fixed-pack products can be published; the store uses the Sale Price. The backend uses physical stock minus internal reservations for sellable stock. Cart and quote do not reserve stock; placing a COD test order does. Stock is physically deducted at dispatch, not checkout. Nothing in this repository requires production credentials or a direct MySQL connection.

Demo imagery is derived from the approved Market Select mockup and is separate from product photos in the future live catalog.

### Windows: catalog module not found in `.nuxt/dev`

Stop the dev server, pull the latest `POS-Store` source and run the following in PowerShell from the folder containing `package.json`:

```powershell
if (Test-Path .nuxt) { Remove-Item .nuxt -Recurse -Force }
npm run dev
```

This rebuilds Nuxt's generated development files. Leave `.env` and the Laravel database as they are.

### Rehearse customer accounts and COD checkout

Follow the backend's local/test checkout instructions first, using a disposable database and a deliberately published dummy product in stock. Set the Nuxt connection to `NUXT_STOREFRONT_DEMO=false` and the Laravel origin, then restart `npm run dev`.

1. Add the dummy product to the cart and select **Continue to checkout**.
2. Create a test customer or sign in. Enter a synthetic delivery address in the configured test city; use a test password at least 12 characters long.
3. Select **Review COD total**. Check the server price and delivery fee. Alter price or unpublish in POS before submitting to exercise stale-quote protection; review again before placing.
4. Select **Confirm Cash on Delivery order**. Save the reference, then check **Account → My Orders**. No money is collected. The POS register can't consume the reserved stock.
5. If the response is interrupted, use **Check or retry original order** instead of starting another order. The original order and total are recovered when the attempt already committed.

Leave the Laravel scheduler running to release unconfirmed holds after expiry. Demo and public production checkout remain disabled. For fulfillment, open **Online Orders** (truck icon) in the counter POS. Confirm before the deadline, pack, record dispatch at handover, then record delivery. Refresh **My Orders** to see the updated status. Delivery does not mark COD cash as received. The POS records failed deliveries, inspection of physically returned items, and courier collection/remittance separately. My Orders shows fulfillment status only, not internal payment history.

### Customer pages

Market Select has dedicated `/cart`, `/checkout`, `/sign-in`, `/sign-up`, `/account` and `/my-orders` pages. Each order has its own detail URL under `/my-orders/`. Cart quantities stay in the same browser while you navigate, sign in or sign up; demo and connected carts remain separate. Signed-out shoppers see **Sign In** in the header; signed-in shoppers see the **Account** icon with saved address, sign-out and **My Orders**. Order history and checkout still require the existing customer session. Local/test checkout remains Cash on Delivery; demo mode does not create accounts or place orders.

### Customer password reset

The Sign In page links to **Forgot password?**; the emailed link opens **Reset Password**. The storefront delegates the request to the existing Laravel customer API. To enable local testing, follow the Laravel README's SMTP and queue setup, and set the configured reset origin to the address shoppers actually open (normally `http://localhost:3000` locally). The feature remains disabled unless the connected Laravel preview explicitly enables it. The cart is preserved when resetting a password; customer sessions are revoked and the customer signs in again.

### Delivery zones and checkout pause

Create the real service areas only after verifying coverage. For a disposable local test, open **counter POS → Settings → Delivery Zones & Checkout**, add a synthetic area with a fee and optional estimate, then save **Accept new COD orders**. The Laravel preview flag must still be enabled locally. Checkout starts paused and no areas are automatically published. A saved address from the old single-city setup needs an active area selected the next time it is used. The checkout review shows the chosen area and server-checked total. A changed or disabled area requires a new review, and existing orders keep their original address and charged fee.

Pausing blocks new COD orders only. Sign in, password reset, My Orders, existing checkout-attempt recovery and staff fulfillment stay available. Cash on Delivery remains the only checkout payment option.

Delivery & Help shows configured delivery areas and prices to guests. The
final COD review uses the exact quoted destination, with its phone masked.
My Orders shows actual handoff time after dispatch and a tracking code only
when staff explicitly verified it. These are not live carrier updates.

### Faisalabad-only checkout

This storefront displays **Faisalabad** instead of a delivery-area picker.
In the POS, use **Settings → Delivery Zones & Checkout** to configure exactly
one active zone with City **Faisalabad** and Area **Citywide**. Set the delivery
fee and optional estimate there, then enable new COD orders when ready. Only
use this configuration if the store really serves all of the listed city.
The storefront does not create or change a zone or choose a neighborhood fee
on the customer's behalf. Missing/ambiguous citywide setup pauses new checkout
on this storefront; order history and recovery stay available. No migrations
or reseed are needed for the storefront change.

### Homepage assets

The product-only hero is bundled at `public/images/faisalabad-essentials.webp`.
Department and About images are also in `public/images/`; they are editorial
assets, not product records. The product grid and search use the existing POS
catalogue. Department tiles and product filters show the exact POS category names of products
published online. Renaming a category in POS updates both on catalogue refresh;
categories without a published product are not listed. Covers use an available
product photo when possible, otherwise a bundled illustration. Missing results
do not fall back to invented products. The footer links to real shop pages; no
unconfigured phone number, newsletter signup or social account is shown.

### Product links and share previews

Set `NUXT_PUBLIC_STORE_ORIGIN=https://<your-public-store-domain>` to the storefront's public HTTPS origin (not the Laravel API). Product pages use that origin for their canonical URL and for the title, description, and product-photo preview. If no published photo is available, the store banner is used. Local-only URLs are not reachable by WhatsApp's preview service; verify previews only after the intended site is public. Leave this variable empty for local testing that doesn't need share metadata.

### Catalog search and pages

Update the Laravel backend first. This storefront uses `GET /api/store/catalog?view=browse` for submitted name searches and category filters (six products on the homepage preview, 24 per catalog page, with URL-based navigation), and `?view=items&ids=...` for product details and the current cart only. The legacy no-view response remains available for older storefronts. Demo and connected modes stay separate. No migration is required for these new reads.
