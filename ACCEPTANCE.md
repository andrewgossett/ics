# Validation scope

The maintained automated suite is under `tests/`. Run `pnpm run check` and `pnpm test`; test counts change as regressions are added. A passing suite is not operational approval.

Recent application checks include actual form imports, 205 continuation/long remarks, shared 201/202 data, organization chart continuations, numbered combined packets, retained issued PDF bytes and warning acknowledgments, map popups, coverage toggles, and per-copy revision navigation. These checks used local fixtures and the operator's local test installation; private attachments are not distributed.

The desktop distribution is new. Each release must state which OS/architecture, signing status, installation, persistence, offline launch, backup/restore and update paths were actually verified. Do not infer Windows runtime validation from a cross-compiled installer. See `docs/distribution.md` for release requirements and known limitations.
