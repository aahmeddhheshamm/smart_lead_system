# Deployment

The app is a static site. It needs a hosted Supabase project with the backend deployed.

## 1. Backend

In `smart_lead_crm_backend` (see its `docs/operations.md`):

1. Link the hosted project and push migrations.
2. Deploy the Edge Functions `invite-member` and `admin-activate-subscription`.
3. Set the function secrets, including `APP_URL=https://app.example.com` so invitation links point at the web app.
4. Auth settings: `site_url` = `https://app.example.com`; add `https://app.example.com/**` to redirect URLs. Turn on e-mail confirmation and configure SMTP for production.

## 2. Build

```bash
npm ci
VITE_SUPABASE_URL=https://<project>.supabase.co \
VITE_SUPABASE_ANON_KEY=<anon key> \
npm run build
```

Set the two variables in the hosting provider's build settings rather than committing a `.env`. Use the **anon** key only.

`npm run build` type-checks first and fails on type errors. Run `npm run lint` and `npm test` in CI before it.

## 3. Host

Upload `dist/`. Configure:

- **SPA fallback**: serve `index.html` for unknown paths (Netlify `_redirects`: `/* /index.html 200`; Vercel rewrites; Cloudflare Pages does this by default).
- **HTTPS** (required for the service worker and install prompt).
- **Caching**: `assets/*` are content-hashed, cache for a year (`immutable`). Do not cache `index.html`, `sw.js`, `registerSW.js` or `manifest.webmanifest` (`no-cache`), otherwise users miss updates.
- **Security headers** (recommended):
  - `Content-Security-Policy: default-src 'self'; connect-src 'self' https://<project>.supabase.co wss://<project>.supabase.co; img-src 'self' data:; style-src 'self' 'unsafe-inline'; font-src 'self'; frame-ancestors 'none'; base-uri 'self'`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `X-Content-Type-Options: nosniff`
  - `Permissions-Policy: camera=(), microphone=(), geolocation=()`

## 4. After deploying

- Register, create a workspace, invite a second account, accept from the e-mail.
- Check that password-reset e-mails link back to the app.
- Install the PWA once to confirm the manifest and icons.

## Updates

Users get an "Update available" prompt when a new build is deployed; reloading activates it. No other step is needed.
