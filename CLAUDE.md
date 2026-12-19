# Later

Personal "watch later" PWA. The full spec is in docs/SPEC.md: read it before any work.

- Firebase project ID: later-af164 (free Spark plan only: no Cloud Functions, no Cloud Storage, no billing)
- Stack: React + TypeScript + Vite, Firebase Auth (Google), Firestore, Firebase Hosting
- Build one phase at a time from docs/SPEC.md, then stop so I can test on my iPhone
- Show me a short plan before writing code
- Keep the Firebase web config in src/firebase.ts, except the API key: that comes from VITE_FIREBASE_API_KEY (.env.local here, a GitHub Actions secret in CI)
