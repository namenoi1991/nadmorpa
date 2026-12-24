# Security Specification — สมุดนัดหมอ (Multi-Patient Family Medical Notebook)

## 1. Data Invariants
1. **Authentication & Guest Share-Link Scoping**:
   - Unauthenticated users cannot read or write any collection.
   - Creating/editing/deleting patient profiles (`/patients/{patientId}`), creating/deleting invites (`/patientInvites/{shareCode}`), creating `owner` member roles, and Google Calendar sync require verified Google accounts (`request.auth.token.email_verified == true`).
   - Family guests joining via an exact-match LINE invite link (`/?join=<shareCode>`) use Firebase Anonymous Auth (`isSignedIn()`), can only join as `role == 'member'` for that specific patient, and can view/upload appointments, slips, medications, hospitals, and caregivers strictly within that invited patient (`isPatientMember(patientId)`). They CANNOT create, modify, or delete patient profiles.
2. **Strict Patient Ownership (`ownerUid`)**:
   - Only `existing().ownerUid == request.auth.uid` can update or permanently delete `/patients/{patientId}` or delete `/patientInvites/{shareCode}`.
   - Users who joined via share code (`role == 'member'`) are strictly forbidden from deleting or modifying `/patients/{patientId}` or `/patientInvites/{shareCode}`.
3. **Appointment Collaboration**:
   - Active members of `/patients/{patientId}/members/{request.auth.uid}` (both `owner` and `member`) can view, create, edit, and delete `/patients/{patientId}/appointments/{appointmentId}` and `/slips/primary`.
4. **Safe Self-Removal ("นำออกจากหน้าจอของฉัน")**:
   - A joined member (`role == 'member'`) can delete their own `/patients/{patientId}/members/{request.auth.uid}` and `/users/{request.auth.uid}/patientSettings/{patientId}` without affecting `/patients/{patientId}`, its appointments, or `/patientInvites/{shareCode}`.
5. **Per-User Nickname Isolation**:
   - `/users/{userId}/patientSettings/{patientId}` is strictly private to `request.auth.uid == userId`. User A's nickname (`พ่อ`, `ป๊า`, `คุณตา`) can never be read or overwritten by User B.
6. **Strict Schema, Immutability, & Server Timestamps**:
   - Every write enforces exact keys (`hasAll` + `hasOnly`), string `.size()` limits, `companions.hasOnly(['kochai', 'kotit', 'name'])`, immutable `ownerUid`/`createdBy`/`createdAt`, and `request.time` timestamp validation.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Access**: Unauthenticated read on `/patients/pat_1/appointments` -> `PERMISSION_DENIED`.
2. **Joined Member Attempting to Delete Patient Profile**: `member_uid` deleting `/patients/pat_1` -> `PERMISSION_DENIED`.
3. **Joined Member Attempting to Delete Share Code**: `member_uid` deleting `/patientInvites/ABC12345` -> `PERMISSION_DENIED`.
4. **Joined Member Attempting to Hijack `ownerUid`**: `member_uid` updating `/patients/pat_1` -> `PERMISSION_DENIED`.
5. **Cross-User Nickname Tampering**: `user_b` reading or writing `/users/user_a/patientSettings/pat_1` -> `PERMISSION_DENIED`.
6. **Self-Assigned Owner Escalation**: Non-owner creating `/patients/pat_1/members/{uid}` with `role: 'owner'` -> `PERMISSION_DENIED`.
7. **Outsider Appointment Read/Write**: Non-member querying `/patients/pat_1/appointments` -> `PERMISSION_DENIED`.
8. **Shadow Field Injection**: Creating an appointment with ghost key `isAdmin: true` -> `PERMISSION_DENIED`.
9. **Identity Spoofing**: Creating an appointment with `createdBy: 'other_uid'` -> `PERMISSION_DENIED`.
10. **Client Timestamp Forgery**: Creating patient or appointment with `createdAt != request.time` -> `PERMISSION_DENIED`.
11. **Array Poisoning**: Submitting `companions: ['kochai', 'hacker']` -> `PERMISSION_DENIED`.
12. **Oversize Slip / Invalid Prefix**: Uploading a `dataUrl > 400000` chars or non-image prefix -> `PERMISSION_DENIED`.
