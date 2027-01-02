# @legopie/eslint-config

Shared ESLint 9 flat configs and the `conventions` custom rule plugin for Legopie
Studio. The package owns the repository's import, export, module-order, ternary, and
type-aware member-order conventions.

It is a normal workspace package: its runtime dependencies are declared here, `eslint`
is a peer dependency, and the exported configs can be extended by any app or package in
the workspace.

## What it provides

| Export                                  | Entry               | Includes                                                                                                                          |
| --------------------------------------- | ------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `@legopie/eslint-config/base`           | `base.js`           | JS and TypeScript recommended rules, Node globals, custom conventions, import sorting, unused imports, and Prettier compatibility |
| `@legopie/eslint-config/react-internal` | `react-internal.js` | `base`, React recommended rules, React Hooks, browser globals, and React-specific overrides                                       |
| `@legopie/eslint-config/next-js`        | `next.js`           | `base`, React, React Hooks, and Next.js recommended plus Core Web Vitals rules                                                    |

`base` also configures:

- `@typescript-eslint/consistent-type-imports` with separate type imports
- `perfectionist/sort-imports` and `perfectionist/sort-named-imports`
- `unused-imports/no-unused-imports` and `unused-imports/no-unused-vars`
- `no-shadow` for JavaScript and `@typescript-eslint/no-shadow` for TypeScript
- `no-param-reassign` with `props: true`
- a blank line after `"use client"` / `"use server"` directives
- ignores for `dist`, `.next`, `coverage`, and `node_modules`

The two member-order rules are **type-aware** and are not enabled by `base` itself. Enable
them in a dedicated config block as described below.

## Install

Inside this repository, add the package to the consuming workspace package:

```json
{
  "devDependencies": {
    "@legopie/eslint-config": "workspace:*",
    "eslint": "^9.39.5"
  }
}
```

ESLint 9 is a peer dependency of the config package. The package is self-contained; for
use outside the workspace, publish or vendor it and install it as a normal dev dependency.
The current workspace package is `private: true`.

## Usage

### Base

```js
// eslint.config.js
import { config } from "@legopie/eslint-config/base"

export default [...config]
```

### React package

```js
// eslint.config.js
import { config } from "@legopie/eslint-config/react-internal"

export default [...config]
```

### Next.js app

```js
// eslint.config.js
import { nextJsConfig } from "@legopie/eslint-config/next-js"

export default [...nextJsConfig]
```

The existing package configs are small examples of how these exports are extended. Extra
flat-config objects can be appended after the shared config, for example to enable the
type-aware rules or to allow framework-specific export names.

### Type-aware member ordering

These rules need a TypeScript program. Enable them only for files covered by a `tsconfig`
and enable the parser services in the same config block:

```js
// eslint.config.js
import { nextJsConfig } from "@legopie/eslint-config/next-js"

export default [
  ...nextJsConfig,
  {
    files: ["src/**/*.{ts,tsx}", "next.config.ts"],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      "conventions/sort-object-properties": "error",
      "conventions/sort-type-members": "error",
    },
  },
]
```

Without parser services that expose a TypeScript program, both rules return without
reporting anything. Every file matched by the block must also belong to the configured
TypeScript project.

Run the checks with the workspace commands:

```bash
pnpm lint
pnpm format:check
```

`eslint --fix` can apply the rules that provide fixers. `sort-object-properties` is
report-only; `sort-type-members` fixes member order but skips interfaces or type literals
that contain comments.

## Rule reference

All rules are in the `conventions` plugin bundled with `base`. Consumers reference them as
`conventions/<rule-name>`; no separate plugin import is required.

### `conventions/no-inline-value-exports`

Runtime values must use a separate export block. Inline `export const`, `export function`,
`export class`, and `export enum` are rejected. Inline type exports and default exports
are allowed.

```ts
// Invalid
export const value = 1

// Valid
const value = 1
export { value }

export interface Props {
  value: number
}
```

Framework route exports can be allowed by name:

```js
{
  rules: {
    "conventions/no-inline-value-exports": [
      "error",
      { allowExportNames: ["metadata", "revalidate", "GET"] },
    ],
  },
}
```

This rule is report-only.

### `conventions/no-inline-param-default`

Parameter defaults are evaluated on every call. Object, array, function, class, `new`,
call, tagged-template, and regular-expression literals there therefore create a fresh
reference on every call, which invalidates effect and memo dependency comparisons. The
rule warns for those defaults in every function, including components and hooks, whether
the default belongs to a destructured prop or a plain parameter.

```ts
// Invalid: a new object/array/function/call result on every call
function PromptEditor({
  defaultValue = { kind: "video", mode: "text", prompt: "" },
  items = [],
  onOpen = () => {},
  value = makeValue(),
}) {}

// Valid: module constant or other stable reference
function PromptEditor({ defaultValue = DEFAULT_PROMPT_EDITOR_VALUE }) {}
```

Nested conditionals, logical expressions, sequences, and TypeScript assertions are
inspected as well, so `base ?? {}` and `{} as Props` are also reported. Identifiers,
member expressions, and primitive literals are allowed. Use `allow` with an array of
regular expressions to allow specific expressions, for example a frozen empty object:

```js
{
  rules: {
    "conventions/no-inline-param-default": [
      "error",
      { allow: ["^Object\\.freeze\\("] },
    ],
  },
}
```

The rule is report-only and enabled as `error` by `base`.

### `conventions/order-module-statements`

Requires top-level statements to follow this category order:

```text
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
interface
enum
type
```

Imports are not part of this ordering. The rule auto-fixes when the relative order of
runtime declarations is already safe; if moving declarations could change initialization
order, it reports without moving them.

### `conventions/sort-export-specifiers`

Sorts named export specifiers by declaration kind and name:

```text
enum → ordinary value → class → function
A → Z within each group
```

When the declaration kind of every specifier is known, this grouping applies. Re-exports,
type-only exports, and other cases whose kind cannot be resolved fall back to A → Z.

```ts
// Invalid
export { b, a }

// Fixed
export { a, b }
```

It has a fixer. If the export declaration contains comments, it reports without fixing.

### `conventions/max-ternary-depth`

Disallows ternary expressions nested more than one level deep. The outermost expression is
reported with the detected depth. This rule is report-only.

```ts
// Invalid: depth 2
const value = a ? b : c ? d : e
```

### `conventions/split-type-imports`

Splits inline type specifiers out of a mixed import into a separate `import type`
declaration, or converts a type-only inline import to `import type`.

```ts
// Invalid
import { value, type Foo } from "./foo"

// Fixed
import type { Foo } from "./foo"
import { value } from "./foo"
```

It has a fixer and skips fixing imports that contain comments.

### `conventions/sort-object-properties`

Type-aware sorting for object literals, object destructuring patterns, and JSX attributes.
It has a fixer.

Object literal properties are grouped as:

```text
spread properties (relative order preserved)
  → non-shorthand properties
  → shorthand properties
```

Within each named-property group the order is `enum → ordinary → class → function`,
then A → Z by name. The rule skips objects with computed keys, accessors, duplicate keys,
or unsupported property forms.

JSX attributes use the same three sections as object properties:

```text
spread attributes (relative order preserved)
  → non-shorthand attributes
  → shorthand attributes (valueless, such as `expanded`)
  enum → ordinary → class → function
  A → Z within each group
```

An attribute without a value is the shorthand form of `true` and belongs to the last
section. Namespaced and duplicate attributes are skipped.

Object destructuring patterns use the same non-shorthand → shorthand section and
type-group ordering for named properties. Rest elements (`...rest`) must be last; the
fixer moves them to the end.

The fixer reorders object literals, object destructuring patterns, and JSX attributes in
place, preserving multiline indentation. It skips nodes that contain comments so comments
stay attached to their properties.

Reordering is safe under these repository conventions:

- Spread properties and attributes must come first, as required by the rule itself.
- Property and attribute expressions must be order-independent and return the same value
  on every evaluation. Depending on evaluation order or observable side effects is a bug.
- Do not rely on `Object.keys()` / `Object.values()` order. When order matters, add an
  explicit `index` field to the object and sort by it.

### `conventions/sort-type-members`

Type-aware sorting for members of `interface` declarations and object type literals. It has
a fixer.

Members are grouped as required first, then optional:

```text
required: enum → ordinary → class → function
optional: enum → ordinary → class → function
A → Z within each group
```

A type member classification is based on the resolved TypeScript type, not the spelling of
the type annotation: enum types, class symbols, types with call signatures, and everything
else as `ordinary`. Nullish union members are ignored before classification; mixed
non-nullish unions fall back to `ordinary`.

The rule skips a type when it contains computed, call, construct, index, or other
unsupported member forms. Its fixer preserves the original member separators and indentation
and skips interfaces/type literals that contain comments so comments stay attached to their
members.

## AST playgrounds

The custom rules work with two AST views of the same source. These online tools are useful
when inspecting a rule:

- [AST Explorer](https://astexplorer.net/) — choose `@typescript-eslint/parser` to inspect
  the ESLint/ESTree view (`Program`, `ObjectExpression`, `Property`, ...), or `typescript`
  to inspect the TypeScript compiler AST (`ObjectLiteralExpression`, `PropertySignature`,
  `members`, ...).
- [typescript-eslint Playground](https://typescript-eslint.io/play/) — switch the AST
  viewer between ESTree and TypeScript AST. Direct links:
  - [ESTree view](https://typescript-eslint.io/play/#showAST=es)
  - [TypeScript AST view](https://typescript-eslint.io/play/#showAST=ts)

The type-aware rules receive ESLint/ESTree nodes and use
`services.esTreeNodeToTSNodeMap` to reach the corresponding TypeScript AST nodes for type
checking.

## Development

Rule implementations live in `rules/`; shared helpers are in `rules/lib/`; fixtures and
RuleTester cases are in `tests/`. Run the package tests with:

```bash
pnpm --filter @legopie/eslint-config test
```

The package pins its own `typescript` dependency to the TypeScript 6 compiler API because
`typescript-eslint` and these rules import `typescript` by package name and need that API.
The root workspace can use TypeScript 7 for its native `tsc` binary.
