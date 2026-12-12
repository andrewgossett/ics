# Third-party sources and notices

- FEMA ICS forms: https://training.fema.gov/emiweb/is/icsresource/icsforms/ — official form masters retained under `public/fema-forms` and `public/templates`. No FEMA endorsement is implied.
- CISA NIFOG v2.02: bundled guide, extracted reference tables and provenance under `public/catalogs`. A reference channel is not permission to operate.
- CISA AUXFOG v1.1, June 2016: official PDF, 156 pages, with metadata/checksum in `public/catalogs/auxfog-source.json`. CISA's guide listing was checked December 11, 2026 and still points to this edition: https://www.cisa.gov/resources-tools/resources/field-operations-guides . Publisher seals appear only within the original source document, not as application branding.
- Noto Sans: SIL Open Font License, included at `public/fonts/OFL.txt`.
- FCC ULS: optional public land-mobile snapshot, with retrieval date, original archive hash, scope and source URL in its manifest. Public license records are not live transmitter activity. Snapshot data is distributed separately from source code because of size.
- Amateur site directory: `src/data/amateur-sites.json` retains source URLs and dates per record. It is partial directory information, not a live survey. Respect source terms and verify with owners.
- Map tiles: OpenStreetMap contributors and USGS/USDA as labeled in the map. Terrain: the documented Mapzen/AWS Terrarium dataset. Network requests remain subject to provider availability and terms.
- Electron, electron-builder, pdf-lib, PDF.js, SheetJS, tz-lookup, fontkit, Vite and other dependencies retain their package licenses. Packaged Electron distributions include Chromium/Electron license notices. SheetJS is pinned to the official distribution URL in package.json.

The application disclaimer does not replace third-party terms. Operator-supplied Tennessee COMM FOG and TACN source material is kept outside public build output unless separately reviewed for public redistribution. Do not equate the app's distribution metadata with a legal determination of a document's status.
