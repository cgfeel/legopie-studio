# Legopie Studio architecture

## Product shape

Legopie Studio is a media generation studio with three deployable forms:

| Form                                    | Purpose                              | Account model      | Storage                       |
| --------------------------------------- | ------------------------------------ | ------------------ | ----------------------------- |
| Local client (`npx`)                    | Single-user local studio             | None               | SQLite + local files          |
| Shared gateway (`apps/server`, planned) | Provider gateway for several clients | Gateway keys       | Server-local database/storage |
| Web client (`apps/web`, planned)        | Hosted multi-user studio             | Email registration | Supabase + object storage     |

The local client can call official providers directly. It can also add the shared gateway
as another provider. The web client can use the gateway and, in a later paid phase, allow
registered users to add their own provider keys.

## Runtime boundaries

```text
apps/client    Next.js UI + CLI launcher (the packaged npx app)
apps/server    Headless media gateway, deployed on Dokploy (planned)
apps/web       Next.js web client + Vercel runtime (planned)
apps/miniapp   Future thin client (planned)

packages/core       Domain contracts: models, jobs, usage, cost
packages/providers  Direct AI SDK providers and gateway provider adapter
packages/ui         Shared shadcn/Tailwind components, styles, and hooks
packages/eslint-config     Shared ESLint flat configs
packages/typescript-config Shared TypeScript presets
```

The provider registry is the central abstraction. A provider entry can be a direct
vendor provider or the shared gateway; both resolve to the same model/job interface.
The model id is `{provider}/{model}`, so the provider part is also the source label. A
gateway provider must use its own provider name rather than reusing a direct vendor's
identifier.

## UI and tooling

The UI layer is a shared shadcn/Tailwind package (`packages/ui`), consumed as source by
apps through `transpilePackages`. The shadcn baseline lives in `packages/ui/src/components` and
is managed through the shadcn CLI; Legopie-specific compositions live in
`packages/ui/src/web`. The app imports the shared stylesheet from the root layout.
Component stories run in Storybook (`.storybook/` + `src/stories/`).

The Next client uses Turbopack for dev and production builds. `@legopie/core` and
`@legopie/providers` also expose source through their package exports, so the client can
compile them directly; their `dist` builds remain available for other Node consumers.

ESLint and Prettier replace Biome. The shared ESLint flat configs and TypeScript presets
are workspace packages, while the tool binaries and versions live at the workspace root.
Turborepo (`turbo.json`) orchestrates build, lint, typecheck, test, dev, and Storybook
across the workspace.
TypeScript 7 provides the native compiler (`typescript7`, `tsc`); the TypeScript 6 API
compatibility package remains installed as `typescript` for tools that still require the
compiler API, notably `typescript-eslint`.

## Provider and key model

- Direct provider: the user's own official key, for example an Alibaba Model Studio key.
- Gateway provider: a gateway key issued by the shared server. The server owns the
  upstream provider credentials behind that key.
- Gateway keys are client credentials, distinct from provider keys. Planned behavior
  follows the Magpie model: named keys, model allowlists, quotas, usage records, and
  revocation.
- The browser never receives provider keys. The web runtime holds server-side credentials
  and enforces its own user authorization.
- The shared gateway will be a TypeScript service (Hono/Node) on Dokploy. It uses the
  same provider contracts as the local client. A Go rewrite is not planned because the
  provider adapters and accounting are TypeScript/AI SDK based.

A single provider connection can cover multiple models, for example one Alibaba key covers
Qwen-Image and Wan video. The catalog maps models to providers; it does not require one
key per model.

## Configuration center

The in-app configuration center is the source of truth for user-facing configuration:

- provider connections (Alibaba key and region, later ByteDance/Kling keys);
- gateway connections (URL and gateway key);
- enabled models and default selections;
- local storage and media preferences.

For the local client these settings are persisted in the SQLite database under
`LEGOPIE_DATA_DIR`; provider credentials are encrypted at rest. The local database is
read directly on the next start. `.env` is not a provider-configuration mechanism: it
carries only process bootstrap values such as host, port, profile, and data directory.
The encryption key for the local credential store is generated locally when the store
is initialized (with restrictive permissions), rather than being supplied as a user
provider key. Cloud deployments will use their own secret management and database.

The configuration center is not implemented yet; it is the next slice after the current
launcher scaffold.

## Job execution

Generation is always a server-side job, never a promise left running after an HTTP
response:

```text
client -> create job -> persist queued
worker/workflow -> claim job -> provider submit -> poll -> download -> complete
client -> poll job -> fetch local media
```

The local client will use an in-process local worker with a concurrency pool. Multiple
video jobs do not require one OS process per job. The server will use the same job
contracts and a worker/queue. On Vercel, long-running work belongs in Vercel Workflows or
a worker service, not in a request handler.

## Media

- Default local file storage for the local client.
- S3-compatible object storage is configurable for the local client and required for
  cloud deployments.
- Provider result URLs expire; successful results must be mirrored immediately.
- Reference media that a provider must fetch needs a publicly reachable URL. Local-only
  mode cannot satisfy every reference-video feature; S3 or another public store is the
  intended answer.
- Storage adapters will expose local and S3 implementations; database records hold the
  storage driver, object key, and media metadata.

## Cost and usage

The studio records provider usage and estimated cost per job. This is an audit trail, not
a billing system. Official provider consoles remain authoritative. Alibaba video billing
is based on input and output video seconds and the output resolution; image usage comes
from the provider response. The gateway will record usage against the gateway key.

## Web and gateway policy

- Phase one web users can use the shared gateway when it is enabled for the deployment.
- A registered user's own provider key option is displayed as disabled and is intended to
  become a paid feature later.
- The web runtime owns Supabase users, history, and user-level quotas. The gateway sees
  the web deployment as a client and enforces its own gateway-key quota.
- Supabase Auth can be used for the cloud user system; local mode does not depend on
  Supabase and currently has no account system.

## Model decisions so far

- First image model: `alibaba/qwen-image-3.0`.
- First video model: `alibaba/wan3.0-video-prime`.
- `@ai-sdk/alibaba` currently exposes video but not image models. Qwen-Image therefore
  uses a small custom AI SDK image-model adapter in `packages/providers`; existing Wan
  video goes through the official Alibaba provider.
- The gateway provider and additional providers (Seedance, Kling, etc.) are planned.
  They will use per-provider credentials and capability entries; `@ai-sdk/alibaba` is not
  used for non-Alibaba vendors.

## Implementation status

Implemented:

- pnpm workspace, TypeScript 7, ESLint, Prettier, Vitest
- shared UI package with shadcn baseline components and Tailwind v4
- shared ESLint and TypeScript configuration packages
- `@legopie/core` contracts and model-id helpers
- `@legopie/studio` launchable client shell and standalone npm payload preparation
  (including first-run runtime extraction)
- direct Alibaba provider setup with mocked Qwen-Image request tests
- initial model catalog entries

Next:

1. Local SQLite configuration center with encrypted provider-key storage, plus the job
   store and worker.
2. Direct image/video submission through the local runtime.
3. Pending docs verification for exact Wan 3.0 Video Prime capabilities.
4. Shared gateway server and gateway provider.
5. Hosted web client, Supabase auth, and cloud storage.
6. Flat, cross-platform runtime packaging; the current runtime keeps pnpm symlinks and
   has only been exercised on macOS.
