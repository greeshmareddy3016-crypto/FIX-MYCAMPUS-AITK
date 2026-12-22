# Safe Bootstrap Helpers

Fix My Campus intentionally omits any hardcoded admin seed script, static password, or embedded service-account JSON.

To grant the first administrator role safely on project `fix-mycampus-aits` / database `(default)`:

1. Create and sign in with your real account via Firebase Authentication.
2. Copy the account's UID from `/profile` or Firebase Console → Authentication.
3. In Firestore Console, create document `userRoles/<YOUR_UID>`:

```json
{
  "role": "admin",
  "approved": true,
  "approvedBy": "console-bootstrap",
  "createdAt": "<SERVER_TIMESTAMP>",
  "updatedAt": "<SERVER_TIMESTAMP>"
}
```

4. Sign out and sign back in to refresh role access.
