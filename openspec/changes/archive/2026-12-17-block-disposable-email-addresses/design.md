## Context

Accounts are created by registration (password or passkey), by administrators, and by
OIDC sign-in. Addresses change through the own account settings and through
administrators. Instance settings live in the table `instance_settings`.

## Decisions

- **Bundled list plus daily refresh.** The list from
  github.com/disposable-email-domains/disposable-email-domains (CC0, about 12,000 domains)
  is part of the jar, so the check works offline from the first start. A scheduled job
  fetches the list from its source a minute after the start and then every 24 hours and
  replaces the one in memory; a failed or suspicious download (not 200, over 4 MB, under
  1,000 entries) keeps the old list. Each server instance fetches its own copy.
  `scripts/update-disposable-email-domains.sh` refreshes the bundled file for a release.
- **Own domains in the instance settings.** Added and allowed domains are stored as text,
  one domain per line, under `blocked_email_domains` and `allowed_email_domains`, at most
  1,000 each. They are normalized (lower case, no leading `@` or `*.`).
- **Most specific wins.** The domain of an address is checked from the full domain up to
  its parents; the first entry that matches decides. An allowed domain thus also allows its
  subdomains, and an allowed subdomain of a blocked domain stays allowed.
- **Only new addresses.** The check runs where an address is set: registration,
  invitation, an administrator's edit and the own address change. A change of letter case
  only is not a new address. Sign-in, and accounts created through OIDC, are not checked:
  the provider vouches for the person.

## Risks

- The upstream list may contain a domain that people really use; administrators allow it.
- The daily fetch reaches out to GitHub. Instances without internet access keep the
  bundled list; setting the source to an empty value switches the fetch off.
