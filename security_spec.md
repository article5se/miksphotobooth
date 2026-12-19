# Security Specification — Little Moments Photo Booth

## Data Invariants
1. Raw Gmail addresses live only in `/users/{userId}` and are readable/writable exclusively by `request.auth.uid == userId`.
2. `/emailDirectory/{emailHash}` stores only SHA-256 hashed keys (`^[a-f0-9]{64}$`) mapping to `{ uid, displayName, photoURL, updatedAt }`. Listing is forbidden to block email scraping.
3. `/pairSessions/{sessionId}` always contains exactly two distinct users (`memberUids.size() == 2`, `memberUids[0] == hostUid`, `memberUids[1] == guestUid`).
4. Only session members can read or mutate a session, and ended sessions (`status == 'ended'`) are permanently immutable.
5. Frames in `/pairSessions/{sessionId}/frames/{frameId}` require active parent membership, immutable creation, `authorUid == request.auth.uid`, and `imageData.size() <= 160000`.
6. Every write requires `request.auth.token.email_verified == true` and strict server timestamps (`request.time`).

## Dirty Dozen Adversarial Payloads
1. **Unverified email spoofing**: Create `/users/u1` with `email_verified: false` -> DENIED.
2. **Email directory scraping**: `list /emailDirectory` -> DENIED.
3. **Directory hijack**: Update `/emailDirectory/{otherHash}` with attacker `uid` -> DENIED.
4. **Shadow field on user profile**: Create `/users/u1` with extra `isAdmin: true` -> DENIED.
5. **Cross-user PII read**: `get /users/u2` as `u1` -> DENIED.
6. **Blanket session list**: `list /pairSessions` without `array-contains` own `uid` -> DENIED.
7. **Self-pairing**: Create `/pairSessions/s1` with `hostUid == guestUid` -> DENIED.
8. **Orphaned invite**: Create `/pairSessions/s1` with non-existent `guestUid` -> DENIED.
9. **Host auto-accept**: Host updates `status: 'invited' -> 'active'` -> DENIED (only guest can accept).
10. **Terminal state reopen**: Update session from `status: 'ended'` back to `'active'` -> DENIED.
11. **Oversized frame payload**: Create frame with `imageData.size() > 160000` -> DENIED.
12. **Impersonated frame author**: Create frame as `guest` with `authorUid == hostUid` -> DENIED.
