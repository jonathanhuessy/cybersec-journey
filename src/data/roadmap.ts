export interface LivingTrack {
  id: number;
  title: string;
  shortTitle: string;
  summary: string;
  highlights: string[];
  accent: 'terracotta' | 'sage' | 'ochre';
}

export const LIVING_TRACKS: LivingTrack[] = [
  {
    id: 1,
    title: 'Digital Identity & Accounts',
    shortTitle: 'Identity & Accounts',
    summary:
      'Locking down the keys to your digital life—passwords, breaches, two-factor authentication, passkeys, and safe account recovery.',
    highlights: [
      'Password managers & unique passphrases',
      'Checking data breaches (Have I Been Pwned)',
      '2FA / MFA (authenticator apps vs. SMS) & passkeys',
      'Account recovery hygiene',
    ],
    accent: 'sage',
  },
  {
    id: 2,
    title: 'Scams & Social Engineering',
    shortTitle: 'Scams & Phishing',
    summary:
      'Protecting the human layer: spotting fake urgency, phishing texts/emails, AI voice scams, and knowing what to do if you click a bad link.',
    highlights: [
      'Phishing, smishing (SMS), and vishing (phone)',
      'AI voice clones & impersonation scams',
      'Verifying senders, links, and urgent requests',
      'What to do right after an accidental click',
    ],
    accent: 'terracotta',
  },
  {
    id: 3,
    title: 'Devices, Backups & Everyday Data Safety',
    shortTitle: 'Devices & Backups',
    summary:
      'Keeping phones, laptops, and precious memories safe from theft, ransomware, and accidental loss.',
    highlights: [
      'Automatic software updates & patching',
      'Full-disk encryption & strong device lock screens',
      '3-2-1 backup strategy for photos & documents',
      'Phone app permissions & encrypted messaging (Signal)',
    ],
    accent: 'sage',
  },
  {
    id: 4,
    title: 'Cryptography in Everyday Life & Code',
    shortTitle: 'Cryptography & Code',
    summary:
      'Understanding the math that keeps us safe online—from password hashing and HTTPS to end-to-end encryption—with optional code & pseudocode deep dives.',
    highlights: [
      'Password hashing & salting (Argon2 / bcrypt)',
      'Symmetric & asymmetric encryption (AES-GCM, ECC)',
      'How HTTPS / TLS & digital signatures protect you',
      'Practical code & pseudocode for engineers',
    ],
    accent: 'ochre',
  },
  {
    id: 5,
    title: 'Safe Browsing, Home Networks & Public Wi-Fi',
    shortTitle: 'Browsing & Wi-Fi',
    summary:
      'Hardening your browser and home router without needing to be a network engineer, plus demystifying what VPNs actually do.',
    highlights: [
      'Browser privacy & ad/tracker blockers',
      'Securing your home router & guest Wi-Fi for smart devices',
      'Protective DNS (Quad9 / Cloudflare 1.1.1.2)',
      'Realistic role of VPNs on public Wi-Fi',
    ],
    accent: 'sage',
  },
  {
    id: 6,
    title: 'Privacy, Financial Safety & Identity Protection',
    shortTitle: 'Privacy & Finance',
    summary:
      'Minimizing your digital footprint and putting guardrails around your money, credit, and family information.',
    highlights: [
      'Credit freezes, bank alerts & virtual cards',
      'Reducing data-broker exposure',
      'Social media privacy checkups',
      'Protecting family & kids online',
    ],
    accent: 'terracotta',
  },
  {
    id: 7,
    title: 'Ongoing: Emerging Attacks & Cyber First-Aid',
    shortTitle: 'Emerging Threats',
    summary:
      'A living track that never ends—covering new scams, ransomware trends, major breaches, and a step-by-step Personal Cyber First-Aid Kit.',
    highlights: [
      'Current breaches, infostealers & ransomware waves',
      'AI-powered attack trends & practical defenses',
      'Software supply-chain awareness',
      'Personal Cyber First-Aid Kit for emergencies',
    ],
    accent: 'ochre',
  },
];

export function getTrackById(id: number): LivingTrack {
  return LIVING_TRACKS.find((t) => t.id === id) ?? LIVING_TRACKS[0];
}
