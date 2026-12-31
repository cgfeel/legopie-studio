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

- `typescript` is the native TypeScript 7 compiler and provides the `tsc` binary.
- `packages/eslint-config` declares its own `typescript` dependency on 6.x because its
  rules and `typescript-eslint` import the package by that name and need the legacy
  compiler API. This is package-local; the root default remains TypeScript 7.

- `pnpm install`
- `pnpm dev` — Next/Turbopack development server for `apps/site`
- `pnpm typecheck`
- `pnpm test`
- `pnpm lint` — ESLint across workspace packages
- `pnpm storybook` — Storybook for `@legopie/ui` on port 6006
- `pnpm storybook:build` — static Storybook build
- `pnpm format` / `pnpm format:check` — Prettier with the Tailwind and tailwind-variants plugins
- `pnpm build` — builds workspace packages, then the `@legopie/studio` standalone payload
  (currently packaging the `apps/site` Next standalone)
- `node apps/cli/bin/legopie.js web` — run the built local client

Use `pnpm --filter <package> ...` for a single package.

## UI architecture

- `packages/ui` is the shared shadcn/Tailwind v4 component package. The Next site app and
  future apps consume it through `@legopie/ui/components/*`, `@legopie/ui/lib/utils`, and
  `@legopie/ui/web/*`. Storybook lives in `packages/ui/.storybook` and stories live in
  `packages/ui/src/stories`.
- `@legopie/core` and `@legopie/providers` export TypeScript source so Next/Turbopack can
  consume them directly. Their build scripts still emit `dist` for declarations and
  non-Turbopack Node consumers. `pnpm dev` therefore does not require a prior package
  build.
- Follow the component conventions carried over from the reference project: use a named
  `interface` for props; use `FC<PropsWithChildren<...>>` when the component takes
  children; reference-type prop defaults belong in module constants, not in parameter
  defaults; do not put comments inside `tv()` class arrays. Keep new code compliant; do
  not rewrite existing code just to conform.
- The Tailwind entry is `packages/ui/src/styles/globals.css`, imported by the site root
  layout. The baseline component directory is excluded from Prettier so generated
  shadcn output stays stable; custom UI code is formatted with the tailwind-variants
  Prettier plugin.

## packages/ui 组件规范

- `packages/ui/src/components/` contains the shadcn baseline and is **append-only: do not modify
  existing files**. Keep each baseline component atomic because all apps share this directory.
  Add or regenerate components with `pnpm --filter @legopie/ui exec shadcn add <component>`;
  official CLI output is the only exception. Do not copy component files from other projects.
- Behavior changes, new compositions, style extensions, and wrappers around baseline components
  belong in `packages/ui/src/web/` (for example `web/sheet.tsx`, `web/toast.tsx`, or
  `web/<component>/` submodules). Re-export the web-layer entry point and import these
  compositions/extensions from `@legopie/ui/web/*`. Use `cn` from `src/lib/utils.ts` for class
  merging and `tv` from `tailwind-variants` for variant recipes.
- If a reusable piece is not exported by the baseline (for example an internal icon or helper),
  do not add an export to `components/`. Copy its component code unchanged into
  `packages/ui/src/web/` (`web/<component>/<piece>.tsx` or a standalone file as appropriate), and
  document its source and the need to sync it if the baseline changes. For multi-use compositions,
  check the baseline first and only add the missing piece under `web/`.

## Export style and top-level order

Top-level statements follow this category order; imports are not part of the order:

```txt
const enum
let
var
const
function
class
export * from
export {}
export default
export interface
export enum
export type
interface
enum
type
```

Top-level categories are not sorted A→Z, and order within one category keeps the source order.

Runtime value exports (`const` / `let` / `var` / `function` / `class` / `enum`) belong in one
`export { ... }` block; do not use inline `export const` / `export function`. The export block itself is
ordered by local declaration kind: `enum` → ordinary value → `class` → `function`, then A→Z within each
group. `export * from` comes before `export {}`. Type exports (`interface` / `type`) stay inline and are
placed in the type section at the end. `export enum` remains banned by `no-inline-value-exports`; its
category exists for completeness.

Next.js route special exports (`metadata`, `viewport`, `generateMetadata`, `generateStaticParams`, route
handlers, etc.) stay inline; the allowlist is in `apps/site/eslint.config.js`.

The generated shadcn baseline under `packages/ui/src/components/` is ignored by ESLint and Prettier
so the CLI-generated output stays untouched.

The rules are `conventions/no-inline-value-exports`, `conventions/order-module-statements`,
`conventions/sort-export-specifiers`, `conventions/max-ternary-depth`, and
`conventions/split-type-imports` in `packages/eslint-config`. The type-aware member rules are
`conventions/sort-object-properties` and `conventions/sort-type-members`; see [docs/eslint.md](docs/eslint.md)
for their ordering, type classification, scope, and performance tradeoffs.

Do not rely on `Object.keys()` / `Object.values()` ordering. When order matters, add an explicit
`index` field to the object and sort by it. Property and JSX attribute expressions must be
order-independent and return the same value on every evaluation; `sort-object-properties` therefore
auto-fixes object literals, object destructuring patterns, and JSX attributes (skipping nodes that
contain comments). Object spread properties go first, while destructuring rest properties stay last.

Ternary expressions may be nested at most one level deep; the outermost expression is reported with
its detected depth.

`order-module-statements` only auto-fixes when the relative order of runtime declarations (`const` /
`let` / `var` / `class` / `enum` / `export default`) is already correct; otherwise it reports without
moving them.

## Import style

A runtime directive (`"use client"` / `"use server"`) must be followed by a blank line.

Imports are sorted by `perfectionist/sort-imports`: value imports are grouped as builtin/external,
internal (`@/` and `@legopie/`), and parent/sibling/index, with imports sorted A→Z within each group.
Type-only imports come after the value imports, separated by a blank line. Named import specifiers
put value imports before type imports, each sorted A→Z.

Pure side-effect imports (such as global CSS) come after type-only imports in their own group and are
sorted A→Z by path.

Imports used only as types must use separate `import type` statements. The inline `type` specifiers in
mixed imports are split out by `conventions/split-type-imports`, complementing
`@typescript-eslint/consistent-type-imports`.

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
