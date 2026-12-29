import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';

const rl = readline.createInterface({ input, output });

function slugify(str) {
  return str
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

async function main() {
  console.log('\n--- My CyberSec Journey: New Post Helper ---\n');

  const rawType = (await rl.question('Post type — (1) Lesson or (2) Incident Alert [1]: ')).trim();
  const type = rawType === '2' || rawType.toLowerCase() === 'alert' ? 'alert' : 'lesson';

  const title = (await rl.question('Post title: ')).trim();
  if (!title) {
    console.error('Title is required.');
    process.exit(1);
  }

  const description =
    (await rl.question('Short plain-English summary (1–2 sentences): ')).trim() ||
    'Practical takeaways and simple steps you can take right away.';

  console.log('\nTracks:');
  console.log('  1. Digital Identity & Accounts');
  console.log('  2. Scams & Social Engineering');
  console.log('  3. Devices, Backups & Everyday Data Safety');
  console.log('  4. Cryptography in Everyday Life & Code');
  console.log('  5. Safe Browsing, Home Networks & Public Wi-Fi');
  console.log('  6. Privacy, Financial Safety & Identity Protection');
  console.log('  7. Ongoing: Emerging Attacks & Cyber First-Aid\n');

  const rawTrack = (await rl.question('Track number (1-7) [1]: ')).trim();
  const track = Math.min(7, Math.max(1, Number.parseInt(rawTrack || '1', 10) || 1));

  const rawTags = (
    await rl.question('Keywords / tags (comma-separated, e.g. passwords, cryptography): ')
  ).trim();
  const tags = rawTags
    ? rawTags.split(',').map((t) => t.trim().toLowerCase()).filter(Boolean)
    : [type === 'alert' ? 'scams' : 'basics'];

  const rawDraft = (await rl.question('Start as draft (hidden until ready)? [Y/n]: ')).trim().toLowerCase();
  const draft = rawDraft !== 'n' && rawDraft !== 'no';

  rl.close();

  const today = new Date().toISOString().slice(0, 10);
  const slug = slugify(title);
  const filename = `${today}-${slug}.md`;
  const targetPath = path.join(process.cwd(), 'src', 'content', 'posts', filename);

  if (fs.existsSync(targetPath)) {
    console.error(`File already exists: ${targetPath}`);
    process.exit(1);
  }

  const body =
    type === 'alert'
      ? `## What's Happening Right Now

Describe the scam, breach, or attack in 2–3 short, calm sentences.

## How to Spot It

- Red flag 1
- Red flag 2

## What to Do Right Now

1. **Step 1:** Explain clearly in plain English.
2. **Step 2:** What to do if you already clicked or replied.

## How I Applied This - and You Can Too

Share a quick personal note on what you checked or shared with family.
`
      : `## Why This Matters Today

Open with a short, relatable everyday scenario—no jargon yet.

## What I Learned (In Plain English)

Break down the core concept in short, phone-friendly paragraphs.

## Actionable Steps You Can Take Right Now

1. **Step 1:** Clear, concrete instruction.
2. **Step 2:** Clear, concrete instruction.

<details class="deep-dive">
  <summary>Under the Hood: Code &amp; Pseudocode (optional — for developers &amp; curious minds)</summary>

Explain how this works technically, and include a short runnable snippet or pseudocode:

\`\`\`python
# Replace or remove this block if the post doesn't need code
print("Stay safe online!")
\`\`\`

</details>

## How I Applied This - and You Can Too

Share what you actually changed on your own devices or accounts after learning this.
`;

  const content = `---
title: "${title.replace(/"/g, '\\"')}"
description: "${description.replace(/"/g, '\\"')}"
type: "${type}"
pubDate: ${today}
track: ${track}
tags:
${tags.map((t) => `  - ${t}`).join('\n')}
actions:
  - id: "${slug}-step-1"
    text: "Replace with your first concrete, verb-first actionable step"
    effort: "Quick Win"
    impact: "Essential"
sources:
  - title: "Add your learning source title"
    url: "https://example.com"
draft: ${draft}
---

${body}`;

  fs.writeFileSync(targetPath, content, 'utf8');
  console.log(`\nCreated: src/content/posts/${filename}`);
  console.log(draft ? 'Tip: Flip draft: false when you are ready to publish.\n' : 'Ready to commit and push!\n');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
