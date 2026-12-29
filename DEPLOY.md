# Deploying FXWINNERS & Getting Your Short URL

This website is 100% static (HTML + CSS + JS) with **zero build step**, so you can push the folder directly to a new GitHub repository and deploy in under 60 seconds!

## 1. Push to Your New GitHub Repo

```bash
cd FXWINNERS
git init
git add .
git commit -m "FXWINNERS v2.0 Institutional Upgrade"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/fxwinners.git
git push -u origin main
```

## 2. Get Your Short `FXWINNERS` URL (Pick Any)

- **Vercel (Shortest free URL — Recommended):**
  1. Go to [vercel.com/new](https://vercel.com/new) and import your new GitHub repo.
  2. Name the project **`fxwinners`** → live URL: **`https://fxwinners.vercel.app`**
  3. (Optional) Connect a custom domain like `fxwinners.com` or `fxwinners.io`.

- **Netlify:**
  1. Import your repo at [app.netlify.com](https://app.netlify.com).
  2. Set site name to **`fxwinners`** → live URL: **`https://fxwinners.netlify.app`**

- **GitHub Pages:**
  1. Open Repo **Settings → Pages → Build and deployment → Source: GitHub Actions**.
  2. `.github/workflows/pages.yml` automatically publishes it to `https://YOUR-USERNAME.github.io/fxwinners/`.

## 3. Connect Your Supabase Database (`uzhpsidnkumkhoqnmrlr`)

1. Open your Supabase Dashboard → **SQL Editor**.
2. Paste & execute `supabase/migrations/20261229000000_fxwinners_schema.sql`.
3. Go to **Project Settings → API** and copy your **anon / publishable** key (never the `service_role` key!).
4. Open your deployed site → **Cloud & Data** (`index.html#feed`), paste the anon key, and click **Create Account** or **Sign In**.

> **Note:** Pine Script v6 runs inside `js/pine-worker.js` (Web Worker), which requires serving over `http://` or `https://` (GitHub Pages / Vercel / Netlify / `localhost`). It will not run inside a raw `file://` preview.
