# Deploying Handy Tools

Handy Tools is configured as a Next.js static export. A production build writes
the complete site to `out/`; it does not require a database, API server, or
server-side runtime. Use Node.js 20.9 or newer (Node.js 22 LTS is a good
default).

## Before deploying

1. Push the project to a Git provider supported by your hosting platform.
2. Verify it locally:

   ```powershell
   npm ci
   npm run lint
   npm test
   npm run build
   ```

3. Set `NEXT_PUBLIC_SITE_URL` to the canonical site origin, including the
   scheme and without a path, for example `https://tools.example.com`. Set it
   in the hosting provider's build environment before deploying. It is a
   public URL, not a secret. The value is used to generate canonical metadata,
   `sitemap.xml`, and `robots.txt`.

If the variable is omitted, the build uses the provider deployment URL when
available, or `http://localhost:3000` as a local-development fallback. Set the
variable for production so crawlers receive the intended custom domain.

## Vercel

1. Import the Git repository into Vercel and select the project root.
2. Use the **Next.js** framework preset. Keep the build command as
   `npm run build` (or Vercel's detected equivalent). The project already sets
   `output: "export"`; if Vercel asks for an output directory, use `out`.
3. Add `NEXT_PUBLIC_SITE_URL` under the project's environment variables, then
   deploy or redeploy so the static metadata is generated with that origin.
4. Optionally connect a custom domain in project settings. If using one,
   update `NEXT_PUBLIC_SITE_URL` to that domain and redeploy.

Vercel's free offering and usage limits can change; confirm that the current
plan fits your use and deployment needs.

## Cloudflare Pages

1. Create a Pages project from the Git repository and select the project root.
2. Select the **Next.js (Static HTML Export)** framework preset.
3. Set the build command to `npm run build` and the build output directory to
   `out`. Set the Node.js build version to 22 if the project settings require
   an explicit version.
4. Add `NEXT_PUBLIC_SITE_URL` to the production build environment. Set it to
   your production origin, then deploy. Add a custom domain in Pages settings
   if desired and redeploy after changing the origin.

This project is a static export; do not configure a Next.js server adapter or
Workers runtime for it. Cloudflare's free plan and limits may change, so check
the current plan details before launch.

## GitHub Pages

The `.github/workflows/deploy-pages.yml` workflow runs lint and tests, builds
the static export for the account-root site, and deploys it to GitHub Pages.
Enable Pages for the repository under **Settings → Pages → Build and
deployment → Source → GitHub Actions**. Each push to `main` then publishes the
site at `https://nivrg34.github.io/`. The repository must be named
`nivrg34.github.io` for GitHub Pages to serve it at the account root.

## Clean URLs

The public routes are extensionless, for example `/tools/pdf-merge` and
`/privacy`; sitemap and canonical links use those paths. Next.js may emit
matching `.html` files inside `out/`, but do not add `.html` to links or
canonical URLs. After deployment, open a tool URL directly in a fresh tab to
confirm the host serves the extensionless route.

## Post-deploy checks

- Open `/`, `/privacy`, and several direct `/tools/<slug>` URLs in a fresh tab.
- Confirm `/sitemap.xml`, `/robots.txt`, and `/icon.svg` load successfully.
- Check that titles, descriptions, canonical links, and Open Graph URLs use the
  production domain, not localhost or a preview hostname.
- Test file selection, processing, and downloads. In the browser Network panel,
  verify selected file contents are not sent in requests.
- Confirm both mobile and desktop layouts and that the browser console has no
  errors.

## Lighthouse checklist

Run Lighthouse on the deployed production URL in Chrome DevTools. Test the home
page and representative calculator, image, and PDF tool pages. Run at least
three mobile audits and compare the results; Lighthouse is a lab simulation,
so pair it with real-user Core Web Vitals when available.

### Performance

- Review LCP, INP/TBT, and CLS; aim for Core Web Vitals guidance of LCP at or
  below 2.5 seconds, INP at or below 200 milliseconds, and CLS at or below
  0.1 in field data.
- Check that above-the-fold content renders quickly and layout does not shift.
- Review JavaScript and asset sizes; keep tool-specific dependencies off pages
  that do not need them.
- Try a large supported image and PDF while observing responsiveness and
  memory use. Browser capacity varies by device.

### Accessibility

- Navigate with only a keyboard and check visible focus and logical tab order.
- Check form labels, validation/error announcements, headings, link names, and
  color contrast.
- Test at narrow mobile widths and with browser zoom.

### Best practices and SEO

- Confirm HTTPS, no browser-console errors, and no broken links or assets.
- Check each route's title, description, canonical URL, and social metadata.
- Validate `/sitemap.xml` and `/robots.txt`; inspect the generated structured
  data with a Schema.org validator. FAQ/HowTo markup does not guarantee a
  search-result enhancement.
- Confirm privacy wording matches actual behavior and that selected files are
  processed locally.

For official references, see the [Next.js static export guide](https://nextjs.org/docs/app/guides/static-exports),
[Vercel's Next.js deployment docs](https://vercel.com/docs/frameworks/full-stack/nextjs),
[Cloudflare Pages' static Next.js guide](https://developers.cloudflare.com/pages/framework-guides/nextjs/deploy-a-static-nextjs-site/),
and [Lighthouse documentation](https://developer.chrome.com/docs/lighthouse/overview).
