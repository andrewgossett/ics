#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
ics_profile="${1:-ics-notary}"
ics_version="$(node -p "require('./package.json').version")"
for ics_arch in arm64 x64; do
  ics_dmg="release/ICS-Workbook-${ics_version}-mac-${ics_arch}.dmg"
  ics_app_dir=mac
  if [[ "$ics_arch" == arm64 ]]; then ics_app_dir=mac-arm64; fi
  ics_app="release/${ics_app_dir}/ICS Workbook.app"
  codesign --verify --deep --strict "$ics_app"
  xcrun notarytool submit "$ics_dmg" --keychain-profile "$ics_profile" --wait
  xcrun stapler staple "$ics_dmg"
  xcrun stapler validate "$ics_dmg"
  xcrun stapler staple "$ics_app"
  spctl --assess --type execute --verbose "$ics_app"
  # Include the app's stapled ticket in the ZIP as well.
  ditto -c -k --sequesterRsrc --keepParent "$ics_app" "release/ICS-Workbook-${ics_version}-mac-${ics_arch}.zip"
done
node scripts/release-checksums.mjs
