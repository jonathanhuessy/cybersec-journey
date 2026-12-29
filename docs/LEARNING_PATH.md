# My CyberSec Journey — Living Learning Path

This is an **ongoing learning habit**, not a finite checklist with a finish line. Cyber threats evolve continuously, so this path blends **structured foundational courses** (Cybersecurity + Cryptography) with **ongoing streams** (channels, blogs, and incident write-ups).

## Daily Habit Rhythm
- **Learn (10–15 min/day)**: Watch one lecture segment or video, read one incident write-up, or complete one CryptoHack puzzle. Jot raw notes in your private local `notes/` folder (git-ignored).
- **Write (10–15 min/day)**: Turn raw notes into a section of a draft post (`draft: true` in `src/content/posts/`).
- **Publish (at least once a week)**: Flip `draft: false`, commit, and `git push` to `main`. GitHub Actions automatically updates the live site and Action Hub.

---

## Seven Living Tracks

### Track 1: Digital Identity & Accounts
- **Core topics**: Password managers, credential stuffing, Have I Been Pwned, 2FA/MFA (authenticator apps vs. SMS vs. hardware keys), passkeys, account recovery hygiene.
- **Primary sources**: CS50 Cybersecurity Lecture 0 (*Securing Accounts*), Troy Hunt / HIBP, CISA Secure Our World.

### Track 2: Scams & Social Engineering (The Human Layer)
- **Core topics**: Phishing emails, smishing (SMS), vishing (phone), AI voice/deepfake impersonation, fake urgency & tech-support scams, verifying links/senders, recovery after a bad click.
- **Primary sources**: Google / Jigsaw Phishing Quiz, Krebs on Security, UK NCSC Cyber Aware.

### Track 3: Devices, Backups & Everyday Data Safety
- **Core topics**: Automatic patching, full-disk encryption, 3-2-1 backups (against ransomware and theft), mobile permissions & app vetting, end-to-end encrypted messaging (Signal).
- **Primary sources**: CS50 Lectures 1 & 2 (*Securing Data* & *Securing Systems*), EFF Surveillance Self-Defense.

### Track 4: Cryptography in Everyday Life & Code
- **Core topics**:
  - Hashing & salting (why websites shouldn't store plaintext passwords — Argon2/bcrypt)
  - Symmetric encryption & authenticated encryption (AES-GCM, nonces)
  - Asymmetric / public-key cryptography (Diffie-Hellman, RSA/ECC)
  - HTTPS / TLS, certificates & digital signatures
  - Passkeys (WebAuthn) & end-to-end encryption
  - Practical code & pseudocode snippets for software engineers
- **Primary sources**: Stanford Cryptography I (Dan Boneh), CryptoHack, Cryptopals, *Real-World Cryptography* (David Wong), Computerphile, 3Blue1Brown.

### Track 5: Safe Browsing, Home Networks & Public Wi-Fi
- **Core topics**: Browser privacy & ad/tracker blockers, securing home routers (admin password, WPA3, guest network for IoT), protective DNS (Quad9 / Cloudflare `1.1.1.2`), realistic role of VPNs.
- **Primary sources**: NetworkChuck, EFF Surveillance Self-Defense, CS50 Lecture 2.

### Track 6: Privacy, Financial Safety & Identity Protection
- **Core topics**: Credit freezes, bank transaction alerts, virtual cards, reducing data-broker exposure, social media privacy settings, protecting family info.
- **Primary sources**: CS50 Lecture 4 (*Preserving Privacy*), Krebs on Security, EFF.

### Track 7: Ongoing — Emerging Attacks & Cyber First-Aid
- **Core topics**: Active ransomware/infostealer waves, major breaches, AI-enabled scams, software supply-chain risks, and maintaining a practical **Personal Cyber First-Aid Kit**.
- **Primary sources**: BleepingComputer, John Hammond, Krebs on Security, Darknet Diaries, CS50 Lecture 3 (*Securing Software*).
