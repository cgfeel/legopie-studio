import { readFileSync } from "node:fs"
import { fileURLToPath } from "node:url"

import { RuleTester } from "eslint"
import tseslint from "typescript-eslint"
import { describe, it } from "vitest"

import conventions from "../plugins/conventions.js"

RuleTester.describe = describe
RuleTester.it = it

const ruleTester = new RuleTester({
  languageOptions: {
    parser: tseslint.parser,
    parserOptions: { ecmaVersion: "latest", sourceType: "module" },
  },
})

const typeAwareFixtureDirectory = fileURLToPath(
  new URL("./fixtures/type-aware/", import.meta.url)
)
const typeAwareRuleTester = new RuleTester({
  languageOptions: {
    parser: tseslint.parser,
    parserOptions: {
      projectService: true,
      tsconfigRootDir: typeAwareFixtureDirectory,
    },
  },
})

function typeAwareFixture(name) {
  const url = new URL(`./fixtures/type-aware/${name}`, import.meta.url)

  return {
    code: readFileSync(url, "utf8"),
    filename: fileURLToPath(url),
  }
}

ruleTester.run(
  "no-inline-value-exports",
  conventions.rules["no-inline-value-exports"],
  {
    valid: [
      "const foo = 1\nexport { foo }",
      "export default function Page() {}",
      "export default class Page {}",
      "export interface Foo { bar: string }",
      "export type Foo = string",
      "export type { Foo }",
      "export { type Foo }",
      'export { foo } from "./foo"',
      'export * from "./foo"',
      {
        code: "export const metadata = {}",
        options: [{ allowExportNames: ["metadata"] }],
      },
      {
        code: "export async function GET() {}",
        options: [{ allowExportNames: ["GET"] }],
      },
    ],
    invalid: [
      {
        code: "export const foo = 1",
        errors: [{ messageId: "inline" }],
      },
      {
        code: "export async function foo() {}",
        errors: [{ messageId: "inline" }],
      },
      {
        code: "export class Foo {}",
        errors: [{ messageId: "inline" }],
      },
      {
        code: "export enum Kind { A }",
        errors: [{ messageId: "inline" }],
      },
      {
        code: "export const a = 1, b = 2",
        errors: [{ messageId: "inline" }],
      },
      {
        code: "export const { foo } = obj",
        errors: [{ messageId: "inline" }],
      },
      {
        code: "export let foo = 1",
        errors: [{ messageId: "inline" }],
      },
      {
        code: "export const metadata = {}",
        errors: [{ messageId: "inline" }],
      },
    ],
  }
)

ruleTester.run(
  "sort-export-specifiers",
  conventions.rules["sort-export-specifiers"],
  {
    valid: [
      "export { a, b }",
      'export { a, b } from "./foo"',
      "export type { A, B }",
      "export { a }",
      [
        "const z = 1",
        "const a = 2",
        "class Z {}",
        "class A {}",
        "function d() {}",
        "function c() {}",
        "enum ZKind { A }",
        "enum AKind { B }",
        "export { AKind, ZKind, a, z, A, Z, c, d }",
      ].join("\n"),
    ],
    invalid: [
      {
        code: "export { b, a }",
        output: "export { a, b }",
        errors: [{ messageId: "unsorted" }],
      },
      {
        code: 'export { b, a } from "./foo"',
        output: 'export { a, b } from "./foo"',
        errors: [{ messageId: "unsorted" }],
      },
      {
        code: "export type { B, A }",
        output: "export type { A, B }",
        errors: [{ messageId: "unsorted" }],
      },
      {
        code: "export { b, a, type C }",
        output: "export { a, b, type C }",
        errors: [{ messageId: "unsorted" }],
      },
      {
        code: [
          "const z = 1",
          "const a = 2",
          "class Z {}",
          "class A {}",
          "function d() {}",
          "function c() {}",
          "enum ZKind { A }",
          "enum AKind { B }",
          "export { d, Z, a, ZKind, A, z, AKind, c }",
        ].join("\n"),
        output: [
          "const z = 1",
          "const a = 2",
          "class Z {}",
          "class A {}",
          "function d() {}",
          "function c() {}",
          "enum ZKind { A }",
          "enum AKind { B }",
          "export { AKind, ZKind, a, z, A, Z, c, d }",
        ].join("\n"),
        errors: [{ messageId: "unsortedGroups" }],
      },
      {
        code: [
          "const arrow = () => 1",
          "function fn() {}",
          "export { fn, arrow }",
        ].join("\n"),
        output: [
          "const arrow = () => 1",
          "function fn() {}",
          "export { arrow, fn }",
        ].join("\n"),
        errors: [{ messageId: "unsortedGroups" }],
      },
      {
        code: [
          "const enum Kind { A }",
          "const value = 1",
          "export { value, Kind }",
        ].join("\n"),
        output: [
          "const enum Kind { A }",
          "const value = 1",
          "export { Kind, value }",
        ].join("\n"),
        errors: [{ messageId: "unsortedGroups" }],
      },
    ],
  }
)

ruleTester.run(
  "order-module-statements",
  conventions.rules["order-module-statements"],
  {
    valid: [
      [
        '"use client"',
        'import x from "./x"',
        "const enum CE { A }",
        "let b = 3",
        "var c = 4",
        "const z = 1",
        "const a = 2",
        "function zf() {}",
        "function af() {}",
        "class ZC {}",
        "class AC {}",
        'export * from "./y"',
        "export { a, z, b, c, af, zf, AC, ZC, CE }",
        "export default 1",
        "export interface I { a: string }",
        "export enum E { A }",
        "export type T = string",
        "interface J { b: string }",
        "enum E2 { B }",
        "type U = number",
      ].join("\n"),
      [
        '"use client"',
        'import x from "./x"',
        "const a = 1",
        "if (a) {",
        "  console.log(a)",
        "}",
        "export default a",
      ].join("\n"),
      [
        "export const metadata = {}",
        "export async function GET() {}",
        "export default function Page() {}",
      ].join("\n"),
    ],
    invalid: [
      {
        code: "function f() {}\nconst a = 1",
        output: "const a = 1\n\nfunction f() {}",
        errors: [{ messageId: "order" }],
      },
      {
        code: [
          "const a = 1",
          "export type T = string",
          "export default a",
        ].join("\n"),
        output: [
          "const a = 1",
          "export default a",
          "export type T = string",
        ].join("\n\n"),
        errors: [{ messageId: "order" }],
      },
      {
        code: ["export { a }", 'export * from "./x"'].join("\n"),
        output: ['export * from "./x"', "export { a }"].join("\n\n"),
        errors: [{ messageId: "order" }],
      },
      {
        code: ["type T = string", "interface I {}"].join("\n"),
        output: ["interface I {}", "type T = string"].join("\n\n"),
        errors: [{ messageId: "order" }],
      },
      {
        code: ["class C {}", "function f() {}"].join("\n"),
        output: ["function f() {}", "class C {}"].join("\n\n"),
        errors: [{ messageId: "order" }],
      },
      {
        code: ["const a = 1", "const enum CE { A }"].join("\n"),
        errors: [{ messageId: "order" }],
      },
      {
        code: ["export default 1", "export {}"].join("\n"),
        output: ["export {}", "export default 1"].join("\n\n"),
        errors: [{ messageId: "order" }],
      },
      {
        code: ["type T = string", "interface I {}", "const a = 1"].join("\n"),
        output: ["const a = 1", "interface I {}", "type T = string"].join(
          "\n\n"
        ),
        errors: [{ messageId: "order" }, { messageId: "order" }],
      },
      {
        code: [
          'import x from "./x"',
          "// type comment",
          "type T = string",
          "const a = 1",
        ].join("\n"),
        output: [
          'import x from "./x"',
          "",
          "const a = 1",
          "",
          "// type comment",
          "type T = string",
        ].join("\n"),
        errors: [{ messageId: "order" }],
      },
      {
        code: ["class C {}", "const a = 1"].join("\n"),
        errors: [{ messageId: "order" }],
      },
    ],
  }
)

ruleTester.run(
  "no-inline-param-default",
  conventions.rules["no-inline-param-default"],
  {
    valid: [
      "function f({ value = DEFAULT_VALUE }) {}",
      "function f({ value = DEFAULTS.value }) {}",
      'function f({ value = "text", count = 0, enabled = true }) {}',
      "const C = ({ value = EMPTY }: Props) => null",
      "function useThing({ value = EMPTY }) {}",
      "function f() { const value = {}; return value }",
      {
        code: "function f({ value = {} }) {}",
        options: [{ allow: ["^\\{\\}$"] }],
      },
      {
        code: "function f({ value = Object.freeze({}) }) {}",
        options: [{ allow: ["^Object\\.freeze\\("] }],
      },
      {
        code: "function f({ value = makeValue() }) {}",
        options: [{ allow: ["^makeValue\\("] }],
      },
    ],
    invalid: [
      {
        code: 'function C({ defaultValue = { kind: "video", mode: "text", prompt: "" } }) {}',
        errors: [
          {
            messageId: "inlineDefault",
            data: { kind: "object", name: "defaultValue" },
          },
        ],
      },
      {
        code: "function C({ items = [] }) {}",
        errors: [
          {
            messageId: "inlineDefault",
            data: { kind: "array", name: "items" },
          },
        ],
      },
      {
        code: "function C({ onClick = () => {} }) {}",
        errors: [
          {
            messageId: "inlineDefault",
            data: { kind: "function", name: "onClick" },
          },
        ],
      },
      {
        code: "function C({ callback = function () {} }) {}",
        errors: [
          {
            messageId: "inlineDefault",
            data: { kind: "function", name: "callback" },
          },
        ],
      },
      {
        code: "function C({ value = new Map() }) {}",
        errors: [
          {
            messageId: "inlineDefault",
            data: { kind: "object from new", name: "value" },
          },
        ],
      },
      {
        code: "function C({ value = makeValue() }) {}",
        errors: [
          {
            messageId: "inlineDefault",
            data: { kind: "call result", name: "value" },
          },
        ],
      },
      {
        code: "function C({ value = Object.freeze({}) }) {}",
        errors: [
          {
            messageId: "inlineDefault",
            data: { kind: "call result", name: "value" },
          },
        ],
      },
      {
        code: "function C({ value = tag`x` }) {}",
        errors: [
          {
            messageId: "inlineDefault",
            data: { kind: "tagged template result", name: "value" },
          },
        ],
      },
      {
        code: "function C({ value = /x/ }) {}",
        errors: [
          {
            messageId: "inlineDefault",
            data: { kind: "regular expression", name: "value" },
          },
        ],
      },
      {
        code: "function C({ value = cond ? {} : [] }) {}",
        errors: [
          { messageId: "inlineDefault" },
          { messageId: "inlineDefault" },
        ],
      },
      {
        code: "function C({ value = base ?? {} }) {}",
        errors: [{ messageId: "inlineDefault" }],
      },
      {
        code: "function C({ value = {} as Props }) {}",
        errors: [{ messageId: "inlineDefault" }],
      },
      {
        code: "const C = ({ value = {} }: Props) => null",
        errors: [{ messageId: "inlineDefault" }],
      },
      {
        code: "function useThing({ value = {} }) {}",
        errors: [{ messageId: "inlineDefault" }],
      },
      {
        code: "function f(opts = {}) {}",
        errors: [
          {
            messageId: "inlineDefault",
            data: { kind: "object", name: "opts" },
          },
        ],
      },
      {
        code: "function C({ options: { value = [] } = {} }) {}",
        errors: [
          { messageId: "inlineDefault" },
          { messageId: "inlineDefault" },
        ],
      },
      {
        code: "class A { constructor(private opts = {}) {} }",
        errors: [
          {
            messageId: "inlineDefault",
            data: { kind: "object", name: "opts" },
          },
        ],
      },
    ],
  }
)

ruleTester.run("max-ternary-depth", conventions.rules["max-ternary-depth"], {
  valid: [
    "const value = a ? b : c",
    "const value = { a: cond ? 1 : 2, b: other ? 3 : 4 }",
    'type Result<T> = T extends string ? "text" : "other"',
  ],
  invalid: [
    {
      code: "const value = a ? b : c ? d : e",
      errors: [{ messageId: "tooDeep", data: { depth: 2, max: 1 } }],
    },
    {
      code: "const value = a ? (b ? c : d) : e",
      errors: [{ messageId: "tooDeep", data: { depth: 2, max: 1 } }],
    },
    {
      code: "const value = a ? { x: 1 } : { x: b ? 1 : 2 }",
      errors: [{ messageId: "tooDeep", data: { depth: 2, max: 1 } }],
    },
    {
      code: "const value = (a ? b : c) ? d : e",
      errors: [{ messageId: "tooDeep", data: { depth: 2, max: 1 } }],
    },
    {
      code: "const value = a ? b : c ? d : e ? f : g",
      errors: [{ messageId: "tooDeep", data: { depth: 3, max: 1 } }],
    },
  ],
})

ruleTester.run("split-type-imports", conventions.rules["split-type-imports"], {
  valid: [
    'import type { Foo } from "./foo"',
    'import type Foo from "./foo"',
    'import { Foo } from "./foo"',
    'import Foo from "./foo"',
  ],
  invalid: [
    {
      code: 'import { type Foo } from "./foo"',
      output: 'import type { Foo } from "./foo"',
      errors: [{ messageId: "convert" }],
    },
    {
      code: 'import { type Foo, type Bar as Baz } from "./foo"',
      output: 'import type { Foo, Bar as Baz } from "./foo"',
      errors: [{ messageId: "convert" }],
    },
    {
      code: 'import { value, type Foo } from "./foo"',
      output: [
        'import type { Foo } from "./foo"',
        'import { value } from "./foo"',
      ].join("\n"),
      errors: [{ messageId: "split" }],
    },
    {
      code: 'import Foo, { type Bar, baz } from "./foo"',
      output: [
        'import type { Bar } from "./foo"',
        'import Foo, { baz } from "./foo"',
      ].join("\n"),
      errors: [{ messageId: "split" }],
    },
    {
      code: 'import Foo, { type Bar } from "./foo"',
      output: [
        'import type { Bar } from "./foo"',
        'import Foo from "./foo"',
      ].join("\n"),
      errors: [{ messageId: "split" }],
    },
    {
      code: [
        "import {",
        "  value,",
        "  // keep this comment",
        "  type Foo,",
        '} from "./foo"',
      ].join("\n"),
      output: null,
      errors: [{ messageId: "split" }],
    },
  ],
})

typeAwareRuleTester.run(
  "sort-object-properties",
  conventions.rules["sort-object-properties"],
  {
    valid: [
      typeAwareFixture("object-valid.ts"),
      typeAwareFixture("object-shorthand-valid.ts"),
      typeAwareFixture("object-spread-valid.ts"),
      typeAwareFixture("destructuring-valid.ts"),
      typeAwareFixture("destructuring-order-valid.ts"),
      typeAwareFixture("jsx-valid.tsx"),
      typeAwareFixture("jsx-skip-valid.tsx"),
    ],
    invalid: [
      {
        ...typeAwareFixture("object-invalid.ts"),
        output: [
          "type Handler = (value: string) => void",
          "",
          "const handler: Handler = () => {}",
          "",
          "const unsorted = {",
          "  value: 1,",
          "  handler,",
          "}",
          "",
          "export { unsorted }",
          "",
        ].join("\n"),
        errors: [{ messageId: "unsorted" }],
      },
      {
        ...typeAwareFixture("object-shorthand-invalid.ts"),
        output: [
          "const same = 1",
          "const handler = (value: string) => value",
          "",
          "const shorthandFirst = {",
          "  handler: handler,",
          "  same,",
          "}",
          "",
          "const shorthandUnsorted = {",
          "  explicit: 1,",
          "  same,",
          "  handler,",
          "}",
          "",
          "export { shorthandFirst, shorthandUnsorted }",
          "",
        ].join("\n"),
        errors: [{ messageId: "unsorted" }, { messageId: "unsorted" }],
      },
      {
        ...typeAwareFixture("object-spread-invalid.ts"),
        output: [
          "const base = { alpha: 1, beta: 2 }",
          "const shorthand = 4",
          "",
          "const unsorted = {",
          "  ...base,",
          "  count: 1,",
          "  shorthand,",
          "}",
          "",
          "export { unsorted }",
          "",
        ].join("\n"),
        errors: [{ messageId: "unsorted" }],
      },
      {
        ...typeAwareFixture("object-comments-invalid.ts"),
        output: null,
        errors: [{ messageId: "unsorted" }],
      },
      {
        ...typeAwareFixture("destructuring-invalid.ts"),
        output: [
          "const source = { alpha: 1, beta: 2 }",
          "",
          "const { alpha, ...rest } = source",
          "",
          "export { alpha, rest }",
          "",
        ].join("\n"),
        errors: [{ messageId: "restLast" }],
      },
      {
        ...typeAwareFixture("destructuring-order-invalid.ts"),
        output: [
          "interface PromptEditorMediaRailProps {",
          "  expanded: boolean",
          '  kind: "video" | "image"',
          '  onSelect: (kind: "video" | "image") => void',
          '  variant: "inline" | "docked"',
          "}",
          "",
          "function PromptEditorMediaRail({",
          "  expanded,",
          "  kind,",
          "  variant,",
          "  onSelect,",
          "}: PromptEditorMediaRailProps) {",
          "  return { expanded, kind, variant, onSelect }",
          "}",
          "",
          "function Mixed({",
          "  kind: selectedKind,",
          "  expanded,",
          "  ...rest",
          "}: PromptEditorMediaRailProps) {",
          "  return { expanded, rest, selectedKind }",
          "}",
          "",
          "export { Mixed, PromptEditorMediaRail }",
          "",
        ].join("\n"),
        errors: [
          { messageId: "unsortedPattern" },
          { messageId: "unsortedPattern" },
        ],
      },
      {
        ...typeAwareFixture("jsx-invalid.tsx"),
        output: [
          "enum Status {",
          '  Ready = "ready",',
          "}",
          "",
          "class Box {",
          "  value = 1",
          "}",
          "",
          "type Handler = (value: string) => void",
          "",
          "interface PanelProps {",
          "  box: Box",
          "  disabled?: boolean",
          "  handler: Handler",
          "  label: string",
          "  status: Status",
          "  value: string",
          "}",
          "",
          "declare function Panel(props: PanelProps): null",
          "",
          'const base = { label: "base" }',
          "const handler: Handler = () => {}",
          "",
          "const element = (",
          "  <Panel",
          "    {...base}",
          "    status={Status.Ready}",
          '    label="label"',
          '    value="value"',
          "    box={new Box()}",
          "    onClick={handler}",
          "    disabled",
          "  />",
          ")",
          "",
          "export { element }",
          "",
        ].join("\n"),
        errors: [{ messageId: "unsortedJsx" }],
      },
    ],
  }
)

typeAwareRuleTester.run(
  "sort-type-members",
  conventions.rules["sort-type-members"],
  {
    valid: [typeAwareFixture("members-valid.ts")],
    invalid: [
      {
        ...typeAwareFixture("members-invalid.ts"),
        output: [
          "type Handler = (value: string) => void",
          "",
          "interface TypeAwareOrder {",
          "  value: number",
          "  handler: Handler",
          "}",
          "",
          "interface OptionalFirst {",
          "  alpha: string",
          "  note?: string",
          "}",
          "",
          "type LiteralType = {",
          "  value: number",
          "  handler: Handler",
          "}",
          "",
          "export type { LiteralType, OptionalFirst, TypeAwareOrder }",
          "",
        ].join("\n"),
        errors: [
          { messageId: "unsorted" },
          { messageId: "unsorted" },
          { messageId: "unsorted" },
        ],
      },
      {
        ...typeAwareFixture("members-comments-invalid.ts"),
        output: null,
        errors: [{ messageId: "unsorted" }],
      },
      {
        ...typeAwareFixture("members-inline-invalid.ts"),
        output: [
          "type Handler = (value: string) => void",
          "",
          "type InlineOrder = { value: number; handler: Handler }",
          "",
          "export type { InlineOrder }",
          "",
        ].join("\n"),
        errors: [{ messageId: "unsorted" }],
      },
    ],
  }
)
