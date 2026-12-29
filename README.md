# Legopie Studio

A local-first studio for image and video generation. Bring your own provider keys, or
connect a shared gateway; the studio and its media stay on your machine.

> Foundation build: this repository currently contains the npx-runnable client shell,
> shared domain contracts, and the first direct provider adapters. The gateway server,
> hosted site, media pipeline, and job worker are not implemented yet.

## Current slice

- **pnpm + Turborepo monorepo** with shared TypeScript packages.
- **`@legopie/studio`** — the `legopie` launcher and npx packaging in `apps/cli`. For now
  it packages and starts the Next.js standalone build from `apps/site`.
- **`@legopie/site`** — the Next.js app in `apps/site`, intended to become the hosted
  site; the local client will be rebuilt as `apps/web` (architecture pending).
- **`@legopie/core`** — provider, model, job, usage, and cost contracts.
- **`@legopie/providers`** — AI SDK provider setup for:
  - `alibaba/qwen-image-3.0` (custom AI SDK image model adapter)
  - `alibaba/wan3.0-video-prime` (AI SDK Alibaba video provider)
- **`@legopie/ui`** — shared shadcn/Tailwind component package for the local client and
  future apps.
- **`@legopie/eslint-config`** and **`@legopie/typescript-config`** — shared lint and
  TypeScript configuration packages.

The npx payload is self-contained: it carries a prebuilt Next standalone app and runs
without the workspace. The npm package is not published yet; the intended command is:

```bash
npx @legopie/studio@latest web
```

`pnpm build` prepares `apps/cli/dist/publish`. That directory is the publishable
package: its runtime is a single nested tarball, extracted once into
`~/.legopie/runtime/<version>` on first run. This avoids npm omitting `node_modules`
from the outer tarball. The runtime is currently validated on macOS/Linux-style
filesystems; Windows release hardening needs a flat runtime without symlinks.

## Requirements

- Node.js **24 or later**
- pnpm **11.22.0** (pinned through `packageManager`)
- TypeScript **7** for typechecking; package declarations are emitted by `tsc`, while
  `tsup` bundles JavaScript
- ESLint **9** and Prettier **3** for linting and formatting

TypeScript 7 is the root default and provides the native `tsc` binary.
`packages/eslint-config` keeps a package-local `typescript` dependency on 6.x because its
rules and `typescript-eslint` import the package by that name and still require the
legacy compiler API. TypeScript 6 is not installed as a root dependency.

Node.js 24 LTS is the current target for local development, CI, and Vercel. Use the
version in `.nvmrc` (`nvm use`) when switching between projects.

## Runtime bootstrap vs configuration center

`.env` only holds process-level bootstrap values for the launcher. Provider keys,
gateway connections, enabled models, and other user-facing settings belong to the
in-app configuration center and are stored in the local SQLite database under
`LEGOPIE_DATA_DIR`. They are not read from environment variables.

Optional launcher overrides are documented in `.env.example`; you do not need to
create `.env` for a normal local start.

```bash
cp .env.example .env  # optional
```

Never commit `.env`.

## Quick start

```bash
pnpm install
pnpm build
node apps/cli/bin/legopie.js web
```

Open <http://127.0.0.1:3000>. Useful flags:

```bash
node apps/cli/bin/legopie.js web --port 3210 --host 127.0.0.1 --no-open
```

For UI development:

```bash
pnpm dev
```

This starts `apps/site` with Next.js Turbopack. The app imports workspace
packages from source, so `apps/site` development does not require building
`@legopie/core` or `@legopie/providers` first. Turborepo (`turbo.json`) orchestrates
the build, lint, typecheck, test, dev, and Storybook tasks.

Components are previewed in Storybook:

```bash
pnpm storybook
```

Storybook runs at <http://localhost:6006>. To verify the static Storybook build:

```bash
pnpm storybook:build
```

To inspect the actual tarball npx will receive:

```bash
npm pack apps/cli/dist/publish
```

Next.js dev and production builds are run with Turbopack explicitly. The
npx/`legopie web` command still starts the prebuilt standalone output, so it
continues to require `pnpm build`.

## Checks

```bash
pnpm lint
pnpm format:check
pnpm typecheck
pnpm test
```

## Model ids

Models use Magpie's `{provider}/{model}` convention. The provider is part of the id, so
a direct provider and a gateway can expose the same upstream model under different
names. The planned gateway is itself a provider, and `packages/providers` only holds
direct providers for now.

## Boundaries

- No local model inference. Every generation goes through an official provider API.
- Provider keys are supplied by the user through the configuration center and stored
  encrypted in the local database. The local client has no account system.
- The shared gateway is optional and will be a separate TypeScript service using
  gateway keys. The hosted site will remain a separate multi-user deployment.
- Media defaults to local storage; an S3-compatible bucket will be configurable for
  migrations and for cloud deployments.
- Generation costs are recorded per task; the studio does not provide a wallet or
  charge users.

UI components live in the shared [packages/ui](packages/ui) package. Add shadcn
baseline components through the CLI; put Legopie-specific compositions under
`packages/ui/src/web/`. See [AGENTS.md](AGENTS.md) for the component ownership rules.

See [docs/architecture.md](docs/architecture.md) for the service boundaries and the
longer-term decisions. `AGENTS.md` contains the working rules for automated
contributors.
