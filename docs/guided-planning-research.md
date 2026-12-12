# Guided 205 planning: evidence and implementation decisions

Research date: December 9, 2026. The application stores concise original summaries with source links in `src/planning-guidance.ts`, so help remains available offline. Full online courses and videos are not bundled. The wizard is a planning aid, not FEMA training credit or an automatic authorization system.

## Primary sources reviewed

- [FEMA IS-700.b course text and embedded transcripts](https://emilms.fema.gov/_is0700b/groups/203.html): Resource Management transcript, Integrated Communications, and Communications and Information Management. Supports inventorying resources, identifying needs, involving stakeholders, and using common plans and plain language.
- [FEMA IS-703.b student manual](https://training.fema.gov/emiweb/is/is703b/studentmanual/is0703%20sm.pdf): glossary definitions for strike teams and task forces, including leadership and common communications.
- [FEMA IS-951 course text](https://emilms.fema.gov/is_0951/groups/89.html): simplex/repeater operation and coverage factors. Also reviewed its [interoperability-channel lesson](https://emilms.fema.gov/is_0951/groups/34.html). DHS-specific programming requirements are not generalized to all agencies.
- [Official ICS-205 instructions](https://training.fema.gov/emiweb/is/icsresource/assets/ics%20forms/ics%20form%20205,%20incident%20radio%20communications%20plan%20(v3.1).pdf): operational-period assignments, COML preparation, IAP distribution, ICS-204 relationship, subscriber programming orientation.
- [CISA SAFECOM Operational Guide for the Interoperability Continuum](https://www.cisa.gov/sites/default/files/publications/Operational%20Guide%20for%20the%20Interoperability%20Continuum.pdf): technology options, maximizing existing resources, shared systems/channels, caches, and gateway constraints.
- [CISA TICP template](https://www.cisa.gov/sites/default/files/publications/TICP_Template_2013_0.pdf): inventory resource ownership, procedures, and deployable assets. A local TICP remains the source of local rules.
- [CISA/DOJ Technology Guide](https://www.cisa.gov/sites/default/files/publications/Technology_Guide_for_Communications_Interoperability%2B2006.pdf), Chapter 10: performance and coverage testing.

## Product choices, not claimed FEMA mandates

- Prefer an agency's existing programmed and authorized radio paths. Prefer working interoperability paths for mixed teams. Incident type changes prompts; it does not grant access to a service or prescribe a frequency.
- Avoid incident-time reprogramming as the first option. CISA supports making effective use of existing resources, but this prioritization is a product choice requested by the operator, not a categorical prohibition in FEMA doctrine.
- Suggest a common command path for participating leaders. More than one Command row produces an advisory, not an artificial universal rule.
- A library is a homogeneous radio programming/access profile. Split heterogeneous fleets into separate libraries. A cache can replace a whole net's radios; mixed allocation and gateway engineering are not automatically inferred.
- Activation means available to the planner. It does not mark every library channel as an active transmitter.
- Programming/access confirmation is explicit per member, pinned to inventory revision. Changing a revision requires reconfirmation. Exact technical settings, including system/talkgroup and tones, must match; equal frequency alone is insufficient.
- Libraries with unknown programming/access can be explored but are not ready recommendations. Catalog acceptance is distinct from confirmation that incident participants possess compatible, permitted radios.

## Search and checks

A bounded beam search processes the most constrained needs first, considers up to eight ready paths per need, and keeps four intermediate combinations. It ranks blocking conflicts before review findings and then suitability preferences. This is not exhaustive optimization. A direct/repeater overlap is never resolved merely by changing tone.

Selected assignments and existing 205 rows are screened together using the existing RF engine, including active external/protected receivers. More than 32 modeled transmitters is redirected to manual planning to keep interactive search bounded. At most 12 needs are supported per planning round. Incomplete RF data remain review findings. No physical-location estimates or automatic RF coverage predictions are introduced.

Cache allocations sum radios needed across simultaneous nets. This is conservative: a multi-net radio reuse model and reservation across separate incidents are not implemented. Missing matches, depleted caches, impaired infrastructure, and calling-channel misuse remain explicit gaps.

Apply adds a draft only. It blocks unresolved readiness gaps and blocking RF conflicts, requires a written radio-check plan and fallback through the UI, retains other review findings, and leaves normal issue controls intact. An existing identical Command path is reused with added assignment text. Other original rows remain intact.

## Direct-channel range

No numeric mileage guarantee is derived from frequency. The UI explains terrain/building/antenna and handheld limitations, prompts two-way tests at work locations, and suggests existing repeaters/systems or a staffed relay when reach is insufficient. HF requires different propagation assessment; VHF/UHF line-of-sight guidance is explicitly scoped. Licensed-site lookup is not proof of operation or coverage. Repeater presence, access, infrastructure condition, and actual operating area need confirmation.

## Validation

Automated tests cover common programming, stale revisions, unavailable access, differing tones, calling-channel handling, cache over-allocation, existing-command reuse, direct/repeater conflict rejection, impaired infrastructure, and encrypted backup/restore reference mapping. Browser walkthroughs use a separate local origin and test-only incident data.
