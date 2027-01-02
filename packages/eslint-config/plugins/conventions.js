import maxTernaryDepth from "../rules/max-ternary-depth.js"
import noInlineParamDefault from "../rules/no-inline-param-default.js"
import noInlineValueExports from "../rules/no-inline-value-exports.js"
import orderModuleStatements from "../rules/order-module-statements.js"
import sortExportSpecifiers from "../rules/sort-export-specifiers.js"
import sortObjectProperties from "../rules/sort-object-properties.js"
import sortTypeMembers from "../rules/sort-type-members.js"
import splitTypeImports from "../rules/split-type-imports.js"

export default {
  rules: {
    "max-ternary-depth": maxTernaryDepth,
    "no-inline-param-default": noInlineParamDefault,
    "no-inline-value-exports": noInlineValueExports,
    "order-module-statements": orderModuleStatements,
    "sort-export-specifiers": sortExportSpecifiers,
    "sort-object-properties": sortObjectProperties,
    "sort-type-members": sortTypeMembers,
    "split-type-imports": splitTypeImports,
  },
}
