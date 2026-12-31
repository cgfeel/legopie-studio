# ESLint and type-aware checks

Last updated: 2026-12-31.

The shared ESLint config lives in `packages/eslint-config`. `pnpm lint` is a separate
Turborepo task; builds do not run ESLint.

## Custom convention rules

The `conventions` plugin in `packages/eslint-config/plugins/conventions.js` owns the
repository rules for exports, top-level statement order, imports, ternaries, and
member ordering. Rule behavior is also summarized in the root `AGENTS.md`.

## Type-aware member ordering

Two rules use the TypeScript type checker:

- `conventions/sort-object-properties`: object literal properties, object destructuring
  properties, and JSX attributes.
- `conventions/sort-type-members`: members of `interface` declarations and object type
  literals (`type X = { ... }`).

`conventions/sort-object-properties` provides a fixer for object literals, object
destructuring patterns, and JSX attributes. The fixer skips nodes that contain comments
so comments stay attached to their properties.

Reordering is treated as safe under these repository conventions:

- The rule itself requires spread properties and attributes first, so the fixer moving
  them to the front is enforcing the existing ordering rule.
- Property and attribute expressions must be order-independent and produce the same value
  every time they are evaluated. Code that relies on evaluation order or has observable
  side effects has a bug; reordering the properties is not the cause.
- Do not depend on the order of `Object.keys()` / `Object.values()`. When order matters,
  add an explicit `index` field to the object and sort by that index.

`conventions/sort-type-members` provides a fixer. Type member ordering has no runtime
effect, so ESLint can safely reorder it. The fixer skips interfaces and type literals that
contain comments so comments stay attached to their members.

### Ordering

Object literal properties are split into three sections:

```txt
spread properties
  ↓
non-shorthand properties
  enum → ordinary → class → function
  A→Z within each group
  ↓
shorthand properties
  enum → ordinary → class → function
  A→Z within each group
```

Spread properties must come first; multiple spreads keep their relative order. Shorthand
properties must come last. Within each named-property section, properties follow the
type-group order and then A→Z.

Type members first split by required/optional, then use the same kind groups and A→Z:

```txt
required: enum → ordinary → class → function
optional: enum → ordinary → class → function
```

Object literal properties have no required/optional distinction. Spread, shorthand, and
non-shorthand are separate, higher-priority syntax sections.

JSX attributes use the same three sections and type-group ordering as object properties:

```txt
spread attributes
  ↓
non-shorthand attributes
  enum → ordinary → class → function
  A→Z within each group
  ↓
shorthand attributes (no value, such as `expanded`)
  enum → ordinary → class → function
  A→Z within each group
```

An attribute without a value (for example `expanded`) is the shorthand form of `true` and
therefore belongs to the last section. The fixer reorders JSX attributes in place and
skips opening elements that contain comments. Namespaced attributes and duplicate
attribute names are skipped.

Object destructuring patterns use the same non-shorthand → shorthand section and
type-group ordering for their named properties. Rest properties (`...rest`) must be last;
the fixer moves them to the end when they are not.

### Type classification

The rules read the resolved TypeScript type through the parser services and the
TypeScript compiler API. Classification is based on the value's real type, not on how
the type was written:

- `enum`: an enum type or enum member (including enum-like unions).
- `class`: a class constructor or class instance type, identified by the class symbol.
- `function`: the type has a call signature. This includes function type aliases such as
  `Dispatch<...>` and function-valued object properties.
- `ordinary`: everything else, including interfaces and object types, primitives, and
  unresolved/`any`/`unknown` types.

`null` and `undefined` union members are ignored before classification, so a nullable
member uses the kind of its non-null part. A union whose non-null members classify into
more than one group falls back to `ordinary`. Built-in DOM types such as `HTMLElement`
are declared as interfaces, not classes, and therefore classify as `ordinary`.

Conservative boundaries: an object literal is skipped when it contains an accessor,
computed property, duplicate key, or unsupported property form. A JSX opening element is
skipped when it contains a namespaced attribute or duplicate attribute name. A type body
is skipped when it contains an index/call/construct signature, a computed member name, or
an unsupported member form.

### Where type-aware parsing is enabled

Type-aware parsing is intentionally scoped to the files that need these rules:

- `packages/ui/eslint.config.js` covers `src/web/**/*.{ts,tsx}`.
- `apps/site/eslint.config.js` covers `src/**/*.{ts,tsx}` and `next.config.ts`.

Both use the same dedicated config block. The app version is:

```js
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
}
```

These scopes pay the cost of building a TypeScript program. All other TypeScript files
keep using the lighter syntax-only ESLint parser. The new rules are registered in the
shared plugin but are only enabled inside these blocks.

`apps/site/tsconfig.json` includes `next.config.ts` specifically so it can be linted
with type information. Each new app or expanded file scope must have a dedicated block
and every matched file must belong to that app's tsconfig. Otherwise `projectService`
reports a parsing error instead of silently classifying the values as `ordinary`.

## Performance decisions

### Adopted

- Use `projectService: true` instead of a multi-tsconfig `project` list. It selects the
  nearest tsconfig per file and lets ESLint reuse TypeScript program data within its
  process.
- Limit type-aware parsing to the directories that currently need it. This keeps the
  cost out of `packages/core`, `packages/providers`, Storybook, and UI code outside
  `src/web`.
- Keep type-aware lint as its own Turbo task; builds, typecheck, and tests remain
  independent.
- `typescript` is a direct dependency of `packages/eslint-config` because the rules use
  the compiler API. It resolves to TypeScript 6 inside this package because the rules
  and `typescript-eslint` import the package by the name `typescript`. The root
  `typescript` dependency is TypeScript 7; TypeScript 6 is not installed at the root.

### Tested but not enabled by default

- `eslint --concurrency=auto` exists in the installed ESLint 9.39.5 and worked with the
  type-aware configs. It showed a modest speedup in a local run, but it increases
  memory use and Turbo already runs packages concurrently. A full Turbo run with UI
  concurrency enabled was not faster in the local trial and was reverted. Treat it as an
  opt-in/CI tuning knob and benchmark it on the target machine rather than enabling it.
- ESLint's `--cache` is useful for syntax-only lint, but type-aware diagnostics also
  depend on files imported by the linted file. A cache keyed only on the linted file can
  become stale after a referenced declaration changes. Do not enable it as a default
  optimization for the type-aware block without accounting for those dependencies.

### Oxlint / Rust

ESLint itself is JavaScript and has no Rust plugin interface. The Rust alternative is
Oxlint. As of the Oxc documentation checked on 2026-12-29
([type-aware linting](https://oxc.rs/docs/guide/usage/linter/type-aware),
[JS plugins](https://oxc.rs/blog/2026-03-11-oxlint-js-plugins-alpha)):

- Oxlint's type-aware mode uses `tsgolint` or `tsrs` and covers 60 of 62 type-aware
  typescript-eslint rules.
- Oxlint JS plugins are alpha, and **custom type-aware rules are not supported** yet.

Because the member ordering rules are repository-specific type-aware rules, they cannot
be moved to Oxlint's JS plugin API today. A full Oxlint migration would therefore still
need ESLint (or a separate analyzer) for these rules. The current decision is to keep
ESLint for them and avoid maintaining two linters.

If type-aware checking is expanded beyond the current UI and site scopes:

1. Ensure the files belong to a tsconfig or configure `allowDefaultProject`.
2. Keep the type-aware config in a dedicated files block and measure time and memory.
3. Consider `--concurrency=auto` only after measuring the full Turbo run, including its
   interaction with package-level parallelism.
