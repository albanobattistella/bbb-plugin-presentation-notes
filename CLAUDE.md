# CLAUDE.md

This repository is a **private, proprietary BigBlueButton plugin** (or the
template that produces one). It is derived from the public
[`bbb-plugin-template`](https://github.com/bigbluebutton/bbb-plugin-template)
but must never be treated as open source. Public-template artifacts
(LGPL license, BigBlueButton community contact info, etc.) have been
intentionally stripped and replaced.

## Hard rules — never violate

1. **No `LICENSE` file at the repo root.** If one appears (e.g. via an
   upstream sync or a contributor habit), delete it immediately.
2. **`package.json` must contain `"private": true` and
   `"license": "UNLICENSED"`.** Never change `license` to LGPL, MIT,
   Apache, or any other OSI license. Never set `"private": false`.
3. **`debian/copyright` must declare `License: proprietary`** and must
   not reference LGPL-3.0+, GPL, MIT, Apache, BSD, or MPL.
4. **`README.md` must keep the private/proprietary NOTICE block at the
   top.** Do not remove it when editing the README for a specific plugin.
5. **`SECURITY.md` must not link to public BigBlueButton security
   advisories or community forums.** Internal contact only.
6. **Do not add `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`,
   `.github/FUNDING.yml`, or public-facing issue/PR templates.**
7. **Do not remove or weaken `.github/workflows/private-template-guard.yml`.**
   If it fails, fix the violation — do not edit the workflow to make
   the check pass.

## When syncing from upstream `bbb-plugin-template`

The public template will periodically gain useful changes (build config,
SDK upgrades, dependency bumps). When pulling those in:

- **Always exclude these paths from the merge** — they're intentionally
  divergent from upstream:
  - `LICENSE` (must not exist)
  - `debian/copyright`
  - `README.md`
  - `SECURITY.md`
  - `CLAUDE.md`
  - `.github/workflows/private-template-guard.yml`
- Review every changed file for re-introduced license headers, public
  community links, or references to `bigbluebutton.org` security/community
  contacts.
- Before merging, run the guard locally:
  ```bash
  bash .github/workflows/private-template-guard.yml   # not executable; for ref
  ```
  or push the sync to a branch and let CI run `private-template-guard`.
  Only merge if it passes.

## When scaffolding a new private plugin from this template

When this repo is used via GitHub's "Use this template" → create a new
private plugin:

- Update the plugin name in:
  - `package.json` (`name`)
  - `manifest.json` (whatever name field applies)
  - `webpack.config.js` (output bundle filename)
  - `debian/copyright` (`Upstream-Name`)
  - `README.md` (title and any plugin-specific text)
- Keep `"private": true` and `"license": "UNLICENSED"` in `package.json`
  exactly as-is.
- Do **not** regenerate or add a `LICENSE` file.
- Fill in the **Ownership & Internal Contact** section of the README with
  the owning team's real Slack channel, tracker link, etc.
- Replace the placeholder internal contact in `SECURITY.md`.

## What the CI guard checks

[`.github/workflows/private-template-guard.yml`](.github/workflows/private-template-guard.yml)
runs on every push to `main` and every pull request. It will fail if:

- A `LICENSE` (or `LICENSE.md`, `LICENSE.txt`) file exists.
- `package.json` is missing `"private": true` or has a `license` other than
  `"UNLICENSED"`.
- `debian/copyright` declares an OSI license, or does not declare
  `License: proprietary`.
- Any public-community file (`CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`,
  `.github/FUNDING.yml`) is present.
- The repo is reachable as a public repository on github.com (via an
  unauthenticated GET to its public URL).

If the guard fails, the message in the GitHub Actions log will name the
violation. Fix the underlying file — do not edit the workflow.
