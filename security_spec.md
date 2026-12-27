# PetalLog Security Specification

## Data Invariants
1. Every document in `/appLogs/{logId}` must have a valid alphanumeric ID (`^[a-zA-Z0-9_-]+$`, max 128 chars).
2. `ownerId` must equal `request.auth.uid` on create and remain immutable on update.
3. Because `emailAddress` is PII, both `get` and `list` are strictly restricted to `resource.data.ownerId == request.auth.uid`. Blanket reads are forbidden.
4. All writes require `request.auth != null && request.auth.token.email_verified == true`.
5. String sizes and email format match `firebase-blueprint.json` verbatim.
6. No extra ("shadow") keys are allowed on create (`hasAll` + `hasOnly`), and updates must use `affectedKeys().hasOnly(...)` with explicit named actions.
7. `createdAt` must equal `request.time` on create and remain immutable on update; `updatedAt` must equal `request.time` on create and update.

## Dirty Dozen Adversarial Payloads (All Must Return PERMISSION_DENIED)
1. **Unauthenticated create**: Write to `/appLogs/log1` with `request.auth == null`.
2. **Unverified email write**: Write with `request.auth.token.email_verified == false`.
3. **Owner spoofing**: Create with `ownerId: "victim-uid"` while authenticated as `"attacker-uid"`.
4. **Shadow field injection**: Create with extra field `isAdmin: true`.
5. **Cross-user read**: `get` or `list` another user's `/appLogs/{logId}` containing their `emailAddress`.
6. **Unbounded appName**: Create with `appName` of 81+ characters.
7. **Invalid email format**: Create with `emailAddress: "not-an-email"`.
8. **Invalid status enum**: Update `status` to `"hacked"`.
9. **Immutable ownerId change**: Update `ownerId` from attacker to another user.
10. **Fake client timestamp**: Create with `createdAt` set in the past instead of server `request.time`.
11. **ID poisoning**: Create document at `/appLogs/bad id!@#...` exceeding 128 chars or containing invalid characters.
12. **Value poisoning on favorite toggle**: Update `isFavorite` to `"true"` (string) instead of boolean.
