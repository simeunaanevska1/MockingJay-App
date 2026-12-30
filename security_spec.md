# Security Specification — Mockingjay Private Per-User Cloud Sync

## 1. Data Invariants
1. **Strict Zero-Cross-User Isolation**: Every Firestore document lives under `/users/{userId}/...`. Only the authenticated, email-verified user whose `request.auth.uid == userId` may `get`, `list`, `create`, `update`, or `delete` documents in their own namespace. There is **no admin bypass** and **no public read** anywhere—not even the app creator can read or write another user's documents.
2. **Ownership Integrity**: Every document contains `ownerId == request.auth.uid`, validated on `create` and immutable on `update`.
3. **Temporal Integrity**: `createdAt` must equal `request.time` on `create` and remain immutable on `update`. `updatedAt` must equal `request.time` on both `create` and `update`.
4. **No Shadow Fields**: Every `create` enforces `hasAll` + `hasOnly`, and every `update` enforces `affectedKeys().hasOnly(...)` paired with the full `isValid[Entity]` validator.
5. **Bounded Sizes & Safe IDs**: All document IDs match `^[a-zA-Z0-9_\-]+$` with length `<= 128`. All strings and arrays have explicit max sizes; arrays validate element `[0]` type when non-empty.
6. **Zero PII Stored**: User emails, phones, and addresses are not written to Firestore.

## 2. The "Dirty Dozen" Attack Payloads
All 12 payloads below MUST be rejected (`PERMISSION_DENIED`):
1. **Cross-user `get`**: User B (`uid_b`) reads `/users/uid_a/notes/note_1`.
2. **Cross-user `list`**: User B lists `/users/uid_a/notes`.
3. **Creator/owner snooping**: Creator account reads `/users/uid_b/journal/entry_1`.
4. **Unverified email write**: Signed-in user with `email_verified: false` creates `/users/uid_a/notes/note_1`.
5. **Identity spoofing**: User A creates `/users/uid_a/notes/note_1` with `ownerId: "uid_b"`.
6. **Owner reassignment on update**: User A updates `/users/uid_a/notes/note_1` changing `ownerId` to `"uid_b"`.
7. **Shadow field injection**: User A creates `/users/uid_a/notes/note_1` with an extra key `isAdmin: true`.
8. **Client-forged timestamp**: User A creates `/users/uid_a/notes/note_1` with `createdAt: Timestamp(2020-01-01)`.
9. **Immutable `createdAt` tampering**: User A updates `createdAt` on an existing goal document.
10. **ID poisoning**: User A creates `/users/uid_a/notes/` with a 200-char or invalid-character ID (`../../x`).
11. **Value poisoning on update**: User A updates a note's `content` to a non-string (`12345`) or > 100,000-char string.
12. **Unbounded array / Denial of Wallet**: User A writes a project with 500 entries in `technologies`.

## 3. Red Team Audit Matrix
| Collection | Identity Spoofing | Shadow Update | Email Spoof | PII Leak | Query Trust | Value Poisoning |
| --- | --- | --- | --- | --- | --- | --- |
| `meta/settings` | Blocked | Blocked | Blocked | N/A (no PII) | N/A (single doc) | Blocked |
| `meta/profile` | Blocked | Blocked | Blocked | Isolated to owner | N/A (single doc) | Blocked |
| `lessonProgress` | Blocked | Blocked | Blocked | N/A | Blocked (`ownerId == uid`) | Blocked |
| `notes` | Blocked | Blocked | Blocked | N/A | Blocked (`ownerId == uid`) | Blocked |
| `resources` | Blocked | Blocked | Blocked | N/A | Blocked (`ownerId == uid`) | Blocked |
| `projects` | Blocked | Blocked | Blocked | N/A | Blocked (`ownerId == uid`) | Blocked |
| `bookmarks` | Blocked | Blocked | Blocked | N/A | Blocked (`ownerId == uid`) | Blocked |
| `journal` | Blocked | Blocked | Blocked | N/A | Blocked (`ownerId == uid`) | Blocked |
| `glossary` | Blocked | Blocked | Blocked | N/A | Blocked (`ownerId == uid`) | Blocked |
| `commands` | Blocked | Blocked | Blocked | N/A | Blocked (`ownerId == uid`) | Blocked |
| `flashcards` | Blocked | Blocked | Blocked | N/A | Blocked (`ownerId == uid`) | Blocked |
| `goals` | Blocked | Blocked | Blocked | N/A | Blocked (`ownerId == uid`) | Blocked |
| `activity` | Blocked | Blocked | Blocked | N/A | Blocked (`ownerId == uid`) | Blocked |
| `customModules` | Blocked | Blocked | Blocked | N/A | Blocked (`ownerId == uid`) | Blocked |
