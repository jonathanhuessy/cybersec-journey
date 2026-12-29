export interface ResourceItem {
  name: string;
  url: string;
  format: string;
  bestFor: string;
  description: string;
}

export interface ResourceCategory {
  id: string;
  title: string;
  subtitle: string;
  items: ResourceItem[];
}

export const RESOURCE_CATEGORIES: ResourceCategory[] = [
  {
    id: 'foundations',
    title: 'Finite Foundational Courses & Guides',
    subtitle: 'Structured starting points that build a rock-solid mental model of cybersecurity.',
    items: [
      {
        name: "CS50's Introduction to Cybersecurity (Harvard)",
        url: 'https://cs50.harvard.edu/cybersecurity/',
        format: 'Free Course',
        bestFor: 'Core spine (accounts, data, systems, software, privacy)',
        description:
          'Clear, engaging lectures that bridge technical reality with everyday digital protection.',
      },
      {
        name: 'EFF Surveillance Self-Defense',
        url: 'https://ssd.eff.org/',
        format: 'Plain-Language Guides',
        bestFor: 'Everyday threat modeling & practical guides',
        description:
          'Gold-standard, approachable guides on passwords, messaging, devices, and thinking calmly about personal risk.',
      },
      {
        name: 'CISA — Secure Our World',
        url: 'https://www.cisa.gov/secure-our-world',
        format: 'Action Framework',
        bestFor: 'Authoritative non-technical checklists',
        description:
          'Focused on the highest-impact habits anyone can adopt: strong passwords, MFA, recognizing phishing, and updating software.',
      },
      {
        name: 'UK NCSC — Cyber Aware',
        url: 'https://www.ncsc.gov.uk/cyberaware/home',
        format: 'Action Guide',
        bestFor: 'Family-friendly everyday protection',
        description:
          'Simple, evidence-backed personal security guidance written specifically for everyday people.',
      },
      {
        name: 'ISC2 Certified in Cybersecurity (CC)',
        url: 'https://www.isc2.org/landing/1mcc',
        format: 'Free Self-Paced Training',
        bestFor: 'Structured security fundamentals',
        description:
          'Optional broad introduction to core cybersecurity terminology, access control, and network basics.',
      },
    ],
  },
  {
    id: 'cryptography',
    title: 'Cryptography & Hands-On Coding',
    subtitle: 'Learn the math and code behind encryption, hashing, TLS, and passkeys—and apply it in engineering.',
    items: [
      {
        name: 'Stanford Cryptography I (Dan Boneh)',
        url: 'https://www.coursera.org/learn/crypto',
        format: 'Course',
        bestFor: 'Deep understanding of real-world primitives',
        description:
          'The gold-standard course on symmetric encryption, hashing, MACs, authenticated encryption (AES-GCM), and public-key crypto.',
      },
      {
        name: 'CryptoHack',
        url: 'https://cryptohack.org/',
        format: 'Interactive Coding',
        bestFor: 'Daily 15-minute hands-on Python crypto puzzles',
        description:
          'Fun, gamified platform where you learn modern cryptography by writing short Python scripts.',
      },
      {
        name: 'The Cryptopals Crypto Challenges',
        url: 'https://cryptopals.com/',
        format: 'Coding Challenges',
        bestFor: 'Software engineers learning crypto pitfalls',
        description:
          'Build and break real cryptographic constructions in your favorite language to understand why subtle mistakes matter.',
      },
      {
        name: 'Real-World Cryptography (David Wong)',
        url: 'https://www.manning.com/books/real-world-cryptography',
        format: 'Book',
        bestFor: 'Practical applied cryptography for developers',
        description:
          'Explains how modern cryptography actually powers TLS, Signal, passkeys, and production software.',
      },
      {
        name: 'Computerphile — Security & Cryptography Playlist',
        url: 'https://www.youtube.com/user/Computerphile',
        format: 'YouTube',
        bestFor: 'Bite-sized conceptual intuition',
        description:
          'Clear, memorable 10-minute explainers on password hashing, Diffie-Hellman, HTTPS, phishing, and more.',
      },
      {
        name: '3Blue1Brown — How Secure Is 256-Bit Security?',
        url: 'https://www.youtube.com/@3blue1brown',
        format: 'YouTube',
        bestFor: 'Visual math intuition behind SHA-256 & keys',
        description:
          'Unforgettable visual intuition for why cryptographic key sizes and hashes are practically unbreakable.',
      },
    ],
  },
  {
    id: 'ongoing',
    title: 'Ongoing Streams (Current Threats, Incidents & Stories)',
    subtitle: 'Cybersecurity never ends—these channels, blogs, and podcasts keep the journey fresh every week.',
    items: [
      {
        name: 'Krebs on Security',
        url: 'https://krebsonsecurity.com/',
        format: 'Investigative Blog',
        bestFor: 'Real-world scams, breaches & identity theft',
        description:
          'Deep, clear reporting on active cybercrime campaigns and how everyday people get targeted.',
      },
      {
        name: 'Troy Hunt & Have I Been Pwned',
        url: 'https://www.troyhunt.com/',
        format: 'Blog & Breach Tool',
        bestFor: 'Data breaches, credential stuffing & passkeys',
        description:
          'Pragmatic security writing and the go-to free service for checking if your email appeared in a data breach.',
      },
      {
        name: 'Schneier on Security',
        url: 'https://www.schneier.com/',
        format: 'Blog & Newsletter',
        bestFor: 'Big-picture security & cryptography mindset',
        description:
          'Thoughtful analysis of security tradeoffs, cryptography policy, and emerging threats.',
      },
      {
        name: 'BleepingComputer',
        url: 'https://www.bleepingcomputer.com/',
        format: 'Daily News',
        bestFor: 'Fast pulse on active scams & software patches',
        description:
          'Timely coverage of new ransomware, phishing waves, and critical updates worth sharing as Incident Alerts.',
      },
      {
        name: 'John Hammond (YouTube)',
        url: 'https://www.youtube.com/@_JohnHammond',
        format: 'YouTube',
        bestFor: 'Understanding modern attacks & scams',
        description:
          'Hands-on breakdowns of real-world malware, scams, and recent security incidents.',
      },
      {
        name: 'NetworkChuck (YouTube)',
        url: 'https://www.youtube.com/@NetworkChuck',
        format: 'YouTube',
        bestFor: 'Approachable home networking & practical tools',
        description:
          'High-energy walkthroughs of home Wi-Fi security, DNS filtering, password managers, and networking basics.',
      },
      {
        name: 'Darknet Diaries',
        url: 'https://darknetdiaries.com/',
        format: 'Podcast',
        bestFor: 'True stories of real cyber incidents',
        description:
          'Compelling narratives from the dark side of the internet—great for building security intuition and relatable stories.',
      },
      {
        name: 'Google / Jigsaw Phishing Quiz',
        url: 'https://phishingquiz.withgoogle.com/',
        format: 'Interactive Quiz',
        bestFor: 'Hands-on practice to share with friends & family',
        description:
          'A quick, friendly quiz that trains anyone to spot subtle phishing clues in real-looking emails.',
      },
    ],
  },
];
