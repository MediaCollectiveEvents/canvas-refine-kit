# Phase 3C continuation — 17 December 2026

The existing staging implementation already includes the OFF AIR/MPTS selector, shared authenticated owner session, event-scoped navigation, event switch locks and event preparation. Phase 3D and the MPTS nomination queue also exist. Do not rebuild these foundations.

This increment improves the MPTS overview using existing read-only owner_settings and registration snapshot calls. Approved teams indicate access, not confirmed sponsors; guest suggestions indicate selections, not registrations or invitations. Missing reads are unavailable, never zero. Manual refresh refreshes existing settings, without remounting draft editors. Quick actions reuse scoped owner navigation.

Acceptance: synthetic browser test for MPTS access, zero rows versus unavailable metrics, refresh failure/recovery, navigation and returning to OFF AIR; build validation; signed-in staging owner review remains required. No backend migrations, new APIs, production deployment or Control Centre status writes. Live Control Centre register requires an authenticated session and was not read in this increment.
