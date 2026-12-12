# COMM Unit resource review — December 10, 2026

The user-supplied “Additional Resources for the COMM Unit_2-8-2019.docx” identifies itself as revised October 5, 2018 and explicitly calls the list an exchange of resources, not an endorsement. Its vendor prices, equipment examples and old URLs should not become current product recommendations without rechecking.

## Applied to ICS Workbook

- Gateway / console-patch connections belong to incident assignments, not to a fabricated frequency. Keep each endpoint’s mode and subscriber RX/TX intact. Record owning agency, responsible operator/contact, site/equipment, fallback, and operational notes.
- Use an activation / closure procedure, not a delete-only action. A planned connection can be cancelled only as never activated. Active connections require advance announcement and user release before normal closure; urgent disconnection has a reasoned exception. Keep history and create activity/communication log entries only for operator-recorded actions.
- CISA’s TICP template, printed pages 16–17 (PDF pages 24–25), describes all-leg activation announcements, monitoring, confirming no remaining users, notifying dispatcher / COMT, announcing deactivation before disconnecting, and returning users to home channels. It does not prescribe a universal notice duration. The app’s adjustable 15-minute default is an implementation choice to be set against local SOPs.
- Record field-test, power, backhaul and encryption considerations. A gateway cannot be assumed to extend portable coverage, preserve encryption end to end, remove RF conflicts, or confer authorization.

## Useful next improvements from the resource list

1. A PACE worksheet with owner, activation trigger, coverage checks and dependencies for each communications path.
2. Cache/equipment accountability and return tracking, linked to ICS-211/219/221 and gateway demobilization.
3. Coverage-test observations with location, antenna / power configuration, test time and operator; separate observations from predictions.
4. A curated offline resource shelf with edition, verified date and source owner, prioritizing agency SOPs, SAFECOM, NPSTC, FEMA and manufacturer operating manuals over an unreviewed vendor-link directory.
5. Integration exports for Winlink/FLmsg and CAD, following a documented mapping and user review, without transmitting automatically.

## Sources checked

- CISA TICP template: https://www.cisa.gov/sites/default/files/publications/TICP_Template_2013_0.pdf
- NPSTC interoperability best practices: https://npstc.org/radioInteropBP.jsp (recommendations, not universal requirements)
- C-AT ICRI operating FAQs: https://www.c-at.com/frequently-asked-questions/ (gateway handling does not create or exchange cryptographic keys)
- FEMA position-title guidance: https://training.fema.gov/emiweb/is/icsresource/assets/ics_training_reference_guide.pdf

## 8CALL90 bandwidth evidence

- Bundled CISA NIFOG v2.02, printed p.59 / PDF p.66: 851.0125 mobile RX, 806.0125 mobile TX; recommended 14K0F3E, 4.0 kHz NPSPAC analog FM; regional conditions may differ. Printed p.65 distinguishes 14K0F3E NPSPAC and 16K0F3E wide analog FM.
- FCC ULS complete private land-mobile download, file creation December 6, 2026; downloaded December 9. SHA256: 4f6aa05951fecedc241cdee72917615d4aeddced67897329083db1a80efde2dd. Source https://data.fcc.gov/download/pub/uls/complete/l_LMpriv.zip . EM.dat has WPMI908 (Tennessee / TEMA, license 1173343) 16K0F3E rows for 806.0125 and 851.0125 MHz; WPNW260 also has 16K0F3E rows. These are license authorizations, not evidence of live configuration. Digital emissions also present on some license records do not override the analog interoperability operating requirement.
- Current 47 CFR 90.617(a)(1): mobile / portable mutual-aid channels use analog FM. https://www.ecfr.gov/current/title-47/section-90.617
- Live FCC ULS detail page was inaccessible during this check. License link: https://wireless2.fcc.gov/UlsApp/UlsSearch/license.jsp?licKey=1173343

W is retained as the form’s coarse N/W category, with the NPSPAC emission and caveat shown on hover. Do not infer an actual 25 kHz emission from that label. RF screening uses the numeric source-backed bandwidth separately. No local license is treated as blanket operational permission.
