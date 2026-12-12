New in 0.2.1: direct group-library JSON imports/exports, selected-group review, matching-ID conflict choices, and agency CSV/XLSX staging with coordinator/contact, radio count, coverage notes and channel positions. Existing incident forms are preserved.

ICS Workbook 0.2.1 preview for ICS professionals and communications units.

Includes shared incident data, FEMA form editors, ICS-205/205A/214/217/309 workflows, numbered briefing packets, retained issued PDFs and warnings, maps and frequency matches, terrain-based coverage estimates, imports, and encrypted backup/restore. Public NIFOG v2.02 and AUXFOG v1.1 are included. See README for features, dataset scope, and installation instructions.

Mac installers and app ZIPs are Developer ID signed and Apple-notarized; tickets are stapled. Windows x64 is unsigned and may be blocked or warned about by OS/device policy. No government endorsement, operational approval or warranties are supplied. Independently verify all data and outputs. Download backups before upgrading or moving devices.

Mac: choose arm64 for Apple silicon or x64 for Intel, open the DMG, and drag the application to Applications. Windows: run the win-x64 EXE setup. No Node.js or local server is needed.

Validation: the clean-checkout automated tests passed, both Mac architectures passed DMG-copy startup checks, and Windows x64 passed silent installation, startup and uninstallation on its native runner. Direct Tennessee group import and agency CSV staging were tested through the app, including automatic field mapping and persistence after reload. Public package contents were checked to exclude local incidents, backups and local Tennessee bundles. Successful startup checks are not full field validation. No automatic updates or cloud sync are included.
