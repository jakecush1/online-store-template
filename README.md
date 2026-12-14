# Handmade store template

**Live demo:** [jakecushway.ca/webstore-template](https://www.jakecushway.ca/webstore-template)

An online store for handmade, made-to-order goods. Products live in a JSON file, customers pay by card, Apple Pay, Google Pay, PayPal or Interac e-Transfer, and nothing in the stack charges a monthly fee.

It ships filled in as **Made North**, a sample Canadian makers' collective with five collections (The Woodshop, YBC Camping Gear, Mom's Soap, Pangea Products, Music). The name, products, wording and artwork are all placeholders for you to replace.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000. With no keys set you can still browse, fill a cart and place an e-Transfer order in test mode. The order emails print in the terminal instead of being sent.

| Command | What it does |
| --- | --- |
| `npm run dev` | Run the store on your computer. Edits show up as you save. |
| `npm run build` | Build the live version. Also checks your content files for mistakes. |
| `npm run check` | Type-check and lint the code. |

## What it is built with

| Piece | Choice | Why |
| --- | --- | --- |
| Framework | Next.js 16, React, TypeScript | Deploys to Vercel from GitHub with no setup. Product pages are pre-built, so they load fast. |
| Styling | Tailwind CSS 4 | The whole look is controlled from a few colour values in one file. |
| Products | JSON files in `content/` | No admin panel or database to run. Edit, save, push. |
| Cards, Apple Pay, Google Pay | Stripe Checkout | No monthly fee. Stripe hosts the payment page, so card details never touch this site. |
| PayPal | PayPal Orders API | No monthly fee for standard checkout. |
| Interac e-Transfer | Built in | No fee to you from this site. The customer gets instructions by email. |
| Order emails | Resend | Free for 3,000 emails a month. |
| Database | None | An order travels with its payment and arrives in your inbox. |

## Change the products

Everything a shopper sees comes from three files:

| File | Controls |
| --- | --- |
| `content/products.json` | The products |
| `content/collections.json` | The collections (the groups in the Shop menu) |
| `content/site.json` | Store name, email, home page wording, shipping rates, tax, e-Transfer details |

Save a file and the site updates. Once deployed, pushing the change to GitHub publishes it in about a minute. You can also edit the files in GitHub's website editor, with no code tools at all.

If you make a mistake (a missing comma, a price in quotes, a collection that does not exist), the build stops and tells you which product and which field, for example:

```
content/products.json -> "cedar-birdhouse": "price" must be a number greater than 0, without a $ sign or quotes
```

The live site keeps showing the last good version until you fix it.

### A product

```json
{
  "slug": "cedar-birdhouse",
  "name": "Cedar Birdhouse",
  "collection": "woodshop",
  "price": 68,
  "summary": "One sentence shown under the title.",
  "description": ["First paragraph.", "Second paragraph."],
  "details": ["Western red cedar", "About 7 x 7 x 11 inches"],
  "care": "Leave it unfinished.",
  "images": ["/products/cedar-birdhouse.jpg", "/products/cedar-birdhouse-side.jpg"],
  "options": [
    { "name": "Roof", "values": ["Natural cedar", { "label": "Copper cap", "add": 24 }] }
  ],
  "leadTime": "Made in 2 to 3 weeks",
  "shipping": "medium",
  "featured": true
}
```

| Field | Required | Notes |
| --- | --- | --- |
| `slug` | yes | The web address: `/products/cedar-birdhouse`. Lowercase letters, numbers and dashes. Must be unique. |
| `name` | yes | |
| `collection` | yes | A `slug` from `collections.json`. |
| `category` | no | A sub-section inside the collection, such as `"Music"`. See Collections below. |
| `price` | yes | Dollars, as a number: `68` or `48.5`. No `$`, no quotes. |
| `summary` | yes | One or two sentences. |
| `images` | yes | Paths to files in `public/`. The first one is the main photo. |
| `description` | no | A list of paragraphs. |
| `details` | no | A list of bullet points. |
| `care` | no | One line of care instructions. |
| `options` | no | Choices such as size or colour. See below. |
| `leadTime` | no | A short phrase shown on the product page, at checkout and in emails: `"Made in 2 to 3 weeks"` or `"Ships in 3 to 5 days"`. |
| `stock` | no | Leave it out for made-to-order items. See below. |
| `readyToShip` | no | `true` for goods that are not made to order, such as albums and books. The page then says "Ready to ship" instead of "Made to order". |
| `shipping` | no | `small`, `medium` or `oversized`. Defaults to `small`. Use `digital` for downloads: no shipping is charged. |
| `featured` | no | `true` puts it in the home page row. |
| `compareAtPrice` | no | A higher "was" price. Shows the product as on sale. |
| `quoteOnly` | no | `true` replaces Add to cart with a Request a quote button. |
| `video` | no | A YouTube or Vimeo link. The video plays on the product page. |
| `notForSale` | no | `true` for something to look at or watch, not buy. No price or Add to cart is shown, and `price` can be left out. |
| `badge` | no | A short tag on the photo, such as `"New"`. |
| `hidden` | no | `true` takes it off the site without deleting it. |

### Stock

| You write | The site shows |
| --- | --- |
| nothing (no `stock` line) | Made to order. Customers can always buy it. |
| `"stock": 4` | Nobody can add more than 4 to a cart. At 5 or fewer the page also says "Only 4 left". |
| `"stock": 0` | "Sold out". The button is disabled. |

Stock does **not** count down by itself when something sells. After a sale of a limited item, lower the number and push. That is the trade-off for having no database, and it suits made-to-order goods. If you later sell a lot of limited stock, a small free database (Upstash Redis, through the Vercel Marketplace) is the natural upgrade.

### Options

Each option becomes a row of buttons on the product page. A value is either plain text, or an object with `add` to raise the price:

```json
"options": [
  { "name": "Size", "values": ["Medium", { "label": "Large", "add": 50 }] },
  { "name": "Colour", "values": ["Field tan", "Spruce"] }
]
```

### One item, several versions, each with its own photos

To sell several versions of one thing as a single listing (print editions, notebook styles), give each option value its own `images`. Picking a value swaps the photos on the page, and the cart shows that version's photo.

```json
{
  "slug": "pangea-prints",
  "name": "Pangea Prints",
  "images": ["/products/coast-mountains.jpg", "/products/pangea-map.jpg"],
  "options": [
    {
      "name": "Edition",
      "values": [
        { "label": "Coast Mountains", "images": ["/products/coast-mountains.jpg", "/products/coast-mountains-framed.jpg"] },
        { "label": "Pangea Map", "add": 20, "images": ["/products/pangea-map.jpg", "/products/pangea-map-detail.jpg"] }
      ]
    }
  ]
}
```

The product's own `images` are still needed: the first one is the photo used in the shop grid. To add an edition, add a value. Stock is counted per product, not per version.

### Downloads

Give a product `"shipping": "digital"` and it is treated as a download. It adds nothing to shipping, and when a cart holds only downloads the checkout skips the address and shows "Delivery by email".

The store does not send the file itself. The order email tells you what was bought, and you email the customer their link or licence. Say how long that takes in `leadTime`, for example `"Download link emailed within 1 business day"`.

### Videos

Add `"video"` with an ordinary YouTube or Vimeo link and the player appears on the product page, under the photos:

```json
"video": "https://www.youtube.com/watch?v=VIDEO_ID"
```

For something that is only there to be watched, such as a music video, add `"notForSale": true` as well. The listing then has no price or Add to cart, the video takes the place of the photos, and its card in the shop is tagged "Watch". It still needs one image for that card.

### Photos

Put photos in `public/products/` and list them in `images`, for example `"/products/my-bench.jpg"`. JPG, PNG and WebP are resized and compressed for you. Square photos of about 1600 x 1600 pixels work best.

The illustrations that ship with the template are placeholders. Replace them with real photos before you launch.

### Collections

```json
{
  "slug": "moms-soap",
  "name": "Mom's Soap",
  "tagline": "Small-batch cold process soap",
  "description": "Shown at the top of the collection page.",
  "image": "/products/cedar-sage-soap.svg"
}
```

Add an entry and it appears in the Shop menu, the footer and the home page.

A big collection can be split into sub-sections. Give its products a `category` (`"Music"`, `"Books"`) and the collection page groups them under headings, in the order the categories first appear in `products.json`. Pangea Products works this way.

### Store settings

`content/site.json` holds the rest. The parts you will change first:

| Setting | What it does |
| --- | --- |
| `name`, `tagline`, `description`, `email`, `location` | Shown in the header, footer, emails and search results. |
| `orderPrefix` | Start of every order number, such as `MN-261126-K7QD`. |
| `announcements` | The messages in the bar at the very top. |
| `hero`, `values`, `story`, `process`, `customOrders` | The wording on the home, About and Custom orders pages. |
| `spotlightCollections` | The collections that get their own row on the home page, in order: `["moms-soap", "pangea-products", "music"]`. |
| `payments.accepted` | The names listed under "We accept" in the footer. Remove any you do not set up. |
| `payments.etransfer` | The address customers send e-Transfers to, and how long an unpaid order is held. |
| `shipping.zones` | Shipping prices. See below. |
| `shipping.pickup` | Turn free local pickup on or off. |
| `shipping.excludedCountries` | Two-letter country codes you will not ship to. Empty means you ship everywhere. |
| `tax` | Sales tax. Off by default. See below. |

### Shipping prices

Each zone has a price for each parcel size:

```json
{
  "id": "canada",
  "name": "Canada",
  "countries": ["CA"],
  "freeOver": 200,
  "rates": {
    "small": { "first": 12, "additional": 2 },
    "medium": { "first": 24, "additional": 8 },
    "oversized": { "first": 120, "additional": 60 }
  }
}
```

Shipping is charged once per order. The largest item pays its `first` price and every other item pays its own `additional` price. With the rates above, two birdhouses (`medium`) and a bar of soap (`small`) cost 24 + 8 + 2 = $34.

`freeOver` makes shipping free once the items total that amount. It never applies to orders that include an `oversized` item. Use `null` for no free shipping. The zone with `"countries": ["*"]` covers everywhere not listed in another zone.

The Shipping page builds its rate table from this file, so it always matches what checkout charges.

### Sales tax

Tax is off by default. To charge GST/HST, set `"enabled": true` under `tax`. Canadian orders are then taxed at the rate for the province they ship to, pickup orders at your `homeProvince` rate, and orders leaving Canada are not taxed.

The table holds GST/HST only. It does not handle provincial sales tax (BC, Saskatchewan, Manitoba, Quebec). Ask an accountant or the CRA when you need to register and what you need to collect.

### Colours and fonts

Colours are eight values at the top of `app/globals.css`. Change one and it changes everywhere. Fonts are set at the top of `app/layout.tsx`; the font files are in `app/fonts/`.

## Take payments

Copy `.env.example` to `.env.local` and fill in what you want to use. Each method turns itself on when its keys are present. On the live site customers only see methods that are set up. On your computer, the checkout page lists what is missing.

### Cards, Apple Pay and Google Pay (Stripe)

1. Create an account at [stripe.com](https://stripe.com).
2. In the dashboard, open **Developers > API keys** and copy the secret key into `STRIPE_SECRET_KEY`. Use the `sk_test_` key while testing.
3. Apple Pay and Google Pay are on by default under **Settings > Payment methods**. They appear on Stripe's payment page on devices that support them. There is nothing to add to this site.
4. Test with card number `4242 4242 4242 4242`, any future expiry date and any CVC.

For the live site, add a webhook so the order email is sent even when a customer closes the tab right after paying:

1. **Developers > Webhooks > Add endpoint**
2. URL: `https://your-domain/api/stripe/webhook`
3. Events: `checkout.session.completed` and `checkout.session.async_payment_succeeded`
4. Copy the signing secret into `STRIPE_WEBHOOK_SECRET`

Without the webhook, the email is sent when the customer lands back on the confirmation page.

### PayPal

1. You need a PayPal Business account.
2. At [developer.paypal.com](https://developer.paypal.com/dashboard/applications), create an app and copy its Client ID and Secret into `PAYPAL_CLIENT_ID` and `PAYPAL_CLIENT_SECRET`.
3. Keep `PAYPAL_ENV=sandbox` while testing with sandbox keys. For real payments use the app's **Live** keys and set `PAYPAL_ENV=live`.

### Interac e-Transfer

1. Put the address that receives transfers in `content/site.json` under `payments.etransfer.email`.
2. Turn on Autodeposit for that address with your bank, so transfers land without a security question.
3. Set up order emails (next section). On the live site e-Transfer stays hidden until email works, because the email is the only record of the order.

The customer places the order, then gets an email with the amount, your address and their order number to put in the message. You start the work when the transfer arrives. Banks limit how much a customer can send by e-Transfer in a day, and the limit varies by bank, which matters for furniture.

### Order emails (Resend)

Every order sends one email to you and one to the customer.

1. Create an account at [resend.com](https://resend.com) and put an API key in `RESEND_API_KEY`.
2. Verify your domain in Resend (it gives you DNS records to add). Until you do, Resend only delivers to your own account address, so customers will not get their copy.
3. Set `ORDER_EMAIL_FROM` to an address at that domain, such as `Made North <orders@yourdomain.ca>`.
4. Set `ORDER_NOTIFY_TO` to the inbox where you want new orders.

## Put it online

1. Create an empty repository on GitHub, then from this folder:

   ```bash
   git add -A
   git commit -m "Set up the store"
   git remote add origin https://github.com/YOUR-NAME/YOUR-REPO.git
   git push -u origin main
   ```

2. At [vercel.com](https://vercel.com), choose **Add New > Project** and import the repository. Vercel recognises Next.js; leave the settings as they are.
3. Under **Environment Variables**, add the same values you put in `.env.local`.
   Also add `BASE_PATH` with an empty value. The template is set up to run its demo at `jakecushway.ca/webstore-template`, so without this your store is served under `/webstore-template` instead of at the root of your domain. (On your computer, put `BASE_PATH=` in `.env.local`, or open `http://localhost:3000/webstore-template`.)
4. Deploy. From then on, every push to `main` updates the live site.
5. Add your domain under **Settings > Domains**.

### A note on Vercel's free plan

Vercel's terms limit the free Hobby plan to "personal or non-commercial use". A store that takes payments is commercial, so going live on Vercel means the Pro plan (US$20 a month at the time of writing). The Hobby plan is fine for building and previewing.

If avoiding that fee matters more than using Vercel, this is a standard Next.js app and can run on other hosts. Check each host's terms on commercial use and its support for your Next.js version before you rely on its free tier.

## What it costs

| Item | Cost |
| --- | --- |
| Stripe (cards, Apple Pay, Google Pay) | 2.9% + C$0.30 per domestic card payment. More for international cards and currency conversion. No monthly or setup fee. |
| PayPal | 2.9% + C$0.30 per domestic payment. |
| Interac e-Transfer | Nothing from this site. Your bank may charge a small fee to receive on a business account. |
| Resend (email) | Free up to 3,000 emails a month, 100 a day. |
| Hosting | See the note on Vercel's free plan above. |
| Domain name | About $15 to $20 a year. Needed for customer emails. |

Fees change. Check each provider's pricing page before you launch.

## How an order works

There is no database, so it helps to know where orders live.

1. The shopper's cart is kept in their own browser.
2. At checkout, the browser sends only product slugs, chosen options and quantities. The server looks every price up in `content/` and works out shipping and tax itself, so a tampered request cannot change what is charged.
3. The finished order travels with the payment: in the metadata of the Stripe payment, or encrypted inside the link PayPal sends the customer back to.
4. When the payment succeeds (or straight away for e-Transfer), the order is emailed to you and the customer.

So your records are: the email in your inbox, plus the payment in your Stripe or PayPal dashboard, which carries the same order number.

## Before you go live

- [ ] Replace the store name, email addresses and wording in `content/site.json`. "Made North" is a placeholder; check that the name you choose is free to use.
- [ ] Replace the sample products and the placeholder illustrations.
- [ ] Set your real shipping rates.
- [ ] Read `app/policies/page.tsx` and the returns section of `app/shipping/page.tsx`. They are plain-language starting points, not legal advice.
- [ ] Place a test order with each payment method: a Stripe test card, a PayPal sandbox account, and an e-Transfer order. Check that both emails arrive.
- [ ] Switch to live Stripe keys, live PayPal keys with `PAYPAL_ENV=live`, and add the Stripe webhook.
- [ ] Place one small real order and refund it.

## Things to know

- **Stripe and PayPal have not been run against real accounts yet.** The pricing, validation, e-Transfer flow and emails were tested end to end, and the PayPal flow was tested against a simulated PayPal. The live calls to Stripe and PayPal need your keys, so do the test orders above before trusting them.
- **Limited stock does not count down automatically.** See Stock above.
- **Downloads are delivered by you, by email.** The store takes the payment and tells you what was bought; it does not host or send files.
- **The e-Transfer order form has light spam protection only** (a hidden field that bots fill in). If junk orders ever become a problem, add a CAPTCHA to the checkout form.
- **Unpaid e-Transfer orders are not cancelled automatically.** The `holdDays` setting is wording for the customer; you decide when to give up on one.

## Where things are

```
content/            Products, collections and store settings. Edit these.
public/             Photos and images.
app/                One folder per page. app/api holds the checkout endpoints.
  globals.css       Colours and shared styles.
  layout.tsx        Fonts, header and footer wrapper.
components/         Header, footer, product card, cart, checkout form.
lib/
  catalog.ts        Reads and checks the content files.
  pricing.ts        Works out prices, shipping and tax. The only place that does.
  orders.ts         Checks the checkout form and builds the order.
  stripe.ts         Card, Apple Pay and Google Pay.
  paypal.ts         PayPal.
  email.ts          Order emails.
  payments.ts       Decides which payment methods are switched on.
  cart-store.ts     The cart, saved in the shopper's browser.
```

## Reuse it for another store

Nothing about the sample store is in the code. To start a different shop, copy the project and replace the three files in `content/`, the images in `public/`, and the colours in `app/globals.css`.
