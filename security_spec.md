# Verve&Co Firestore Security Specification

## Phase 0 — Security Invariants

1. **Public lead & slot-request capture without exposure**: Unauthenticated prospects may `create` documents in `/inquiries/{inquiryId}` and `/bookingRequests/{bookingId}` only with exact schema keys, enum values, length/format bounds, server timestamps (`request.time`), initial statuses (`new` / `requested`), and empty admin fields.
2. **Strict PII isolation**: Inquiries, meeting slot requests, and Gmail follow-up records are never readable, listable, updatable, or deletable by anonymous visitors or non-admin signed-in accounts.
3. **Verified founder-only access**: `isAdmin()` requires `request.auth != null && request.auth.token.email_verified == true` and either `verve.n.co.ke@gmail.com` or an entry in `/admins/{request.auth.uid}`.
4. **Immutable submission fields on update**: Admin updates on `/inquiries` may only modify `status`, `internalNotes`, `followUpDate`, `calendarEventId`, and `updatedAt`. Admin updates on `/bookingRequests` may only modify `status`, `calendarEventId`, and `updatedAt`.
5. **Founder-owned follow-up records**: `/followUps/{followUpId}` requires `isAdmin()` for all reads/writes, enforces `ownerUid == request.auth.uid` on create, and restricts updates to `dueDate`, `status`, `note`, and `updatedAt`.
6. **No privilege escalation & default deny**: `/admins/{uid}` is writable only by the verified primary founder. All other paths are denied.

## Phase 1 — Schema Alignment Check

- Client validation in `website/firebase-contact.js` and `website/workspace.js` mirrors `firebase-blueprint.json` and `firestore.rules` verbatim.

## Phase 2 — Adversarial Test Matrix

1. Anonymous `get`/`list` on `/inquiries`, `/bookingRequests`, or `/followUps` → **DENY**.
2. Anonymous `create` on `/bookingRequests` with `status: 'confirmed'` or invalid slot → **DENY**.
3. Anonymous `create` on `/inquiries` with pre-set `followUpDate` or `calendarEventId` → **DENY**.
4. Anonymous or non-admin `create` on `/followUps` → **DENY**.
5. Admin `update` modifying prospect `emailOrPhone`, `preferredDate`, or `createdAt` → **DENY**.
6. Admin `update` setting `followUpDate` to malformed string (e.g. `"tomorrow"`) → **DENY**.
7. Unverified account claiming primary founder email → **DENY**.
8. Non-primary user writing `/admins/{uid}` → **DENY**.
