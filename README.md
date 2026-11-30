# Job Station — OpenLab

AI-assisted freelance talent marketplace and recruitment workspace.

## Product scope
- Client and freelancer roles and workspaces
- Structured project briefs, budgets, skills and schedule windows
- Freelancer profiles, portfolios, availability and timezone
- Explainable candidate matching and AI-assisted screening
- Client interviews, shortlist management and scheduling
- Contract, identity verification and membership workflows
- Free and Freelancer Plus ($30/month) membership

## Preview status
This repository contains the initial interface and domain model scaffold. Authentication, persistence, AI provider, email, calendar, video, payments and identity-verification integrations must be connected and tested before real user onboarding or transactions. Sample candidate cards are illustrative, not real people. AI rankings must be advisory only; hiring decisions remain human-led and candidates should be able to request review.

## Local development
```bash
npm install
cp .env.example .env.local
npm run dev
``

## Deployment
Deploy `main` to the separate OpenLab Job Station Railway project. Configure secrets in Railway variables, never in Git.

## Privacy and security
Do not collect passwords, identity documents or payments until a secure provider and server-side authorization are configured. Publish reviewed privacy, contractor, fee, refund, dispute and jurisdiction-specific terms before launch.
