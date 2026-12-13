# SkillSight AI — Security Rules Specification

## 1. Data Invariants
1. **Identity Ownership**: Every student-owned record (`users/{uid}`, `studentProfiles/{uid}`, `assessmentAttempts`, `challengeSubmissions`, `projects`, `skillProfiles/{uid}`, `learningRoadmaps/{uid}`, `teamOptIns/{uid}`) MUST match `request.auth.uid`.
2. **No Self-Promoted Admins**: A student MUST NOT be able to create or update their `users/{uid}` document with `role: 'admin'`, nor create a document in `admins/{uid}` unless they are already an authenticated verified admin (`isAdmin()`).
3. **PII Isolation**: `users/{uid}` and `studentProfiles/{uid}` contain emails, age groups, and academic metadata; reads are strictly restricted to `isOwner(userId) || isAdmin()`. `teamOptIns` explicitly forbids email/PII fields.
4. **Immutable Completed Records**: Once an `assessmentAttempt` is created, it cannot be modified by students. Once a `challengeSubmission` or `project` reaches `status == 'Evaluated'`, students cannot modify its score or evaluation.
5. **Server Timestamp Integrity**: `createdAt`, `submittedAt`, `completedAt`, and `updatedAt` MUST equal `request.time`.
6. **Admin Content Governance**: `assessments`, `challenges`, and `opportunities` can be read by authenticated users (`isSignedIn()`), and created/updated/deleted ONLY by `isAdmin()`.
7. **Admin Email Spoofing Guard**: Bootstrapped admin check requires `request.auth.token.email == 'narendra62636419@gmail.com' && request.auth.token.email_verified == true`.

## 2. Dirty Dozen Attack Payloads
1. **Shadow Field Injection on User**: `POST /users/{uid}` with `{ ..., isAdmin: true, extraShadow: 1 }` -> REJECTED by `hasOnly(...)`.
2. **Self-Role Escalation**: `POST /users/{uid}` with `{ ..., role: 'admin' }` by non-admin -> REJECTED by `role == 'student'`.
3. **Role Tampering on Update**: `PATCH /users/{uid}` changing `role` from `'student'` to `'admin'` -> REJECTED by `affectedKeys().hasOnly(...)` and `incoming().role == existing().role`.
4. **Cross-Student PII Read**: Student B calls `GET /users/{studentA}` -> REJECTED by `isOwner(userId) || isAdmin()`.
5. **Cross-Student List Scraping**: Student B calls `LIST /projects` without `where('studentId', '==', studentB)` -> REJECTED by `resource.data.studentId == request.auth.uid`.
6. **Spoofed Student ID on Submission**: Student A creates `projects/{id}` with `studentId: studentB` -> REJECTED by `incoming().studentId == request.auth.uid`.
7. **Terminal State Mutation**: Student updates `challengeSubmissions/{id}` when `existing().status == 'Evaluated'` -> REJECTED by terminal lock.
8. **ID Poisoning**: Document created at `projects/<1500-char-id>` -> REJECTED by `isValidId()`.
9. **Array Overflow / DoW**: `users/{uid}` with 500 interests -> REJECTED by `interests.size() <= 15`.
10. **Forged Timestamp**: `assessmentAttempts/{id}` with `completedAt: '2020-01-01'` -> REJECTED by `completedAt == request.time`.
11. **Unverified Admin Email Spoof**: User with unverified `email_verified: false` matching admin email attempts `POST /challenges/{id}` -> REJECTED by `email_verified == true`.
12. **Unauthorized Admin Record Creation**: Student creates `admins/{uid}` -> REJECTED by `allow create: if isAdmin()`.
