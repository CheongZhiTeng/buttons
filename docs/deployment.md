# Release and recovery

Target https://button.endfield.link on GitHub Pages for CheongZhiTeng/buttons. The current build blocks deployment until the [provider review](provider-compliance.md) is complete. A manual dispatch alone cannot enable this revision.

1. Complete provider integration, test an approved real source, check platform terms and confirm release permission. Verify repository Actions permissions and SHA pins. Run the full browser matrix and physical-device checks. Confirm production data and credentials are absent from test fixtures and bundles.
2. Inspect existing DNS, Cloudflare rules and domain ownership. Check for conflicts at button.endfield.link. Verify ownership using GitHub's exact TXT challenge where needed. Preserve the apex and Orbit. Stop on conflicting records.
3. Enable Pages with GitHub Actions as its source. Restrict the github-pages environment to main and configure release review. Set the custom domain to button.endfield.link before pointing DNS at Pages. The Actions publishing method manages this through settings.
4. After approval and successful pre-release checks, set the repository variable MYINSTANTS_APPROVED to true. Manually dispatch Release Project Buttons on main. Its checks run before the gated build and deploy. Only the deploy job receives pages and id-token write permissions.
5. Configure a Cloudflare CNAME named button targeting cheongzhiteng.github.io with DNS only and automatic TTL. Check CNAME resolution and Pages certificate status. When the certificate is valid, enable Enforce HTTPS.
6. Verify DNS, redirects, TLS, asset loads, Discover and Favourites refreshes and real approved playback. Run the smoke test with Playwright Chromium installed. Review attribution, console errors, CSP and CORS, then verify cross-tab favourites on the real origin.

```sh
dig button.endfield.link CNAME +short
curl -I http://button.endfield.link
curl -I https://button.endfield.link
npm run test:smoke:production
```

Tag the verified commit and record the deployment URL and workflow run. To roll back, revert the faulty changes through a reviewed main commit restoring the last authorised version, rerun checks, dispatch the release and repeat smoke tests. Preserve compatible local storage keys. If access is withdrawn, disable upstream access, revoke secrets and withdraw the integration. Remove the relevant DNS mapping before releasing a Pages domain binding.

References include [GitHub Pages custom domains](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site) and [Cloudflare proxy status](https://developers.cloudflare.com/dns/proxy-status/).
