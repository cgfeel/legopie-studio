# Legopie Studio

A local-first studio for image and video generation. Bring your own provider keys, or
connect a shared gateway; the studio and its media stay on your machine.

> Foundation build: this repository currently contains the npx-runnable client shell,
> shared domain contracts, and the first direct provider adapters. The gateway server,
> hosted web client, media pipeline, and job worker are not implemented yet.

## Current slice

- **pnpm monorepo** with shared TypeScript packages.
- **`@legopie/studio`** — a Next.js client packaged behind the `legopie web` command.
- **`@legopie/core`** — provider, model, job, usage, and cost contracts.
- **`@legopie/providers`** — AI SDK provider setup for:
  - `alibaba/qwen-image-3.0` (custom AI SDK image model adapter)
  - `alibaba/wan3.0-video-prime` (AI SDK Alibaba video provider)

The npx payload is self-contained: it carries a prebuilt Next standalone app and runs
without the workspace. The npm package is not published yet; the intended command is:

```bash
npx @legopie/studio@latest web
```

`pnpm build` prepares `apps/client/dist/publish`. That directory is the publishable
package: its runtime is a single nested tarball, extracted once into
`~/.legopie/runtime/<version>` on first run. This avoids npm omitting `node_modules`
from the outer tarball. The runtime is currently validated on macOS/Linux-style
filesystems; Windows release hardening needs a flat runtime without symlinks.

## Requirements

- Node.js **22 or later**
- pnpm **11.22.0** (pinned through `packageManager`)

Production builds target Node.js 26 LTS (Vercel / CI). Node 24 and Node 26 official
macOS binaries require macOS 13.5 or later; Node 22 remains supported for local
development on older macOS versions.

## Quick start

```bash
pnpm install
pnpm build
node apps/client/bin/legopie.js web
```

Open <http://127.0.0.1:3000>. Useful flags:

```bash
node apps/client/bin/legopie.js web --port 3210 --host 127.0.0.1 --no-open
```

For UI development:

```bash
pnpm build
pnpm --filter @legopie/studio dev
```

To inspect the actual tarball npx will receive:

```bash
npm pack apps/client/dist/publish
```

## Tests

```bash
pnpm --filter @legopie/core test
pnpm --filter @legopie/providers test
pnpm typecheck
```

## Model ids

Models use Magpie's `{provider}/{model}` convention. The provider is part of the id, so
a direct provider and a gateway can expose the same upstream model under different
names. The planned gateway is itself a provider, and `packages/providers` only holds
direct providers for now.

## Boundaries

- No local model inference. Every generation goes through an official provider API.
- Provider keys are supplied by the user. The local client has no account system.
- The shared gateway is optional and will be a separate TypeScript service using
  gateway keys. The web client will remain a separate multi-user deployment.
- Media defaults to local storage; an S3-compatible bucket will be configurable for
  migrations and for cloud deployments.
- Generation costs are recorded per task; the studio does not provide a wallet or
  charge users.

See [docs/architecture.md](docs/architecture.md) for the service boundaries and the
longer-term decisions. `AGENTS.md` contains the working rules for automated
contributors.
