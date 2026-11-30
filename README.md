# Job Station — OpenLab

AI-powered freelance talent marketplace and recruitment workspace.

## Product scope

- Client and freelancer workspaces with role-based access.
- Structured project briefs and budget capture.
- Talent profiles, skills, portfolios, availability and timezone.
- AI-assisted talent matching and explainable shortlist scoring.
- Separate AI screening and client interview workflows.
- Interview scheduling with explicit timezone handling.
- Contract templates, acceptance records and verification workflow.
- Free and Freelancer Plus ($30/month) plans.
- Admin moderation and audit trail.

## Current release

This repository starts with a production-oriented Next.js application scaffold. External services (database, email, video, payment, identity verification and AI provider) are configured through environment variables and must be connected before real transactions or interviews are enabled. No secrets belong in source control.

## Local development

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000.

## Deployment

Deploy the repository's `main` branch as a Railway service. Add environment variables in Railway, never in Git.

## Security baseline

- Server-side authorization for all protected actions.
- Validate all user input on the server.
- Store identity documents only with a dedicated secure provider.
- Never expose API keys or privileged database credentials to browser code.
- Treat AI assessments as decision support; clients retain final hiring decisions and candidates can request human review.
- Publish applicable privacy, contractor, verification, fee and dispute terms before onboarding real users.

## Commercial configuration

- Freelancer Plus: USD $30/month.
- Optional identity verification: USD $25 one-time, charged only when a verification provider and lawful process are configured.
- Membership is not an identity-verification badge.
