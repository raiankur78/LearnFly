# LearnFly Security Specification (Payload-First Security TDD)

## 1. Data Invariants
1. **User Profile Ownership & PII Isolation**: A user document `/users/{userId}` contains PII (`email`). Only the authenticated verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true`) may read, create, or update their profile. `uid` and `createdAt` are immutable after creation.
2. **Master Gate Relational Integrity**: Subcollections `/users/{userId}/topics/{topicId}`, `/users/{userId}/assessments/{assessmentId}`, and `/users/{userId}/assistantThreads/{threadId}` require the parent `/users/{userId}` document to exist (`exists(...)`), and `ownerId` must equal both `userId` and `request.auth.uid`.
3. **Immutable History**: `/users/{userId}/assessments/{assessmentId}` records are immutable audit logs of completed skill assessments (`allow update: if false`).
4. **Bounded Payloads & Strict Schemas**: Every string has `.size()` bounds, every array has `.size() <= MAX` bounds with type checks, all path IDs match `^[a-zA-Z0-9_\-]+$`, and all timestamps must equal `request.time`.
5. **No Blanket List Reads**: `allow list` rules explicitly enforce `request.auth.uid == userId && resource.data.ownerId == request.auth.uid`.

## 2. The "Dirty Dozen" Attack Payloads (All Must Fail with PERMISSION_DENIED)
1. **Identity Spoofing on Profile Create**: Creating `/users/userA` while authenticated as `userB`.
2. **Shadow Field Injection on Profile**: Creating `/users/userA` with an unexpected `isAdmin: true` field.
3. **Unverified Email Write**: Creating or updating a profile when `request.auth.token.email_verified == false`.
4. **Cross-User PII Read**: Reading `/users/userA` while authenticated as `userB`.
5. **Blanket Collection List Attempt**: Listing `/users/userA/topics` while authenticated as `userB`.
6. **OwnerId Tampering on Topic Create**: Creating `/users/userA/topics/py` with `ownerId: "userB"`.
7. **ID Poisoning**: Creating `/users/userA/topics/invalid$id!` with disallowed characters or >128 chars.
8. **Timestamp Forgery**: Creating a topic with a client-forged `createdAt` timestamp instead of `request.time`.
9. **Immutable Field Mutation**: Updating `/users/userA/topics/py` to change `ownerId`, `initialSkillLevel`, or `createdAt`.
10. **Array Exhaustion Attack**: Updating `roadmapModules` or `completedResourceIds` with >50 elements or non-string entries.
11. **Assessment History Tampering**: Attempting to `update` an existing document in `/users/userA/assessments/{assessmentId}`.
12. **Orphaned Subcollection Write**: Creating a topic under `/users/userA/topics/py` when `/users/userA` does not exist.
