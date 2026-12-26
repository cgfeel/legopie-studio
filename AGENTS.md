# Repository guidelines

Read `docs/architecture.md` before changing service boundaries, provider contracts, or
storage behavior.

## Commands

Use Node 24 (see `.nvmrc`) and pnpm 11.22.0. Turborepo (`turbo.json`) orchestrates the
workspace tasks. Shared build tools live at the workspace root: `tsup`, Vitest, ESLint,
Prettier, and the TypeScript compilers. Do not duplicate them in workspace packages
unless a package is being made independently publishable.

TypeScript 7 is installed side by side with the TypeScript 6 compiler API because
`typescript-eslint` still requires that API:

- `typescript7` is the native TypeScript 7 compiler and provides the `tsc` binary.
- `typescript` resolves to `@typescript/typescript6`, so ESLint and other tools can
  import the compiler API without changing the `tsc` version.

- `pnpm install`
- `pnpm dev` — Next/Turbopack development server for `apps/client`
- `pnpm typecheck`
- `pnpm test`
- `pnpm lint` — ESLint across workspace packages
- `pnpm storybook` — Storybook for `@legopie/ui` on port 6006
- `pnpm storybook:build` — static Storybook build
- `pnpm format` / `pnpm format:check` — Prettier with the Tailwind and tailwind-variants plugins
- `pnpm build` — builds workspace packages, then the client standalone payload
- `node apps/client/bin/legopie.js web` — run the built local client

Use `pnpm --filter <package> ...` for a single package.

## UI architecture

- `packages/ui` is the shared shadcn/Tailwind v4 component package. The Next client and
  future apps consume it through `@legopie/ui/components/*`, `@legopie/ui/lib/utils`, and
  `@legopie/ui/web/*`. Storybook lives in `packages/ui/.storybook` and stories live in
  `packages/ui/src/stories`.
- `@legopie/core` and `@legopie/providers` export TypeScript source so Next/Turbopack can
  consume them directly. Their build scripts still emit `dist` for declarations and
  non-Turbopack Node consumers. `pnpm dev` therefore does not require a prior package
  build.
- `packages/ui/src/components/` is the shadcn baseline. Add or regenerate components with
  the shadcn CLI; do not hand-edit that directory. Do not copy component files from other
  projects. Use `pnpm --filter @legopie/ui exec shadcn add <component>`.
- Legopie-specific compositions, extensions, and business-facing wrappers belong in
  `packages/ui/src/web/`. Use `cn` from `src/lib/utils.ts` for class merging and `tv`
  from `tailwind-variants` for variant recipes.
- Follow the component conventions carried over from the reference project: use a named
  `interface` for props; use `FC<PropsWithChildren<...>>` when the component takes
  children; reference-type prop defaults belong in module constants, not in parameter
  defaults; do not put comments inside `tv()` class arrays. Keep new code compliant; do
  not rewrite existing code just to conform.
- The Tailwind entry is `packages/ui/src/styles/globals.css`, imported by the client root
  layout. The baseline component directory is excluded from Prettier so generated
  shadcn output stays stable; custom UI code is formatted with the tailwind-variants
  Prettier plugin.

## Core rules

- No self-hosted model inference. All generation uses official provider APIs.
- Use the Vercel AI SDK for direct provider adapters. Do not bypass it for a provider
  that the SDK supports.
- Model ids are `{provider}/{model}`. A gateway provider needs its own provider name; do
  not add a second `connectionId` dimension to model ids.
- Provider keys and gateway keys are different credentials. Never send either to a
  browser. Both are managed through the configuration center; the local configuration
  center persists them encrypted in local SQLite. Do not add provider keys, gateway
  URLs, model selections, or other user-facing configuration to `.env`.
- `.env` is only for process-level bootstrap (host, port, data directory, profile). The
  database under the data directory is the local source of truth.
- `@ai-sdk/alibaba` currently has no image model factory. `packages/providers` contains
  the custom Qwen-Image adapter; keep that adapter isolated and tested.
- Local media defaults to the filesystem. Cloud targets require S3-compatible storage.
- The shared gateway is TypeScript/Node (Hono) on Dokploy. Do not introduce a Go
  implementation without an explicit product decision.

## Working with models

The first supported ids are:

- `alibaba/qwen-image-3.0`
- `alibaba/wan3.0-video-prime`

Capability entries in `packages/providers/src/catalog.ts` are provisional until the
provider documentation has been checked against the parameters actually sent. Keep
per-model parameter differences in the catalog rather than branching UI code.

## Secrets and tests

Never commit API keys, gateway keys, `.env` files, SQLite files, generated media, or
browser test artifacts. Provider tests must use fake fetch implementations; never make
real billed API calls in unit tests.
