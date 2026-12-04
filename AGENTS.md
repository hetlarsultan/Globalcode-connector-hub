# Architecture rules
- Record payout audit and analytics through database triggers so every committed state transition is captured atomically, including actions outside the UI.
- Keep audit and event data append-only for app users and admin-readable; exclude account details, access tokens, and user problem descriptions.
- Payout assistance reads only the authenticated owner's payout and cannot execute money movements; stream AI output through an authenticated edge function.
