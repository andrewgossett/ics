# Interoperability mode audit

Source records and source PDFs remain unchanged. Analog defaults are applied to editable inventory and draft snapshots. Existing digital codes are retained separately. Selecting D or M is allowed directly and creates a Programming finding in Alerts review; there is no P25 checkbox. Explicit mode selections survive reload.

## nifog-v2.02
Analog defaults with digital-mode review: 126; native digital records retained: 139; records with saved digital NACs: 6.

## tn-commfog-v2.2
Analog defaults with digital-mode review: 233; native digital records retained: 160; records with saved digital NACs: 109.

NIFOG: analog conventional tables pp.28–31,34–36,38–44,59,63; p.53 allows analog or digital and defaults to analog. Native P25 federal LE, 700 MHz interoperability and deployable trunking remain digital. TN: conventional interop tables pp.7–28,53,55 use analog by default; p.13 P25 and pp.64–65 trunked talkgroups remain digital. D in a channel-name suffix denotes direct operation, not digital modulation. DCS tone codes such as D205/D631 remain analog squelch codes.

TN combined CTCSS/NAC values are split, preserving each side; national overlap uses NIFOG analog defaults. No P25 NAC is invented when absent. Local authorization and actual radio programming still require review. Locked and issued records are not rewritten.