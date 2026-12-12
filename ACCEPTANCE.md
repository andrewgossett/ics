# Validation scope

The maintained automated suite is under `tests/`. Run `pnpm run check` and `pnpm test`; test counts change as regressions are added. A passing suite is not operational approval.

Recent application checks include actual form imports, 205 continuation/long remarks, shared 201/202 data, organization chart continuations, numbered combined packets, retained issued PDF bytes and warning acknowledgments, map popups, coverage toggles, and per-copy revision navigation. These checks used local fixtures and the operator's local test installation; private attachments are not distributed.

The desktop distribution is new. Each release must state which OS/architecture, signing status, installation, persistence, offline launch, backup/restore and update paths were actually verified. Do not infer Windows runtime validation from a cross-compiled installer. See `docs/distribution.md` for release requirements and known limitations.

## Version 0.2.0 release checks

- GitHub run [48903618428](https://github.com/andrewgossett/ics/actions/runs/48903618428): typecheck and clean public tests passed; native Apple Silicon, Intel Mac and Windows x64 jobs passed.
- Mac checks copy the application from the DMG into a temporary installation folder, then launch with isolated incident storage. Both local signing identities validate; Apple notarization and stapled-ticket validation passed for both DMGs and app bundles.
- Windows checks run the NSIS installer silently into a temporary folder, launch the installed application with isolated data, and run the uninstaller. Windows signing is not configured.
- Actual signed Mac app UI: fresh start page, autosave indicator, ICS-205 editor, warning review and rendered PDF preview verified. Existing browser incidents were not imported into or published from the test installation.
- Package content inspection confirms public NIFOG/AUXFOG and FCC snapshot included, with no local catalog bundles, incident backups, temporary files or email attachments.
- Remaining real-world checks: organization-specific Windows policies, printer drivers, upgrade from a previous desktop release, and extended offline field workflows.
