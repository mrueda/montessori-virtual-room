# School access without individual family accounts

> Historical future planning: the first release is a free public Montessori resource with no login, access codes, or tiers. The school prototype is not part of the active app. See [the current activity roadmap](activity-roadmap.md) for the current scope.

## Product contract

One annual school license covers unlimited family access. A family follows the school's URL or a QR encoding that URL, enters the school's shared code, and explores. Remembered access belongs to the device and school. A personalized account is optional later for favorites, individual progress, or a personal subscription; it is not a prerequisite for school-provided family access.

School staff/admin authentication is a separate concern. A family code must never authorize license administration, roster access, private reporting, code rotation, or billing management.

## Future service boundary

The obsolete static school demonstration and access adapter have been removed. There are no school codes or legacy school entry pages in the public app. These notes preserve the intended future product contract, not a supported feature.

A future school-access service should separate restoring access, redeeming a code, and forgetting a device from UI and material logic. Personal identity remains optional and distinct from a school family grant.

When a server is introduced, implement these operations through API calls:

1. Resolve public school metadata by slug and show the school welcome.
2. Submit the shared code to a server endpoint over HTTPS. Validate it against a server-side hash and check the school license status and room entitlements.
3. Issue a school-scoped session in an HttpOnly, Secure cookie. Remembered access can use a longer expiry; unremembered access should use a browser-session cookie. Never retain the raw school code in local storage or a query string.
4. Restore via a session endpoint and authorize protected content/API requests on the server. Expired/revoked licenses or code rotation must invalidate access according to a defined policy, not merely change a client flag.
5. Rate-limit code attempts and provide a school-managed rotation/recovery process. A shared code is intentionally shareable; decide acceptable redistribution and device policy without imposing individual-family accounts.
6. Authenticate school administrators independently. Stripe subscription state can grant an organization license through verified webhook processing. Family access remains unlimited under that license.
7. Offer an optional individual sign-in for personal features. Keep personal data scoped to the individual while preserving the school's organization entitlement.

No backend, payments, or real school security has been implemented in this iteration. GitHub Pages remains suitable for this public prototype; a future service can use Vercel functions or an independent API without changing the activity reducers or room definitions.
