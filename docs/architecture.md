# Legopie Studio architecture

## Product shape

Legopie Studio is a media generation studio with three deployable forms:

| Form                                            | Purpose                              | Account model      | Storage                       |
| ----------------------------------------------- | ------------------------------------ | ------------------ | ----------------------------- |
| Local studio (`apps/web` + `apps/cli`, planned) | Single-user local studio             | None               | SQLite + local files          |
| Shared gateway (`apps/server`, planned)         | Provider gateway for several clients | Gateway keys       | Server-local database/storage |
| Hosted site (`apps/site`, planned)              | Hosted multi-user studio             | Email registration | Supabase + object storage     |

The local client can call official providers directly. It can also add the shared gateway
as another provider. The hosted site can use the gateway and, in a later paid phase, allow
registered users to add their own provider keys.

The local studio is exposed through both the web UI and a CLI. Both are clients of one
local runtime, so work initiated in either is visible and trackable in the other.

## Runtime boundaries

```text
apps/site      Next.js hosted-site app (currently still the runtime the npx shell serves)
apps/web       Local studio SPA (Vite) for the local runtime (planned)
apps/cli       `legopie` CLI and npx launcher; local runtime client (launcher scaffold exists)
apps/electron  Desktop shell over the same SPA and runtime (planned)
apps/server    Headless media gateway, deployed on Dokploy (planned)
apps/mini      Future thin client (planned)

packages/core       Domain contracts: models, jobs, usage, cost
packages/providers  Direct AI SDK providers and gateway provider adapter
packages/ui         Shared shadcn/Tailwind components, styles, and hooks
packages/api        HTTP/SSE contracts and typed client shared by all clients (planned)
packages/runtime    Local runtime: HTTP app, configuration, jobs/worker, SQLite adapter (planned)
packages/eslint-config     Shared ESLint flat configs
packages/typescript-config Shared TypeScript presets
```

## Transitional state

The npx launcher now lives in `apps/cli`, which owns the `@legopie/studio` package name,
`bin/legopie.js`, and the standalone publish preparation. It still packages and starts
the Next.js standalone build of `apps/site` so the npx flow keeps working before the
local runtime and SPA exist. `apps/site` is the hosted-site app and its package is
`@legopie/site`; its build no longer owns the launcher or the publish payload. This is
temporary.

TODO once `apps/web` and `packages/runtime` exist:

- [x] Move `bin/legopie.js` and the standalone publish preparation to `apps/cli`, which
      owns the `legopie` command and the npx package assembly; publish the npx package as
      `@legopie/studio`.
- [x] Rename the `apps/site` package to `@legopie/site`, and remove the `bin`, `files`,
      and publish payload fields it no longer needs.
- [ ] Rework `apps/cli` so it packages `apps/web`'s SPA build and `packages/runtime`
      instead of `apps/site`'s Next standalone output, and so `legopie web` starts or
      attaches to the local runtime instead of spawning a Next server. Update
      `scripts/prepare-publish.mjs` (currently cross-app against `apps/site`), its `tar`
      dependency, the runtime extraction layout, and the `@legopie/studio#build`
      dependency in `turbo.json`.
- [ ] Update root scripts, README, AGENTS, and this document for that new payload, then
      remove this transitional note.

The provider registry is the central abstraction. A provider entry can be a direct
vendor provider or the shared gateway; both resolve to the same model/job interface.
The model id is `{provider}/{model}`, so the provider part is also the source label. A
gateway provider must use its own provider name rather than reusing a direct vendor's
identifier.

## Local runtime (`packages/runtime`, planned)

The local studio is a plain Node runtime, not a Next.js server. Several clients share it:

- `apps/web` is a Vite + React + React Router SPA. It is only a client of the API.
- `apps/cli` owns the `legopie` command: `legopie web` starts the runtime and opens the
  SPA, while the other commands call the same API as the web UI.
- `packages/api` defines the HTTP/SSE request, response, and event contracts plus the
  typed client used by both `apps/web` and `apps/cli`, so the two cannot drift.
- `packages/runtime` is a library, not a process. It exports a factory for the loopback
  HTTP application (Hono), the in-process job worker, the local Drizzle/SQLite adapter,
  and provider access. The CLI hosts the runtime process; Electron will host or attach to
  the same runtime and load the same SPA build.

### Clients and shared state

Both the browser UI and the CLI are API clients; the API is designed first for every
operation. There are no UI-only server operations, and no client opens the database or
runs a worker directly.

There is exactly one runtime per data directory. The runtime is the single authority for
configuration, job records, job codes, state, progress, and worker execution. It allocates
a stable code for every job and persists both the code and progress; it also streams
progress over SSE/WebSocket. A web-initiated job is therefore visible to
`legopie jobs get <code>` or `legopie jobs watch <code>`, and a CLI-initiated job appears in
the web UI. Clients must not generate job codes or keep authoritative progress locally.

The CLI starts a headless runtime when none is running and otherwise attaches to the
existing one; a lock and state file prevent a second runtime (or worker) from using the
same data directory. Electron follows the same single-instance rule.

### Local HTTP security

Follow the `dsh web` mechanism in DeepSeek Harness 0.4.0-rc.1 instead of inventing local
authentication:

- Bind only to loopback and reject wildcard hosts.
- Print and open a launch URL carrying a fresh per-process token. The token is accepted
  only at `/`, exchanged with a 303 redirect for a signed `HttpOnly`, `SameSite=Strict`
  cookie (`Secure` under TLS), and stripped from the URL. The exchange response is
  `no-store` and the redirect is `no-referrer`.
- After the exchange, the cookie authenticates page entry, API calls, SSE streams, and
  WebSocket upgrades. Static assets stay unauthenticated but still pass the source
  checks.
- Non-browser clients use the DSH API-caller flow: the runtime writes its port and process
  launch token to an owner-only state file under the data directory, and `apps/cli`
  exchanges that token at a `/connect`-style route for its own signed API credential. The
  browser Cookie and the CLI credential stay separate.
- Check source on every request, including anonymous routes: `Host` must be loopback or
  the bind address (later, an explicitly trusted host); an attached `Origin` must match
  the authority; `Sec-Fetch-Site: cross-site` is refused. Rejected sources get 403
  before credential verification.
- Never expose the launch token through environment variables, a general log line, or
  agent context.

Remote access, pairing, custom TLS, public URLs, and trusted remote hosts are out of
scope for the first local-only version. If they are added later, they must extend this
same trust boundary rather than bypass it.

### Data access

One ORM, Drizzle ORM, is used for the local SQLite database and the cloud
PostgreSQL/Supabase deployment, so repository code and migration tooling stay close. The
ORM lives behind adapter packages; services depend on repository interfaces, never on a
driver or on the ORM directly. Each dialect owns its schema and migrations because SQLite
and PostgreSQL types, constraints, and DDL are not interchangeable. The local SQLite
driver (`node:sqlite` or `better-sqlite3`) is chosen when the Electron Node version is
known.

### CLI frontends

`apps/cli` has two frontends over the same API operations. Command mode (`legopie web`,
`legopie jobs get <code>`, and the other subcommands) is a plain Node command parser
(commander) that does not load the terminal UI, stays pipeable, and supports `--json`
output. Conversational mode (`legopie chat`, like Codex) renders the assistant session
and its tool calls in the terminal with OpenTUI (`@opentui/react`). The assistant loop,
tool execution, approvals, and session persistence live in `packages/runtime`; the CLI
only renders events and collects input.

OpenTUI is chosen over Ink because it is actively maintained and provides the terminal
primitives Legopie needs for AIGC work (progress, key and mouse interaction, image and
video rendering); the Ink companion component packages are effectively unmaintained.
OpenTUI 0.9.x requires Node.js 26.4.0 or later with ESM and `--experimental-ffi`, or Bun
1.3.14 or later. The repository currently targets Node 24.

- [ ] After the new machine arrives (about one week from 2026-12-29), raise the workspace
      Node baseline to 26.4 in `.nvmrc`, `engines`, and CI, and handle the
      `--experimental-ffi` launch requirement for the CLI.
- [ ] Then implement the conversational TUI with OpenTUI; until then, do not add
      `@opentui/*` dependencies or start the chat frontend, and keep the command-mode CLI
      compatible with Node 24.

## UI and tooling

The UI layer is a shared shadcn/Tailwind package (`packages/ui`), consumed as source by
apps: the site uses Next's `transpilePackages`, and the Vite SPA imports the same source
exports. The shadcn baseline lives in `packages/ui/src/components` and
is managed through the shadcn CLI; Legopie-specific compositions live in
`packages/ui/src/web`. The app imports the shared stylesheet from the root layout.
Component stories run in Storybook (`.storybook/` + `src/stories/`).

The site app uses Turbopack for dev and production builds. `@legopie/core` and
`@legopie/providers` also expose source through their package exports, so the site app can
compile them directly; their `dist` builds remain available for other Node consumers.

ESLint and Prettier replace Biome. The shared ESLint flat configs and TypeScript presets
are workspace packages, while the tool binaries and versions live at the workspace root.
Turborepo (`turbo.json`) orchestrates build, lint, typecheck, test, dev, and Storybook
across the workspace.
TypeScript 7 provides the native compiler (`typescript`, `tsc`).
`packages/eslint-config` keeps a package-local `typescript` resolution to 6.x because its
rules and `typescript-eslint` import the package by that name and require the legacy
compiler API. TypeScript 6 is not a root dependency.

## Provider and key model

- Direct provider: the user's own official key, for example an Alibaba Model Studio key.
- Gateway provider: a gateway key issued by the shared server. The server owns the
  upstream provider credentials behind that key.
- Gateway keys are client credentials, distinct from provider keys. Planned behavior
  follows the Magpie model: named keys, model allowlists, quotas, usage records, and
  revocation.
- The browser never receives provider keys. The site runtime holds server-side credentials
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
client -> create job -> persist queued -> return job code
worker/workflow -> claim job -> provider submit -> poll -> persist progress -> download -> complete
any client -> follow job by code (SSE or poll) -> fetch local media
```

The local runtime will use an in-process local worker with a concurrency pool. Multiple
video jobs do not require one OS process per job. The server will use the same job
contracts and a worker/queue. On Vercel, long-running work belongs in Vercel Workflows or
a worker service, not in a request handler. Job state and progress are persisted so the
same code works from every client and across reconnects.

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

## Site and gateway policy

- Phase one site users can use the shared gateway when it is enabled for the deployment.
- A registered user's own provider key option is displayed as disabled and is intended to
  become a paid feature later.
- The site runtime owns Supabase users, history, and user-level quotas. The gateway sees
  the site deployment as a client and enforces its own gateway-key quota.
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
- `@legopie/studio` CLI launcher and standalone npm payload preparation in `apps/cli`
  (including first-run runtime extraction), currently packaging the `apps/site` build
- `@legopie/site` Next.js app in `apps/site`, temporarily the app the npx shell serves
- direct Alibaba provider setup with mocked Qwen-Image request tests
- initial model catalog entries

Next:

1. Build `apps/web`, `apps/cli`, `packages/api`, and `packages/runtime` as one
   API-first local studio (npx now; Electron later).
2. Local SQLite configuration center with encrypted provider-key storage, plus the job
   store and worker, including the job code and progress fields on the shared contract.
3. Direct image/video submission through the local runtime.
4. Pending docs verification for exact Wan 3.0 Video Prime capabilities.
5. Shared gateway server and gateway provider.
6. Hosted site (`apps/site`), Supabase auth, and cloud storage.
7. Flat, cross-platform runtime packaging; the current runtime keeps pnpm symlinks and
   has only been exercised on macOS.
