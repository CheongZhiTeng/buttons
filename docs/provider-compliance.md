# Myinstants provider review

**Decision on 2026-12-28 — remote discovery, playback, favourites and public release are blocked.**

The cloud network rejected the HTTPS CONNECT request for both official pages with HTTP 403. This leaves the current terms, API availability and application approval unknown.

- [Terms of Use](https://www.myinstants.com/en/terms_of_use.html)
- [API Terms of Service](https://www.myinstants.com/es/api_terms_of_service.html)

## Conditions for integration

1. Allow the official documentation host www.myinstants.com in the cloud environment or obtain the current official text. Record the revision, exact clauses, review date, developer contact, registration process and applicable approval evidence here.
2. Confirm permission for a third-party soundboard, playback of each sound, uploader attribution, source links, local ID retention, lookup of saved IDs, and the rules for displaying the official logo and “Powered by Myinstants”. Preserve the independent-project disclosure.
3. Document official endpoints, authentication, request limits, CORS, response fields, permitted caching, playback methods, safe-content controls and any fees. Reject unreviewed or unsafe results. Keep unsupported rankings, categories and recent feeds hidden. If safe discovery or local references are unavailable, keep the release blocked.
4. Implement only approved operations behind SoundProvider. Validate metadata, host allowlists and HTTPS URLs before returning any media descriptor. Use fresh in-memory lookups within quotas. Apply the documented pagination and rate limits, including Retry-After. Never scrape, mirror, bulk fetch or index the catalogue.
5. Use direct browser access when authorised. If credentials are required, obtain approval for a restricted Worker with server-side secrets, fixed upstream operations and rate limits. Review the product scope separately if only an iframe is allowed. Keep the disabled adapter until verified.
6. Update CSP, provider wiring and build guard together. Replace the disabled-state release test with checks for the authorised implementation. Verify real search, safe playback, attribution, cancellation, volume, ID resolution and storage on an approved origin before enabling deployment. Keep the synthetic data confined to development.

The production build contains no Myinstants endpoints, logo or media. It sends no requests to a provider. No approval has been recorded.
