# Building and distributing ICS Workbook

## Outputs

- Mac: Apple silicon (`arm64`) and Intel (`x64`) DMG installers and ZIP app bundles.
- Windows: x64 NSIS setup executable, per-user installation with an optional shortcut and selectable folder.
- Both: local `ics://workbook` origin, isolated/sandboxed renderer, no Node access in web content, no general IPC filesystem interface, no external listening server, no automatic updates.

`desktop/main.cjs` serves packaged assets through Electron's custom protocol. The fixed Census geocoder endpoint is the only local API proxy. External websites open in the system browser. Local PDF blob previews remain in sandboxed windows. Desktop updates use bundled files directly instead of a stale browser service worker. IndexedDB remains under the stable application identity/user-data directory.

## Local build

```sh
pnpm install --frozen-lockfile
pnpm run check
pnpm test
pnpm run build:public
pnpm exec electron-builder --config desktop/builder.cjs --mac --arm64
# On a Windows host:
pnpm exec electron-builder --config desktop/builder.cjs --win --x64
```

Use a Mac to create Mac installers. Use a Windows runner for Windows installer validation. `release/` contains generated packages. Test each platform before claiming support; generating an EXE on a Mac is not Windows runtime testing.

The public build reads only `public/`, application code and optionally `local-data/fcc-index/`. It does not copy local Tennessee guides/catalogs, incident exports, email attachments or backups. Ordinary `build` remains a private/local development build and can copy local catalogs. Never upload its `dist/` blindly.

The GitHub Actions workflow builds on macOS and Windows and uploads artifacts. Tagging `v*` also creates a **draft prerelease**, not a claimed signed production release. Inspect outputs and signing status before publishing. A failed job is not a completed package. CI omits the optional FCC snapshot unless its separately published data asset is available. Local imported repeaters and saved lookup records remain usable without that snapshot.

## Public FCC snapshot

To reproduce the installed index, download the FCC archive referenced in `local-data/fcc-index/manifest.json`, save it as `local-data/l_LMpriv.zip`, and run the FCC index scripts. Rebuilds reflect the downloaded archive, not current on-air activity. For release reproducibility, publish the reviewed index as a separate GitHub release asset (`fcc-index.zip`) with a SHA-256 checksum and retrieval/source date. The release workflow uses the pinned `fcc-data-2026-12-09` data-release tag and verifies its checksum before including it. Never include personal incident lookups or private spreadsheets in that asset.

## Signing and notarization

The default configuration deliberately produces **unsigned/unnotarized preview builds**. Do not describe them as verified-publisher installers. Do not tell users to disable Gatekeeper, SmartScreen or other security controls.

For a production Mac release, provide an appropriate Developer ID Application certificate through the release operator's secure credential store, enable hardened runtime, select that signing identity and notarize with Apple. Verify with `codesign --verify --deep --strict` and `spctl --assess`; staple and validate the notarization ticket. Consult https://www.electron.build/docs/features/code-signing/ . Never commit certificate files, passwords, API keys or provisioning credentials.

For Windows, configure an organization-controlled code-signing certificate/service and verify Authenticode on the installer and application executables. Signing does not instantly guarantee SmartScreen reputation. The production release should state the signing identity and platforms actually exercised.

## Release checklist

1. Download an encrypted backup from the working app. Keep private production data outside the release staging tree.
2. Run typecheck, public-clean-checkout tests and targeted regression tests. Verify installed startup, local persistence, backup/restore, imports, a multipage 205, both 201 chart pages, and combined packet PDF numbering.
3. Build the public payload. Inspect build-info and package contents for accidental local catalogs/backups. Confirm sources and dataset dates.
4. Build each target on its native runner. Test installation, reopen after edits, offline launch, update over the previous version and uninstall behavior. Preserve user data unless the user explicitly chooses to remove it.
5. Sign/notarize when credentials are available; otherwise label preview artifacts accurately. Generate SHA-256 checksums and release notes.
6. Upload the installers, checksums and documented source commit to the release. Publish only after reviewing the draft. Never silently replace an already-issued version's artifacts.

## Known deployment limitations

No automatic app update service; download/install updates manually. No cloud sync or central account. Browser-to-desktop migration requires an encrypted export/restore. Initial offline functionality must be tested on the target device. External tiles, terrain and lookups need internet or previously saved data. Unsigned packages may be blocked by device policy. No warranty or operational certification is supplied.

## Local Mac signing and notarization

Use the Developer ID Application identity installed in Keychain; an Apple Distribution certificate is for App Store distribution. Set `ICS_MAC_SIGN_IDENTITY` to the identity's name without the `Developer ID Application:` prefix. This enables hardened runtime.

```sh
ICS_MAC_SIGN_IDENTITY='Your Name (TEAMID)' pnpm exec electron-builder --config desktop/builder.cjs --mac --arm64 --x64
# One-time interactive setup; do not put the password in the command or repository:
xcrun notarytool store-credentials ics-notary --team-id YOUR_TEAM_ID
# After both signed builds exist:
bash scripts/notarize-mac.sh ics-notary
```

The notarization script submits each DMG, waits for Apple's result, staples and validates tickets, assesses the app, rebuilds ZIPs with stapled app tickets, and refreshes SHA-256 files. An Apple ID app-specific password or supported App Store Connect credentials must already be saved in the named Keychain profile. Certificate signing alone does not authorize notarization. Never publish a build as notarized unless submission and assessment pass.
