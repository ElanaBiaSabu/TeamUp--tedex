# TeamUp Firestore Security Specification

## 1. Data Invariants

1. **PII Isolation (`users/{uid}`)**: Only the authenticated, verified owner (`request.auth.uid == uid`) may read, create, or update their `/users/{uid}` document. Listing `/users` is strictly forbidden.
2. **Team Ownership & Atomic Creation (`teams/{teamId}` + `teams/{teamId}/members/{leaderUid}`)**: A team can only be created with `leaderUid == request.auth.uid`, `memberIds == [request.auth.uid]`, `memberCount == 1`, `status == 'open'`, `isPublic == true`, `maxSize` in `[2, 10]`, and its leader member document created atomically in the same batch (`existsAfter`).
3. **Bounded Roster & Capacity Guard**: `memberIds` is strictly capped at `<= 10` and `<= maxSize`. A team's `memberCount` must equal `memberIds.size()` and never exceed `maxSize`. Once `memberCount == maxSize`, `status` must be `'full'`.
4. **No Duplicate Requests or Self-Joining (`joinRequests/{requestId}`)**: Request document IDs must strictly equal `{teamId}_{applicantUid}`. The referenced team must exist (`exists()`), be open, not full, not led by the applicant, and must not already include the applicant in `memberIds`.
5. **Leader-Only Atomic Decision & Terminal State Lock**: Only the team's `leaderUid` can update a `pending` join request to `accepted` or `rejected`. Accepted and rejected requests are terminal and cannot be modified again. Accepting MUST atomically add the applicant's `/teams/{teamId}/members/{applicantUid}` document and increment `memberCount` / `memberIds` on `/teams/{teamId}` (`getAfter`/`existsAfter`).
6. **Strict Validation & Timestamps**: Every create and update runs its `isValid[Entity]` helper, enforces strict `hasAll`/`hasOnly` keys on create and `affectedKeys().hasOnly(...)` on update, enforces string/array `.size()` bounds, validates path IDs with `isValidId()`, and validates `createdAt`/`updatedAt`/`joinedAt == request.time`.

## 2. The "Dirty Dozen" Payloads (Expected: `PERMISSION_DENIED`)

1. **Unauthenticated read of `/users/uidA`** — fails Master Gate (`isSignedIn()`).
2. **Cross-user read of `/users/uidA` by `uidB`** — fails PII isolation (`request.auth.uid == uid`).
3. **Unverified email creating `/teams/tm1`** (`email_verified: false`) — fails verified user gate.
4. **Identity spoofing on `/teams/tm1`** with `leaderUid: "uidB"` by `uidA` — fails `isValidTeam` identity check.
5. **Shadow/ghost field on `/users/uidA`** adding `isAdmin: true` — fails `keys().hasOnly(...)`.
6. **Resource poisoning ID** creating `/teams/` with a 200-char ID or illegal chars (`tm$bad!`) — fails `isValidId()`.
7. **Orphaned team without leader member doc** creating `/teams/tm1` without writing `/teams/tm1/members/uidA` — fails `existsAfter()`.
8. **Duplicate / non-deterministic request** creating `/joinRequests/randomId123` instead of `tm1_uidB` — fails deterministic ID invariant.
9. **Leader self-request** `uidA` requesting to join their own team `tm1` — fails `team.leaderUid != request.auth.uid`.
10. **Joining a full team / exceeding `maxSize`** leader accepting a request when `memberCount == maxSize` — fails `existing().memberCount < existing().maxSize`.
11. **Applicant self-accepting request** `uidB` updating `/joinRequests/tm1_uidB` to `status: "accepted"` — fails leader-only update gate.
12. **State shortcutting / un-rejecting** leader updating an already `'rejected'` request back to `'pending'` or `'accepted'` — fails terminal state lock (`existing().status == 'pending'`).

## 3. Verification Note

See `firestore.rules.test.ts` for the test suite verifying these payloads against the Firestore rules emulator, and `eslint.config.js` running `@firebase/eslint-plugin-security-rules` against `DRAFT_firestore.rules` / `firestore.rules`.
