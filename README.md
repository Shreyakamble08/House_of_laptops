# Northbit: laptop e-commerce starter

A static, laptop-only storefront built with HTML5, Tailwind CSS, vanilla JavaScript and Font Awesome.

## Run it
1. Unzip and open the `northbit` folder in VS Code.
2. Install the **Live Server** extension.
3. Right-click `index.html` and choose **Open with Live Server**.

Do not double-click the HTML files: the header and footer are loaded with `fetch`, which needs a server.
An internet connection is required (Tailwind, Font Awesome and Google Fonts come from CDNs).

## Customise
| What | Where |
|---|---|
| Products, prices, categories, shipping fee, GST, cash on delivery | `assets/js/data.js` |
| Colours (Midnight Tech default) | top of `assets/css/styles.css`; add `data-theme="arctic"` to `<html>` for Arctic Blue |
| Brand name "Northbit" (a placeholder) | find and replace across the project |
| Phone, email, address | `STORE` in `data.js`, plus `header.html` and `contact.html` |
| Product photos | put files in `assets/images/products/` and list them in each product's `images` (up to 4 are used in the gallery) |
| Banners and category images | replace files in `assets/images/banners/` and `categories/` |
| Header and footer | `components/` |

Each page sets `data-root` on `<html>` (`""` or `"../"`) so links work from any folder.

## What is demo only
- Login, signup, password reset, newsletter and contact forms send nothing. Passwords are never stored.
- Cart, wishlist, orders and the demo user are kept in `localStorage`.
- No payment is taken. Receipts are not tax invoices.
- PIN code check and invoice download are interface placeholders.

## Before launch
- Replace sample prices, specifications, ratings, review counts, testimonials and reviews with real data, or remove them.
- Verify claims such as "genuine products", warranty terms and delivery promises.
- Have the legal pages reviewed. Confirm you may use manufacturer names and images.
- Replace the Tailwind Play CDN (meant for development) with a compiled Tailwind stylesheet.

## Connecting a backend
- **Payments (Razorpay or Stripe):** see `processPayment()` in `assets/js/app.js`. Create orders on your server, keep secret keys there, recalculate amounts server-side and verify signatures or webhooks before marking anything paid.
- **Authentication, inventory, orders, shipping:** replace the `store` helper calls and the `PRODUCTS` array with API requests. Validate everything again on the server.
