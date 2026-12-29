# My CyberSec Journey

An ongoing cybersecurity & cryptography learning journal that turns daily study into warm, plain-English **actionable steps** for everyday readers—with optional collapsible **code & pseudocode** deep dives for developers, designed to read comfortably on a phone.

Every push to `main` automatically rebuilds and publishes the site to GitHub Pages.

---

## Daily Habit Workflow (with Local Writing & Learning Studio)

Launch your private, local-only workbench:

```bash
npm run studio
```

Then open **`http://127.0.0.1:4322`** in your browser (the Studio runs strictly on localhost and is **never** deployed to GitHub Pages):

1. **1. Today & Roadmap:** See today's suggested topic from your flexible rolling curriculum (pick *any* topic freely or add your own), start the built-in **15-minute habit timer**, or click **Scan Latest News & Channels** to pull fresh cyber news and YouTube videos via RSS/Atom feeds and turn any incident into today's study or an *Incident Alert* draft.
2. **2. Daily Notes:** Take raw daily study notes privately in `notes/` (git-ignored) and click **Promote to Blog Draft →** whenever you're ready to write.
3. **3. Write Blog:** Edit posts in `src/content/posts/` with a visual frontmatter & Actionable Steps builder, a one-click **+ Insert Collapsible Code / Pseudocode Block** button, and a **Phone (375px) / Desktop Live Preview**.
4. **4. Publish to GitHub:** Inspect `git status`, verify `astro build`, and click **Build, Commit & Push to GitHub** so GitHub Actions automatically updates your live site, Action Hub, Roadmap, Topics, and RSS feed!

Prefer the terminal? You can still run `npm run new-post` to scaffold a post and `npm run dev` to preview the full Astro site at `http://localhost:4321`.

---

## One-Time GitHub Pages Setup

1. Create a new repository on GitHub (e.g., `cybersec-journey`).
2. Initialize git in this folder and push to `main`:
   ```bash
   git init -b main
   git add .
   git commit -m "Initial commit: My CyberSec Journey"
   git remote add origin https://github.com/<your-username>/cybersec-journey.git
   git push -u origin main
   ```
3. On GitHub, go to **Settings → Pages → Build and deployment → Source** and select **GitHub Actions**.
4. The workflow in [`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml) will automatically detect your site URL and base path, build the Astro site, and publish it to `https://<your-username>.github.io/cybersec-journey/`.

---

## Project Structure

- `src/content/posts/` — Your Markdown posts (`Lesson` and `Incident Alert`).
- `src/pages/` — Site pages (`/` Home, `/actions` Action Hub, `/topics` Keywords, `/roadmap` 7 Living Tracks, `/resources`, `/about`, `/rss.xml`).
- `src/data/roadmap.ts` & `src/data/resources.ts` — Track descriptions and curated learning resources.
- `scripts/new-post.mjs` — Interactive post scaffolding CLI (`npm run new-post`).
- `docs/` — Your personal Learning Path, Writing Framework, Study Note Template, and Resources reference.
- `studio/` — Local-only Writing & Learning Studio (`npm run studio`, never included in `dist/`).
- `notes/` & `studio-data/` — Private local folders for daily raw study notes, rolling roadmap state, and feed caches (excluded by `.gitignore`).
