# Architecture rules
- Record payout audit and analytics through database triggers so every committed state transition is captured atomically, including actions outside the UI.
- Keep audit and event data append-only for app users and admin-readable; exclude account details, access tokens, and user problem descriptions.
- Payout assistance reads only the authenticated owner's payout and cannot execute money movements; stream AI output through an authenticated edge function.
- Finalize Stripe payouts and refunds in one service-only database transaction; retry ambiguous transfers using their stable idempotency key within its retention window, never refund uncertain outcomes.
- Keep role records owner/admin-only; expose only bounded public member badges for social presentation, never for authorization.
- Restrict Stripe onboarding return links to the request's approved app origin and wallet path to prevent redirect abuse.
