# QR Restaurant Ordering System

A starter implementation using React + Vite, Cloudflare Workers, Google Apps Script and Google Sheets.

## Features included
- Customer menu page with table number read from `?table=1`
- Add/remove items, cart total and order submission
- Customer order confirmation and status lookup
- Admin dashboard to view orders and update order status
- Google Apps Script backend with menu/order endpoints and Google Sheets storage
- Cloudflare Worker proxy so the browser does not call Apps Script directly
- Optional WhatsApp Cloud API notification hook (disabled until configured)

## Architecture

Browser (React/Vite) → Cloudflare Worker → Google Apps Script → Google Sheets

## 1. Google Sheets setup
1. Create a Google Spreadsheet.
2. Copy its Spreadsheet ID from the URL.
3. Open **Extensions → Apps Script**.
4. Paste `backend/GoogleAppsScript.gs` into `Code.gs`.
5. In Apps Script, open **Project Settings → Script properties** and add:
   - `SPREADSHEET_ID` = your spreadsheet ID
   - `ADMIN_PIN` = a private PIN for admin API actions
   - Optional WhatsApp properties: `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_TO`
6. Run `setupSheets` once from the Apps Script editor and approve permissions.
7. Deploy → New deployment → Web app:
   - Execute as: **Me**
   - Who has access: **Anyone**
8. Copy the deployed Web App URL.

The setup function creates `Menu` and `Orders` sheets and seeds sample menu items if the Menu sheet is empty.

## 2. Cloudflare Worker setup
1. Open `cloudflare-worker/wrangler.toml` and set a unique worker name.
2. Set the Apps Script URL as a secret:
   ```bash
   cd cloudflare-worker
   npx wrangler secret put APPS_SCRIPT_URL
   ```
   Paste the deployed Web App URL when prompted.
3. Deploy:
   ```bash
   npx wrangler deploy
   ```
4. Copy the Worker URL.

## 3. Frontend setup
1. Create `frontend/.env` based on `.env.example`.
2. Set `VITE_API_BASE_URL` to your Worker URL.
3. Install and run:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

For production:
```bash
npm run build
```
Deploy the `frontend/dist` folder to Cloudflare Pages, Vercel, Netlify or another static host.

## 4. QR codes
Create one QR code per table. Each QR should open:
`https://YOUR-FRONTEND-DOMAIN/?table=1`
Change the table number for each QR code.

## API overview
- `GET /api/menu` — active menu
- `POST /api/orders` — create order
- `GET /api/orders?id=ORDER_ID` — customer order status
- `GET /api/admin/orders?pin=ADMIN_PIN` — admin order list
- `PATCH /api/admin/orders` — update status; send `{ "pin": "...", "orderId": "...", "status": "Preparing" }`

## Important production notes
This is a functional starter, not a hardened commercial POS. Before taking real payments or exposing it publicly:
- Replace the simple admin PIN query parameter with proper authentication.
- Add rate limiting, input validation and abuse protection.
- Configure CORS to your actual frontend domain in the Worker.
- Do not collect card details in this app. Use a compliant payment provider if online payment is required.
- Add tax/service-charge rules, stock handling and audit logs as required.
- WhatsApp notifications require approved Meta WhatsApp Cloud API credentials and an opted-in recipient.
