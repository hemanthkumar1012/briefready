# BriefReady

BriefReady turns vague client messages into a draft brief backed by evidence. Its governing rule is **No quote, no fact**: only verified, confirmed quotations can fill the computed brief.

## Live demo

https://<your-vercel-url>

## How to use

Paste a request, review the evidence-backed points, then copy the brief or client questions.

## Completed features

✅ F1 paste and analyse · ✅ F2 side-by-side request · ✅ F3 point extraction · ✅ F4 labels with evidence · ✅ F5 vague-term flags · ✅ F6 missing-decision check · ✅ F7 editable brief from Confirmed points · ✅ F8 deliverables checklist · ✅ F9 prioritised questions · ✅ F10 edit and copy. Rules-only fallback, evidence verifier, readiness score, masking and local persistence are included.

## Architecture

\`Browser → /api/analyse → guard → scan → Gemini (optional) → verify → rules → compose\`

## How C1 is guaranteed

The extraction schema requires quotes; quotes are verified against the original request; hedge rules can downgrade claims; Missing points carry no content; pure code (not AI prose) builds the brief; and failures safely use the rules-only path.

## Run locally

\`npm install\`, copy \`.env.example\` to \`.env.local\`, then run \`npm run dev\` and \`npm test\`.

## Deploy on Vercel

Import the repository, set \`GEMINI_API_KEY\` (optionally \`GEMINI_MODEL\`), and deploy. Rules-only mode works without a key.

## Decisions

The initial implementation prioritises a dependable rules-only analyser so deployed judging never depends on credentials.

## Team EDITH

V. Hemanth Kumar, Chinmai Satyam, Kasimsetti Bhanu Kiran, Mohan Jagadish.
