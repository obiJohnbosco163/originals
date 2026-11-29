# Originals

Originals is an Expo app for private daily check-ins, AI-generated reflections, and
Solana streak badges. The API, app, and Anchor program live in sibling directories:
`originals-api`, `originals-app`, and `originals-program: https://github.com/obiJohnbosco163/originals-program`.

## Configure services

1. Copy `.env.example` to `.env` in this directory and set the Supabase project URL
   and publishable key. Enable anonymous sign-ins in Supabase Auth.
2. Apply [`supabase/migrations/20261129000000_originals_schema.sql`](./supabase/migrations/20261129000000_originals_schema.sql)
   to the Supabase project. Check-ins are encrypted on the device before they are
   stored; the encryption key is device-local.
3. Configure `GEMINI_API_KEY` and/or `GROQ_API_KEY` in the Netlify environment for
   `originals-api`. `ELEVENLABS_API_KEY` is optional; without it, reflections have
   no voice audio. Deploy the API from the `originals-api` directory.
4. The badge client defaults to Solana devnet and this program ID:
   `rLq244jjwGJpC4gBG9vqnxqk9bqWJGSBPuq8S6Myz4f`. Deploy the Anchor program to
   devnet before minting badges. Use a devnet-funded wallet that supports Mobile
   Wallet Adapter.

The mobile app needs the deployed API function URL in
`EXPO_PUBLIC_NURTURE_API_URL`. On web, the app defaults to the same-origin
`/.netlify/functions/nurture` route. See `.env.example` for all client settings.
Never put AI provider keys in the Expo app; they belong only in the API's
server-side environment.

## Run locally

```bash
cd originals-api
npm install
npm run typecheck
```

Run the Netlify function locally with the Netlify CLI (`netlify dev`) from
`originals-api`. Set its provider keys in the Netlify CLI environment.

```bash
cd originals-app
npm install
npm run dev
```

For Solana program builds and tests:

```bash
cd originals-program
NO_DNA=1 anchor build
NO_DNA=1 anchor test
```
