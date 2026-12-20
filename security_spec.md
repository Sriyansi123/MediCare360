# MediCare360 Security Specification

## 1. Data Invariants
1. Every personal healthcare document resides strictly under `/users/{uid}/<subcollection>/{docId}` and carries `ownerId == uid`.
2. Only the authenticated, verified owner (`request.auth.uid == uid` and `request.auth.token.email_verified == true` for writes) may read or write records under their UID.
3. Unauthenticated users can never read, list, create, update, or delete any document in Firestore.
4. `ownerId` and `createdAt` are immutable after creation; `createdAt` and `updatedAt` must equal server `request.time`.
5. No unknown/shadow fields are accepted (`hasAll` + `hasOnly` on create; `affectedKeys().hasOnly(...)` on update).
6. Every string has an explicit `.size()` bound; every array (`tests`, `symptoms`) is bounded in size and checks its first element's type; every document ID matches `^[a-zA-Z0-9_\-]+$`.
7. Completed or cancelled appointments cannot be mutated further (terminal state locking).

## 2. The "Dirty Dozen" Attack Payloads (All Must Return `PERMISSION_DENIED`)
1. **Cross-user read**: User B runs `get` on `/users/{userA}/labReports/report1`.
2. **Cross-user list**: User B runs `list` on `/users/{userA}/cycles`.
3. **Spoofed ownerId on create**: User A creates `/users/{userA}/symptoms/s1` with `ownerId: userB`.
4. **Shadow field on create**: User A creates `/users/{userA}/notes/n1` with extra field `isAdmin: true`.
5. **Unverified email write**: Signed-in user with `email_verified: false` creates `/users/{uid}/medicines/m1`.
6. **Spoofed createdAt timestamp**: User A creates `/users/{userA}/checkins/c1` with client-supplied past `createdAt`.
7. **Immutable ownerId hijack on update**: User A updates `/users/{userA}/appointments/a1` changing `ownerId`.
8. **Shadow field on update**: User A updates `/users/{userA}/profile/main` adding `verifiedDoctor: true`.
9. **Terminal state bypass**: User A updates an appointment already marked `status: 'completed'` back to `'upcoming'`.
10. **Oversized ID poisoning**: User A writes to `/users/{userA}/notes/<150-char-id>`.
11. **Oversized string DoW**: User A creates `/users/{userA}/labReports/r1` with `summary` of length 5000.
12. **Unbounded array poisoning**: User A creates `/users/{userA}/symptoms/s2` with 20 symptom entries (> 15).
