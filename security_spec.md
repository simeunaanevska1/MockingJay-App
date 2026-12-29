# Security Specification — Mockingjay Learning Hub

## Access Model
- **Public Read-Only Visitors** (signed out or signed in with any email other than the owner):
  - Can `get` and `list` documents where `resource.data.isPublic == true`.
  - Cannot `create`, `update`, or `delete` any document in any collection.
- **Single Verified Owner** (`request.auth != null && request.auth.token.email_verified == true && request.auth.token.email.lower() == 'anevskasimeuna03@gmail.com'`):
  - Can `create`, `update`, and `delete` documents across all collections, subject to strict schema, size, key allowlist, immutability, and server-timestamp invariants.
- **No PII in Firestore**: `profile` stores public display fields only (no email, phone, or street address).

## Data Invariants
1. Every document contains `ownerId` (equals `request.auth.uid` on create, immutable on update) and `isPublic: true` (required for public read-only browsing).
2. Every document ID matches `^[a-zA-Z0-9_\-]+$` and has `size() <= 128`.
3. `createdAt == request.time` on `create` and immutable on `update`; `updatedAt == request.time` on both `create` and `update`.
4. Every string and array field enforces explicit type checks and `.size()` bounds.
5. Every `create` uses `keys().hasAll(...) && keys().hasOnly(...)`; every `update` uses `affectedKeys().hasOnly(...)` AND wraps the full `isValid[Entity](incoming())` helper.
6. All `allow list` rules explicitly check `resource.data.isPublic == true`.

## "Dirty Dozen" Attack Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Create (`notes`)**: Signed-out visitor sends valid `NoteItem` create -> denied by `isOwner()`.
2. **Non-Owner Google Account Create (`modules`)**: Signed-in user `attacker@example.com` (`email_verified: true`) creates module -> denied by `isOwner()`.
3. **Spoofed Unverified Owner Email (`notes`)**: User with `email: 'anevskasimeuna03@gmail.com'` and `email_verified: false` creates note -> denied by `request.auth.token.email_verified == true`.
4. **Shadow/Ghost Field on Create (`goals`)**: Owner sends valid goal plus `isAdmin: true` -> denied by `keys().hasOnly(...)`.
5. **Shadow/Ghost Field on Update (`goals`)**: Owner updates goal with `affectedKeys` containing `extraField` -> denied by `affectedKeys().hasOnly(...)`.
6. **Immutability Tamper (`projects`)**: Owner updates `ownerId` or `createdAt` to a different value -> denied by `incoming().ownerId == existing().ownerId && incoming().createdAt == existing().createdAt`.
7. **ID Poisoning (`notes`)**: Owner creates doc with 200-char ID or ID containing `/` or spaces -> denied by `isValidId(noteId)`.
8. **Value Poisoning (`goals`)**: Owner updates `progressPercent` to `150` or `"100%"` -> denied by `isValidGoal(incoming())`.
9. **Client-Forged Timestamp (`journal`)**: Owner sets `createdAt` to a past timestamp instead of `serverTimestamp()` -> denied by `incoming().createdAt == request.time`.
10. **Oversized Array / Wrong Element Type (`projects`)**: Owner sends `technologies` with 60 items or `[123]` -> denied by `size() <= 40` and `technologies[0] is string`.
11. **Non-Public Scraping / Hidden Doc Bypass (`notes`)**: Unauthenticated `list` query without `where('isPublic', '==', true)` -> denied by `allow list: if resource.data.isPublic == true`.
12. **Unprotected Catch-All Collection (`secrets/abc`)**: Any read or write to an undeclared collection -> denied by `match /{document=**} { allow read, write: if false; }`.
