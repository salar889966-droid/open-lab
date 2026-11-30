# Job Station — Complete-before-launch roadmap

## Product objective
Build a production-ready two-sided freelance marketplace with an AI-assisted Middle Hunter workflow. No public launch until all release gates below pass. Development is AI-led; no developer hiring is assumed. Independent security/compliance review remains a launch requirement.

## Operating rules
- Preserve the existing repository and Railway project.
- Build in small, reviewable vertical slices; every slice must build, deploy and pass acceptance tests before the next dependent slice.
- Use PostgreSQL as the source of truth; validate all input server-side and enforce authorization on every protected operation.
- Keep human approval for contacting, shortlisting, hiring, signing and paying.
- Never present sample talent or simulated matching as real users or completed AI actions.
- Do not enable real payments until a provider approves the business and the payment, refund, dispute and ledger flows have been tested.

## Phase 0 — Stabilize the foundation
Scope: deployment health, environment validation, authentication, role-based access, database integrity, account lifecycle, responsive shell, audit-ready error handling.

Acceptance gates:
- Production and staging are separate; database backups and restore procedure are tested.
- Registration, login, logout, session expiry and password reset work end-to-end.
- Client, freelancer and admin permissions are enforced server-side.
- No secrets are committed; health checks expose no sensitive configuration.
- Build, type checks, lint and smoke tests pass.

## Phase 1 — Marketplace foundation
Scope: complete role dashboards; editable freelancer profiles; portfolio entries and public profile pages; client organization profiles; project create/edit/publish/close; project detail pages; search, filters, pagination; admin user/project moderation.

Acceptance gates:
- A freelancer can create and maintain a complete profile and portfolio.
- A client can create, edit, publish and close a project.
- Public listings expose only published/open records and safe profile fields.
- Search/filter results are permission-safe and paginated.
- Admin actions are authenticated and audit logged.

## Phase 2 — Hiring workflow
Scope: freelancer applications/proposals; client review; shortlist; invitations; interview scheduling; accept/reject/withdraw; hiring status and activity history.

Acceptance gates:
- Duplicate applications and unauthorized state transitions are prevented.
- Both sides see accurate status and notifications.
- Every hiring decision is attributable and timestamped.
- Concurrency and edge cases (closed projects, withdrawn applications) are tested.

## Phase 3 — AI Middle Hunter
Scope: structured brief extraction; skill and budget normalization; candidate retrieval; weighted ranking; explainable match reasons; shortlist creation; human review; feedback loop.

Acceptance gates:
- Scores are recommendations, not guarantees or automatic rejection decisions.
- Candidate ranking uses disclosed job-related criteria and avoids sensitive attributes.
- Every recommendation can be explained and traced to profile/brief evidence.
- Low-confidence or insufficient-data cases are flagged.
- AI actions are logged; user approval is required before outreach or hiring.
- Model/API cost limits, retries, timeouts and fallback behavior are tested.

## Phase 4 — Communications and commercial operations
Scope: secure messaging; email/in-app notifications; contracts and terms acceptance; milestones; delivery/approval; Freelancer Plus ($30/month); platform commission; payment provider integration; receipts, refunds and disputes.

Acceptance gates:
- Payment provider is approved for the actual business, jurisdiction and service model.
- Webhooks are signature-verified, idempotent and replay-safe.
- Payment states reconcile to an immutable transaction ledger.
- Refunds, chargebacks, cancellations and failed payments have tested workflows.
- No card data is stored by Job Station; provider-hosted/tokenized collection is used.
- Subscription cancellation, renewal, failed renewal and entitlement rules are tested.

## Phase 5 — Trust, safety and administration
Scope: identity verification provider integration; reviews/ratings after completed work; report/block; moderation queues; dispute resolution; refunds; fraud/risk flags; audit logs; admin analytics; privacy controls and data export/deletion processes.

Acceptance gates:
- Verification is provider-backed and status changes are auditable.
- Reviews can only be submitted for eligible completed engagements.
- Abuse reports have a documented resolution workflow.
- Admin privileges follow least privilege.
- Privacy retention, consent, data access and deletion obligations are documented and implemented.

## Phase 6 — Production hardening and launch
Scope: automated unit/integration/end-to-end tests; OWASP ASVS-aligned security verification; dependency and secret scanning; load/performance testing; accessibility; backups/restore drills; monitoring/alerts; incident runbooks; legal/policy review; staged rollout.

Go-live gates:
- All critical user journeys pass on staging.
- No open critical/high security findings.
- Backup restore is demonstrated, not merely configured.
- Monitoring, alert ownership and incident response are ready.
- Terms, privacy, cookies, community rules, fees and refund policies are reviewed for target markets.
- Payment and identity vendors have approved the intended use.
- Launch approval is recorded after a final checklist review.

## Current baseline and execution log

### Existing
- Next.js + TypeScript application; Prisma + PostgreSQL.
- Registration/login with hashed passwords and HTTP-only JWT session cookie.
- Freelancer and client roles.
- Client project submission endpoint and basic open-project browsing.
- Role-aware dashboard and freelancer profile display.
- Railway PostgreSQL and web service.

### Implemented in this execution
- Authenticated freelancer profile update API (PATCH /api/profile).
- Editable freelancer profile form connected to the saved profile record.
- Deployment verification is pending for these latest commits; do not mark this slice complete until Railway reports SUCCESS and smoke tests pass.

### Known gaps at baseline
- Applications/proposals, project detail, public profile pages, portfolio management, messaging, notifications, AI matching, contracts, milestone delivery, payment/subscription processing, reviews, disputes, verification, admin workspace and full automated tests are not yet implemented.
- Dashboard currently labels some modules as coming soon; do not treat those as working features.

## Definition of done
A phase is complete only when code is merged to the main branch, the production-like staging build succeeds, database changes are applied safely, acceptance tests pass, and the relevant UI/API workflow has been manually smoke-tested. Public launch is blocked until all go-live gates pass.
