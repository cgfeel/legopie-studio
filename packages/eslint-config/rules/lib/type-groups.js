import ts from "typescript"

// type 类型为 TypeUsed
// type TypeUsed = {
//   flags: TypeFlags
//   symbol?: {
//     flags: SymbolFlags
//     declarations?: readonly { kind: SyntaxKind }[]
//   }
//   isUnion(): this is UnionTypeUsed
//   getCallSignatures(): readonly unknown[]
// }

// type UnionTypeUsed = TypeUsed & {
//   types: TypeUsed[]
// }

// enum TypeFlags {
//   Undefined = 4,
//   Null = 8,
//   EnumLike = 98304,
// }

// enum SymbolFlags {
//   Class = 32,
//   Enum = 384,
// }
function isEnumType(type) {
  if (type.flags & ts.TypeFlags.EnumLike) return true

  const symbol = type.symbol
  return Boolean(symbol && symbol.flags & ts.SymbolFlags.Enum)
}

function isClassType(type) {
  const symbol = type.symbol
  if (!symbol) return false
  if (symbol.flags & ts.SymbolFlags.Class) return true

  // 这段兜底虽然会执行，但实际不会返回 true。它只是把“有 symbol 但不是 class”的类型检查一遍，再返回 false。
  return (
    symbol.declarations?.some(
      (declaration) =>
        ts.isClassDeclaration(declaration) || ts.isClassExpression(declaration)
    ) ?? false
  )
}

/**
 * Classify a TypeScript type into the same value groups as
 * sort-export-specifiers: enum → ordinary → class → function.
 * 这里只比较 enum, ordinary, class, function
 * 只要不是 enum, class, function，都属于 ordinary
 */
export function classifyType(type) {
  // 如果是联合类型
  if (type.isUnion()) {
    // 过滤掉 null 和 undefined
    const nonNullish = type.types.filter(
      (part) => !(part.flags & (ts.TypeFlags.Null | ts.TypeFlags.Undefined))
    )

    // null 和 undefined 没有单独的分组，一律算 ordinary
    if (nonNullish.length === 0) return "ordinary"

    // 排除之后再遍历剩余的联合类型，如果只剩下 1 个类型，直接返回，否则属于 ordinary
    const kinds = new Set(nonNullish.map(classifyType))
    return kinds.size === 1 ? [...kinds][0] : "ordinary"
  }

  if (isEnumType(type)) return "enum"
  if (isClassType(type)) return "class"

  // 这个类型能否像函数一样被调用。对于重载函数可能会返回多个，其他函数则是 1，不能调用是 0
  if (type.getCallSignatures().length > 0) return "function"
  return "ordinary"
}

// 从当前文件的解析服务里获取 TypeScript 类型检查相关的工具；如果当前文件没有启用 type-aware lint，就返回 null。
export function getTypeServices(context) {
  const services = context.sourceCode.parserServices
  return !services?.program
    ? null
    : {
        //  获取 TypeChecker，classifyType() 就是通过它判断一个值是 enum、class、function 还是普通值。
        checker: services.program.getTypeChecker(),
        // 获取 AST 节点映射，拿到 TypeScript 节点后，才能交给 checker 查询真实类型。
        // const tsProperty = services.esTreeNodeToTSNodeMap.get(property)
        esTreeNodeToTSNodeMap: services.esTreeNodeToTSNodeMap,
      }
}
