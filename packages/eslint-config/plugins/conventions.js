import maxTernaryDepth from "../rules/max-ternary-depth.js"
import noInlineValueExports from "../rules/no-inline-value-exports.js"
import orderModuleStatements from "../rules/order-module-statements.js"
import sortExportSpecifiers from "../rules/sort-export-specifiers.js"
import splitTypeImports from "../rules/split-type-imports.js"

export default {
  rules: {
    "max-ternary-depth": maxTernaryDepth,
    "no-inline-value-exports": noInlineValueExports,
    "order-module-statements": orderModuleStatements,
    "sort-export-specifiers": sortExportSpecifiers,
    "split-type-imports": splitTypeImports,
  },
}
