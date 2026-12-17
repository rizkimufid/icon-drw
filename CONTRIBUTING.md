# Contributing to Icon Draw Search

Thank you for helping improve **Icon Draw Search**!

## Development Setup

1. Ensure you are using **Node.js 24 LTS** (see [`.node-version`](./.node-version)) and **pnpm 10**:
   ```sh
   pnpm install --frozen-lockfile
   ```
2. Generate the local icon dataset and shape index (gitignored by design):
   ```sh
   pnpm icons:import
   pnpm icons:index
   pnpm icons:verify
   ```
3. Run the dev server:
   ```sh
   pnpm dev
   ```

## Engineering Guidelines

- **Follow project architecture**: Read [`AGENTS.md`](./AGENTS.md) and [`docs/tech-stack-and-conventions.md`](./docs/tech-stack-and-conventions.md) for folder boundaries (`shared/` vs `features/` vs `core/shape/`) and strict TypeScript rules (no `any`, no non-null assertions `!`).
- **Protect MVP privacy guarantees**: Never upload user drawings, add third-party tracking/analytics, or trigger runtime requests to external services without explicit user navigation (`rel="noopener noreferrer"` + `referrerpolicy="no-referrer"`).
- **Respect icon licenses**: Only use icon sources with verified open-source licenses and preserve upstream attribution/XML notices.
- **Document scope changes**: Propose and record significant scope or UX changes in [`docs/additional-requirements.md`](./docs/additional-requirements.md).

## Quality Checks Before Opening a PR

All pull requests must pass:

```sh
pnpm format:check
pnpm lint
pnpm check
pnpm test
pnpm build
pnpm build:verify
```

## Pull Request Checklist

- Explain **what** changed and **why**.
- Include test coverage for new logic or UI behavior.
- Confirm UI text, accessibility labels, and error states are in clear English.
- Keep `src/lib/data/` and `static/icons/` out of commits.
