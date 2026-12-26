# Repository guidelines

Read `docs/architecture.md` before changing service boundaries, provider contracts, or
storage behavior.

## Commands

Use Node 24 (see `.nvmrc`), pnpm 11.22.0, and the workspace-root TypeScript 7 toolchain. Shared build tools (tsup, TypeScript, Vitest, Biome) live at the root; do not duplicate them in workspace packages unless a package is being made independently publishable.

- `pnpm install`
- `pnpm typecheck`
- `pnpm test`
- `pnpm build` — builds workspace packages, then the client standalone payload
- `node apps/client/bin/legopie.js web` — run the built local client

Use `pnpm --filter <package> ...` for a single package.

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
