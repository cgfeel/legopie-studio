# @legopie/ui

Shared shadcn/Tailwind v4 components for Legopie Studio.

## Layout

- `src/components/` — the generated shadcn baseline. Treat it as append-only: add or
  regenerate components with the shadcn CLI instead of hand-editing them.
- `src/web/` — Legopie-specific compositions and wrappers. Business apps should prefer
  these when they need behavior or styling beyond the baseline.
- `src/styles/globals.css` — the Tailwind entry and theme tokens. The apps import it
  from their root layout.
- `src/lib/utils.ts` — re-exports `cn` and `tv`/`VariantProps` from `tailwind-variants`.

## Storybook

```bash
pnpm storybook
# or from the repo root:
pnpm --filter @legopie/ui storybook
```

Storybook runs on port 6006. The config lives in `.storybook/`; stories live under
`src/stories/`. The preview imports the same Tailwind entry (`src/styles/globals.css`)
and runs in the dark theme used by the client.

## Adding components

Run the CLI from this package:

```bash
pnpm --filter @legopie/ui exec shadcn add <component>
```

Do not copy component files from another repository. Keep product-specific combinations
in `src/web/` and use `tv` for variants. The baseline directory is intentionally excluded
from Prettier; custom UI source is formatted with the tailwind-variants plugin.

## Conventions

- Component props have a named `interface`.
- Components with children use `FC<PropsWithChildren<Props>>`.
- Reference-type defaults live in module-level constants; primitive defaults can be
  destructured directly.
- Explanations for `tv()` recipes go outside the class arrays.
- Use `cn` for conditional class merging and `tv` for variant recipes.
