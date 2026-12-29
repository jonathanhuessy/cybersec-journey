# Writing & Publishing Framework

The goal of every post is to **translate what you learned into warm, jargon-free, actionable steps** that anyone can read comfortably on their phone—while optionally offering an expandable **"Under the Hood (Code & Pseudocode)"** section for tech-savvy readers and software engineers.

## The 4-Step Loop: Learn → Capture → Translate → Publish

1. **Learn**: Spend 10–15 minutes on a course segment, video, CryptoHack challenge, or incident article.
2. **Capture**: Jot messy raw notes in `notes/YYYY-MM-DD-topic.md` using `docs/STUDY_NOTE_TEMPLATE.md` (`notes/` is git-ignored so raw notes stay private).
3. **Translate**: Ask two questions:
   - *Everyday reader*: "How would I explain why this matters to a friend or parent in 2 minutes without jargon?"
   - *Actionable impact*: "What 1–4 concrete steps can a reader do right now to be safer?"
   - *Optional code deep dive*: "For cryptography or engineering topics, what short pseudocode or runnable snippet makes the concept click?"
4. **Publish**:
   - Run `npm run new-post` to scaffold a Markdown file in `src/content/posts/`.
   - Keep `draft: true` while writing across multiple days; flip `draft: false` when ready.
   - Run `npm run build` (optional local check), then `git add . && git commit -m "Add post: ..." && git push`.
   - GitHub Actions automatically rebuilds and publishes to GitHub Pages!

## Choosing a Post Type

- **`type: "lesson"`**: A structured learning post (Cybersecurity or Cryptography). Typically 3–6 minutes to read on a phone, with 2–4 actionable steps and optional collapsible code/pseudocode.
- **`type: "alert"` (`Incident Alert`)**: A short, timely 2-minute write-up about a real scam, breach, or attack in the news, focusing immediately on *"What's happening?"* and *"What to do right now"*.

## Writing for Everyday Readers (and Phone Screens)
- Keep paragraphs short (2–4 lines on mobile).
- Lead with a relatable real-world moment before introducing any technical term.
- Whenever you use a technical word (like *salting*, *phishing*, or *MFA*), explain it in one plain sentence.
- Put optional code/pseudocode inside a collapsible `<details class="deep-dive">` block so non-technical readers never feel intimidated, while developers can tap to expand and copy snippets:

```html
<details class="deep-dive">
  <summary>Under the Hood: Code &amp; Pseudocode (for developers &amp; curious minds)</summary>

  ```python
  # Your syntax-highlighted snippet here
  ```

</details>
```

## Structuring Actionable Steps (Frontmatter)
Every item in the `actions` array automatically appears:
1. In the **"Actionable Steps" checklist card** at the top of the post, and
2. In the site-wide **Action Hub (`/actions`)**, synced via `localStorage`.

Give each action a unique kebab-case `id`, a clear verb-first `text`, an `effort` (`"Quick Win"` | `"Standard"` | `"Deep Dive"`), and an `impact` (`"Essential"` | `"Recommended"`).
