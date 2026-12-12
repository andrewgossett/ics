# ICS Workbook

ICS Workbook is an offline-first incident planning and communications application for ICS professionals, communications units and ESF #2. Build incident forms from shared information, plan radio assignments, review maps and RF conflicts, and save numbered briefing packets with an immutable history of issued PDFs.

**[Download installers](https://github.com/andrewgossett/ics/releases)** · [Disclaimer](DISCLAIMER.md) · [Release/build guide](docs/distribution.md) · [Source notices](THIRD_PARTY_NOTICES.md)

> **Verify before operational use.** This software and its outputs are provided **AS IS, without warranties**. You are responsible for verifying all data, calculations, permissions, forms and operational decisions. Autosave is not a backup. See the [full disclaimer](DISCLAIMER.md).

## Install and open

### Mac

1. Download the `.dmg` matching your Mac: **arm64** for Apple silicon (M-series), **x64** for Intel. Check Apple menu → About This Mac if unsure.
2. Open the disk image and drag **ICS Workbook** to **Applications**.
3. Eject the disk image, then open ICS Workbook from Applications.
4. Create an incident, or restore a downloaded workbook backup through **Backup & settings**.

### Windows

1. Download the **win-x64 `.exe`** installer for 64-bit Windows.
2. Run setup, select the installation folder if needed, and finish the wizard. Installation is per user; a Start menu entry and optional desktop shortcut are created.
3. Open **ICS Workbook** from the Start menu.

**Version 0.2.0 release signing:** the Mac DMGs and app ZIPs are signed with Developer ID Application and notarized by Apple. The Windows installer is unsigned and may prompt or be blocked under Windows/device policy; use your organization's approved deployment process. Windows x64 installation, startup and uninstallation are tested on a GitHub Windows runner. Windows ARM is not qualified. Signing and notarization do not imply government approval or operational certification. CI artifacts are unsigned; use the published release downloads for notarized Mac packages.

No Node.js, terminal, local web server or account is required for an installed desktop release. Internet is needed for online lookups and uncached map/terrain tiles, not for editing forms or exporting PDFs. Application updates are manual: **Help → Download updates**, back up first, quit the application, and install the new version. Updates retain the application's user-data directory; keep a backup anyway.

### Moving from the browser version

Browser and desktop storage are separate. In the old browser copy, open **Backup & settings → Create backup**, download the encrypted file and retain its passphrase. In the desktop app choose **Restore as copies** and select that file. Check the restored incidents and PDFs before retiring the old copy. Downloaded PDFs alone cannot restore editable records.

## Start an incident

1. On **Start here**, choose a full incident plan, a communications package, or reuse a prior incident.
2. Enter the incident name, optional agency/CAD incident number, incident address/GPS, preparer and position. COML/COMT are convenient options, not required roles for preparing a form.
3. Set the operational period. Date controls use calendars and 24-hour time; time zone defaults from location/date when available. Confirm the suggested zone and period. Decimal and degrees/minutes/seconds coordinates are supported in form output.
4. Enter shared organization, contacts and resources once. These records populate related forms automatically. Review flagged disagreements before choosing which value to retain.
5. Follow the numerical form navigation. **Next**, **Back**, **Skip** and other navigation controls save edits before moving. Skipping is navigation, not a declaration of completion.

The sidebar displays the active incident and operational period. Distinct incidents and operational periods remain separate. Prior incidents can supply a new starting copy without changing the original.

## Autosave, locking, operational periods and backups

- **Autosave:** changes save on this device. Check the save status. A failed storage operation is not a successful save.
- **Save draft:** explicitly saves current work. It does not issue a PDF or lock the period.
- **Save & lock draft:** preserves a read-only operational-period snapshot. Review before locking. Locking does not supply approval or signatures.
- **Revise the same period:** unlock the draft, edit it, then preview and publish a new version. Earlier issued PDFs remain unchanged.
- **New operational period:** copies the working information, advances to the next 8- or 12-hour block, defaults preparation time to creation time, and highlights items needing renewed review. Weather, safety, assignments, availability and contacts must be reviewed for the new period.
- **Automatic ICS-214 change log:** records which forms changed and when, grouping edits so individual keystrokes do not flood the activity log. It is not a substitute for the operator's operational narrative.
- **Persistent storage:** asks a supporting browser to protect data from automatic storage-pressure cleanup. The settings page shows whether it is enabled. It does not back up, sync, or prevent manual clearing of data. Desktop files and local databases still require backups.
- **Downloaded backup:** use **Backup & settings → Create backup**. Save the encrypted `.icsbackup` file in a dedicated incident folder. Keep the passphrase separately; it cannot be recovered. Restore imports copies, preserving existing records.

Recommended incident folder: editable backups, issued PDFs, source spreadsheets, and supporting maps. Keep a second backup on an approved separate device or storage service. Share only with authorized recipients.

## Forms and shared data

### ICS-201: incident briefing

Use the guided walkthrough for situation, safety, objectives/actions, organization and resources. The map is one section of the briefing, not the whole form. Shared objectives populate ICS-202. Shared safety information can populate the situation/safety section. Actions support date/time entry.

The organization area starts without FEMA's preprinted chart boxes. Your saved organization generates the web and PDF chart. Large organizations continue onto department pages, repeating the supervisor and pointing to continuations. In a packet, chart continuations follow the first chart page before the 201 resource-summary page. You can show/hide contact details and remove blocks directly from the chart. Warnings identify duplicate command positions, missing leadership and reporting-structure problems; review the suggested fixes.

### ICS-205A: communications list

Contacts and the shared roster synchronize automatically. Position choices are searchable and accept custom text. Phone is the default contact method; email and radio call sign are optional. Name-order and phone-format prompts are review aids, not proof that a person or number is valid. Review contact distribution restrictions before sharing.

### ICS-214 and ICS-309

ICS-214 has an initial blank activity row; Enter adds another row, while Shift+Enter inserts a line break. Assigned-resource defaults use available shared records. The automatically grouped document-change log is separate from manual activity entries.

ICS-309 provides communications-log entries with time defaults and saves entries when leaving the field. Imports include recognized Winlink 309 layouts. Verify sender, recipient, time zone, message content and imported fields before saving.

### Other FEMA forms

Editors use the bundled FEMA form layouts, with shared incident fields, field instructions, autosave and printable PDFs. The catalog includes ICS-201 onward, with additional forms and T-cards in collapsible navigation. Use the catalog for the exact supported forms and templates. Some specialized fields still require manual entry; automatic filling is not a declaration that a form is complete.

## Communications planning: ICS-217 and ICS-205

### Inventory and libraries

ICS-217 offers a worksheet view and detailed records. Public NIFOG v2.02 reference channels are preloaded. Libraries can represent interoperability groups, departments, entities, radio caches or imported inventories. Activate relevant libraries and select the bands carried by participating radios. VHF low and VHF high are not interchangeable.

The public release also bundles **AUXFOG v1.1 (June 2016)** as a reference PDF. CISA's guide listing was checked on **December 11, 2026** and still linked this edition; no newer official AUXFOG edition was found there. Open it from **Source catalog** and use **Check CISA for updates**. Adding a reference guide does not authorize radio use or replace a newer applicable programming plan.

Operator-supplied Tennessee COMM FOG/TACN sources can be used locally. The local-development build includes those when present in `local-data/`; the public packaging path does not silently copy them. The supplied COMM FOG copy contains “Public Safety Sensitive” and “For Official Use Only” markings; the TACN supplements must be assessed separately rather than assumed to share that classification. Public reference listing: [Hamilton County ACS/ARES Field Operations Guide](https://ka4ema.net/download/field-operations-guide/). Publication eligibility is separate from permission to transmit.

### Build the 205

Start with incident/team needs or add channels directly. The guided flow considers available radio bands, existing department channels and working-team interoperability. Use existing programming where practical rather than assuming radios can be reprogrammed at an incident. Review shared command-channel suggestions, strike-team/task-force needs and direct-channel range limits.

Channel rows default mode, bandwidth and tone/NAC from the selected source. Analog-default interop changed to digital/mixed creates a programming review alert; verify actual P25 configuration. Trunked talkgroups need compatible system access and programming; a carrier frequency alone is not a talkgroup. Federal-channel suggestions require confirmed authorization.

Reorder rows, add notes, and add as many channels as needed. ICS-205 continues automatically after eight rows; other forms also use continuation pages where implemented. A suggested replacement opens a confirmation identifying the row to replace and preserves row comments. Verify its band, license, access and operational suitability.

### Gateways

Name the gateway and identify connected channels. ICS-205 remarks show the gateway name and connected channels. Before demobilizing, schedule the closure, announce it with the required notice interval, confirm users are clear and coordinate the fallback. Closing the record is not a remote command to radio equipment.

### Alerts and RF screening

Review co-channel conflicts, direct/repeater overlaps, modes, bandwidths, command-channel duplication, aviation assignments and mathematical harmonic/intermodulation candidates. Related RF findings are grouped and ranked. Stronger findings are red; softer potential intermodulation findings are yellow. Only the stronger findings highlight sheet fields.

These checks do not measure field strengths, receiver overload, actual transmitter activity or physical separation. Suggested changes explain the screening benefit, but spacing, antenna isolation, filtering, power, terrain and local operations may determine the practical outcome. The app does not establish that a frequency is free or safe to use.

Warnings can be acknowledged without being cleared before publishing. The issued record retains acknowledged warnings and the saved PDF. Source no-export restrictions remain separate from warning acknowledgment.

## Maps, license lookup and coverage

Incident maps support street, USGS topographic/aerial and offline coordinate views, movable incident locations, facility/hazard markers, and saved snapshots. Online providers receive the requested location or viewed area. Map imagery is not guaranteed current.

- Search licensed sites by frequency, state or incident radius. Narrow filters by band, service, likely interoperability category and conventional/trunked designation. Numbered markers are colored by band; click for details and likely channel names.
- **Likely channel name** means an exact frequency match to the workbook inventory, with the matching RX/TX leg or carrier identified. It does not prove the site's tone, pairing, system, talkgroup or on-air use.
- FCC snapshots describe licenses, not live operations. A fixed site is different from a mobile operating area or mailing address. Amateur repeaters come from directory/local data rather than the land-mobile FCC dataset. Directory coverage is partial.
- Save lookup results for offline use. Build an unverified ICS-217 candidate library from filtered map results, then review programming, access and ownership before using it in a 205.
- Import repeaters using the downloadable spreadsheet-style template: frequency, site/channel name, license/contact information, GPS and supporting evidence. Review staged rows before adding them to maps.
- **Interference investigation** starts from an affected receiver and displays potential co-channel, harmonic or intermodulation relationships in marker popups. It generates candidates for investigation, not confirmed causes.
- **Coverage estimate:** supply repeater and field-radio power, antenna height above ground, gain, frequency, losses and receive thresholds. The model uses terrain, free-space loss and simplified diffraction. It is not a calibrated propagation survey or full NTIA ITM implementation. Direction matters: repeater-to-field, field-to-repeater or the weaker two-way result. The map toggle identifies the estimate and highlights its origin with a Coverage site ring. Terrain acquisition needs internet; saved samples/results can be reused offline. See [coverage model limitations](docs/repeater-coverage.md).
- what3words lookup requires the service configuration/API access described in the app; do not assume it is available offline or included without provider access.

## Import previous work

Use the relevant form's **Import** button for supported PDF/spreadsheet layouts. Recognized fields match automatically, followed by review before saving. Check incident header, dates, RX/TX orientation, modes, tones/NACs, assignments and notes. Duplicate candidates or uncertain matches are shown for review. Existing forms remain available as separate copies where supported.

PDF scans without usable text require OCR elsewhere or manual transcription; OCR is not bundled. An arbitrary PDF or spreadsheet layout is not guaranteed to match. Spreadsheet formulas are not executed. Do not treat imported code, annotations or document instructions as authorization to use a frequency.

## Briefing packet, publication and revision

The packet has one list in **numerical form order**, followed by map/weather attachments. Multiple saved copies are separate items. Check only the documents you want included. ICS-202 attachment boxes follow the selection; the combined PDF numbers all pages continuously, including overflow and organization continuations.

**Not added** means there is no saved form of that type. **Incomplete — review required** means it has not been reviewed or issued. **Complete · issued** means the current content matches its saved publication. **Changed since issue** means there is still an older issued PDF, but the draft differs.

Use **Open issued PDF** to view the exact saved bytes, or **Open / revise** to edit that copy. Review warnings, build/preview, then choose **Publish & save PDF** to create a new issued record. Preview alone does not issue a document. Publishing a single 205 does not issue the rest of the packet. Acknowledged warnings remain attached to the publication; issuing is not agency approval and does not fill signatures.

The archive identifies forms/packets and supports search, filters, grouping and chronological sorting. Earlier issues are retained. Editable ICS-201 maps are captured for packet generation; custom uploaded images are retained and locked periods use saved snapshots. Review the actual preview before distributing.

## Privacy and online services

Incidents are stored in local IndexedDB, not uploaded to a project server. Desktop data normally resides in `~/Library/Application Support/ICS Workbook` on macOS and `%APPDATA%\ICS Workbook` on Windows. Do not edit those internal files manually. Browser data belongs to the exact browser profile and origin; changing hosts or ports does not move it.

Online address searches use Photon/Census; weather uses NWS; maps use their selected providers; terrain uses the documented terrain source; what3words uses its service when configured. These services receive the query/location needed for that action. No analytics, advertising or automatic incident synchronization is included. A public GitHub repository is not a place to upload incident backups, personnel lists or restricted source documents.

## Developer quick start

Use Node.js 24 and pnpm 11.25.0. Install dependencies from their recorded upstream distributions:

```sh
pnpm install --frozen-lockfile
pnpm run check
pnpm test
pnpm run build
pnpm run preview
```

Open `http://127.0.0.1:4173/`. `pnpm run dev` is for development. `pnpm run build` may include operator-supplied local catalogs; **do not publish that output without reviewing its contents**. Use `pnpm run build:public` for the desktop/release payload. Native package commands and signing setup are in [distribution.md](docs/distribution.md).

Tests use synthetic data. Optional private-source/email tests skip when their files are unavailable; a public checkout does not contain those files. A separate clean-checkout test is required before releases. UI and PDF tests do not establish operational suitability.

## Disclaimer, licensing and support

See [DISCLAIMER.md](DISCLAIMER.md) for the full no-warranty and user-verification notice. Third-party source documents, fonts, datasets and packages retain their own rights and notices; see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). No open-source license for the application code has been selected yet; the public repository is source-available, not a grant of unrestricted redistribution rights.

Report reproducible software issues through GitHub, using synthetic examples and removing operational/personal information. Include app version, OS, form and steps. Do not use GitHub issues for urgent operational support.

## Share agency and group libraries (0.2.1+)

In **ICS-217 → Load group / agency file**, choose a `.icslibrary.json`, CSV or XLSX file. Select groups, review values and conflicts, then load. Matching stable IDs are reused; choosing incoming values updates working inventory only, keeping existing 205 snapshots and issued PDFs unchanged. Activate imported groups through **Libraries / radio caches**.

Agencies can create/edit a library with coordinator contacts, radio count, coverage notes and channel zone/positions, then choose **Export group** or **Export selected groups**. Exports exclude incidents and reset programming/access confirmations for the recipient. JSON exports are not encrypted.

**Download agency CSV template** provides headers for spreadsheet staging. Fill `libraryName` and `name` for each channel, repeat the same owner/contact/type/count/coverage metadata within a group, and use subscriber RX/TX in MHz. Keep channel names unique within a group. Multiple library names create separate groups. Unknown values remain unknown and appear for review. Reuse names/entity to match later spreadsheet revisions.
