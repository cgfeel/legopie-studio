import ts from "typescript"

import { compareNames } from "./lib/compare-names.js"
import { GROUP_RANK } from "./lib/group-rank.js"
import { classifyType, getTypeServices } from "./lib/type-groups.js"

// 修复时按规则重排属性，保持原有多行缩进和对象属性间的逗号。
// delimiter：对象属性用逗号，JSX 属性之间没有分隔符。
function buildReplacement(node, entries, sorted, sourceCode, delimiter) {
  // 含注释时不自动修复，避免注释与被移动的属性脱节。
  if (sourceCode.getCommentsInside(node).length > 0) return null

  // 获取所有属性，拿到开头和结尾的位置，取每个属性之间末尾的符号和缩进：[",\n  "]
  const members = entries.map((entry) => entry.node)
  const first = members[0]
  const last = members[members.length - 1]
  const gaps = members
    .slice(0, -1)
    .map((member, index) =>
      sourceCode.text.slice(member.range[1], members[index + 1].range[0])
    )

  // 判断是否为多行属性，取第一段 [",\n  "]，以及对应的缩进，参考：packages/eslint-config/rules/sort-type-members.js
  const multiline = gaps.some((gap) => gap.includes("\n"))
  const gap = gaps.find((text) => text.includes("\n"))
  const indent = gap ? gap.slice(gap.lastIndexOf("\n") + 1) : ""

  // 计算分隔符
  let separator = multiline ? `\n${indent}` : " "
  if (delimiter) {
    separator = multiline ? `${delimiter}\n${indent}` : `${delimiter} `
  }

  // 返回替换的范围，按照排序规则返回替换的内容：将排序后的属性，从源码中找出来，重新排序
  return {
    range: [first.range[0], last.range[1]],
    text: sorted.map((entry) => sourceCode.getText(entry.node)).join(separator),
  }
}

// 返回排序后的 entries；如果顺序没有变化，返回 null
function getSorted(entries) {
  const sorted = sortEntries(entries)
  return sorted.every((entry, index) => entry.node === entries[index].node)
    ? null
    : sorted
}

// Property：普通属性
// "init"：普通属性，"get"：getter，"set"：setter
// computed 表示键是不是通过计算表达式得到的：{ [key]: 1 }
function isNormalProperty(property) {
  return (
    property.type === "Property" &&
    property.kind === "init" &&
    !property.computed
  )
}

// 是属性名返回 name，是字面量返回 key 的 value，否则返回 null，例如[fn()]: 'xxx'
function nameOf(key) {
  if (key.type === "Identifier") return key.name
  if (key.type === "Literal") return String(key.value)
  return null
}

// 获取属性名
function jsxAttributeName(attribute) {
  if (attribute.name.type !== "JSXIdentifier") return null
  return attribute.name.name
}

function reportIfUnsorted(context, node, entries, messageId, delimiter) {
  // 先获取排序的集合
  const sorted = getSorted(entries)
  if (!sorted) return

  reportWithFix(context, node, entries, sorted, messageId, delimiter)
}

// 检查解构的属性是否放在了最后，不是发出报告
function reportRestLast(context, node) {
  const lastIndex = node.properties.length - 1

  for (const [index, property] of node.properties.entries()) {
    if (property.type === "RestElement" && index !== lastIndex) {
      context.report({ node: property, messageId: "restLast" })
    }
  }
}

// 属性表达式的求值应当与顺序无关；不要依赖 Object.keys / Object.values 的顺序，
// 需要稳定顺序时为对象增加显式的 index 字段并按它排序。对象字面量的展开属性在前，
// 解构的 rest 属性在后，修复也遵守这个约定。
function reportWithFix(context, node, entries, sorted, messageId, delimiter) {
  context.report({
    node,
    messageId,
    fix(fixer) {
      const replacement = buildReplacement(
        node,
        entries,
        sorted,
        context.sourceCode,
        delimiter
      )
      if (!replacement) return null

      return fixer.replaceTextRange(replacement.range, replacement.text)
    },
  })
}

function sortableEntries(node, services) {
  // 表达式属性少于 2 个不用排序
  if (node.properties.length < 2) return null

  const entries = []
  const pushIt = uniqueNames()

  for (const property of node.properties) {
    // 展开属性放在最前面，多个展开之间保持原顺序
    // 在排序过程中会优先通过 section 进行排序
    if (property.type === "SpreadElement") {
      entries.push({ node: property, section: 0 })
      continue
    }

    if (!isNormalProperty(property)) return null

    const name = pushIt(nameOf(property.key))
    if (name === null) return null

    // 获取属性的类型
    const tsProperty = services.esTreeNodeToTSNodeMap.get(property)
    const type = tsProperty
      ? typeOfProperty(tsProperty, services.checker)
      : null

    // 获取不到类型不排序
    if (!type) return null

    // name 为属性名称
    // node 为 整个属性
    // rank 根据拿到的 type 得到排序的值
    // section：0 展开，1 普通属性，2 简写属性
    entries.push({
      node: property,
      rank: GROUP_RANK.get(classifyType(type)),
      section: property.shorthand ? 2 : 1,
      name,
    })
  }

  return entries
}

function sortableJsxEntries(node, services) {
  // 属性少于 2 个不用排序
  if (node.attributes.length < 2) return null

  const entries = []
  const pushIt = uniqueNames()

  for (const attribute of node.attributes) {
    // 展开属性放在最前面，多个展开之间保持原顺序
    if (attribute.type === "JSXSpreadAttribute") {
      entries.push({ node: attribute, section: 0 })
      continue
    }

    if (attribute.type !== "JSXAttribute") return null

    // 拿不到属性名也不排序，例如命名空间属性
    const name = pushIt(jsxAttributeName(attribute))
    if (name === null) return null

    const tsAttribute = services.esTreeNodeToTSNodeMap.get(attribute)
    const type = tsAttribute
      ? typeOfJsxAttribute(attribute, tsAttribute, services.checker)
      : null

    // 拿不到类型不排序；没有值的属性等价于 true，归入简写属性，但 value 应该为 null
    // 如果属性值是 null，attribute.value 会是一个描述对象，而不是 null，否则属性中有个可能有个空表达式，跳过处理
    if (type === null && attribute.value) return null

    // name: 属性名
    // node: 属性节点
    // rank: 按照类型排名，其中简写会当成普通对象
    // section：优先 rank，0.扩展，1.有值属性，2.简写属性
    entries.push({
      node: attribute,
      rank:
        type === null
          ? GROUP_RANK.get("ordinary")
          : GROUP_RANK.get(classifyType(type)),
      section: attribute.value ? 1 : 2,
      name,
    })
  }

  return entries
}

function sortablePatternEntries(node, services) {
  // 解构属性少于 2 个不用排序
  if (node.properties.length < 2) return null

  const entries = []
  const pushIt = uniqueNames()

  for (const property of node.properties) {
    // rest 必须保持最后，section 3 专门留给它
    if (property.type === "RestElement") {
      entries.push({ node: property, section: 3 })
      continue
    }

    if (!isNormalProperty(property)) return null

    const name = pushIt(nameOf(property.key))
    if (name === null) return null

    const tsProperty = services.esTreeNodeToTSNodeMap.get(property)
    const type = tsProperty
      ? typeOfPatternProperty(tsProperty, services.checker)
      : null

    if (!type) return null

    entries.push({
      node: property,
      rank: GROUP_RANK.get(classifyType(type)),
      section: property.shorthand ? 2 : 1,
      name,
    })
  }

  return entries
}

function sortEntries(entries) {
  return [...entries].sort((a, b) => {
    // 先按展开 → 普通属性 → 简写属性分档
    if (a.section !== b.section) return a.section - b.section
    // 多个展开、rest 之间不排序，保持原顺序
    if (a.section === 0 || a.section === 3) return 0
    // 然后根据属性类型排序，最后再根据属性名称排序
    return a.rank - b.rank || compareNames(a.name, b.name)
  })
}

// 返回 JSX 属性对应值的 TypeScript 类型；没有值的布尔属性按 true 处理。
function typeOfJsxAttribute(attribute, tsAttribute, checker) {
  // 拿不到值作为简写属性处理，这里分别从 value 和 initializer 判断
  if (!attribute.value) return null
  if (!tsAttribute?.initializer) return null

  // <Comp value={expression} />：取大括号里的表达式类型
  // 就算这样判断了也不能保证是表达式，如：<Comp value={/* comment */} />，所以需要先判断 expression 再获取表达式的类型
  if (ts.isJsxExpression(tsAttribute.initializer)) {
    return tsAttribute.initializer.expression
      ? checker.getTypeAtLocation(tsAttribute.initializer.expression)
      : null
  }

  // <Comp value="text" />：直接取字面量类型
  return checker.getTypeAtLocation(tsAttribute.initializer)
}

// 解构属性对应 TS 的 BindingElement，绑定名称的类型就是被解构出的属性值类型。
// property 是 TypeScript 的 AST 节点，由 ESLint 的 ESTree 属性节点映射得到。
//  - 例如：function Panel({ kind: selectedKind }: Props) {}
//  - 属性名是 kind，本地绑定名是 selectedKind，这里查询的是 selectedKind 的类型
//  - 例如：function Panel({ expanded }: Props) {}
//  - 此时 property.name 和属性名都是 expanded，查询到的就是 expanded 推断出的类型。
// 之后返回的 TypeScript 类型随后会交给 classifyType() 判断
function typeOfPatternProperty(property, checker) {
  return ts.isBindingElement(property)
    ? checker.getTypeAtLocation(property.name)
    : null
}

// 返回 type TypeOfPropertyResult = TypeUsed | null，见：packages/eslint-config/rules/lib/type-groups.js
function typeOfProperty(property, checker) {
  // 简写属性
  // const target = ...
  // const value = {
  //   target,
  // }
  if (ts.isShorthandPropertyAssignment(property)) {
    // property.name 相当于拿到 target，查询这个标识符位置的类型
    return checker.getTypeAtLocation(property.name)
  }
  // 普通属性赋值，拿值的类型
  // const value = {
  //   handler: () => {},
  // }
  if (ts.isPropertyAssignment(property)) {
    return checker.getTypeAtLocation(property.initializer)
  }
  // 方法属性，直接查整个 property 的类型
  // const value = {
  //   run() {},
  // }
  if (ts.isMethodDeclaration(property)) {
    return checker.getTypeAtLocation(property)
  }
  // 如果属性不是以上三种形式，例如 getter、setter 等，就返回 null
  return null
}

// 拿不到属性名也不排序，存在重复属性名也不排序
function uniqueNames() {
  const names = new Set()
  return (name) => {
    if (name === null || names.has(name)) return null
    names.add(name)
    return name
  }
}

/**
 * Enforce object property and JSX attribute ordering and destructuring rest placement.
 *
 * @type {import("eslint").Rule.RuleModule}
 */
const rule = {
  meta: {
    type: "layout",
    docs: {
      description:
        "Require spread properties first and shorthand properties last in object literals, sort object destructuring properties with rest last, and sort JSX attributes, using enum → ordinary → class → function order with A→Z within each group.",
    },
    fixable: "code",
    schema: [],
    messages: {
      unsorted:
        "Object literal properties must place spread properties first, then non-shorthand properties, then shorthand properties, followed by enum → ordinary → class → function order with A→Z within each group.",
      unsortedJsx:
        "JSX attributes must place spread attributes first, then value attributes, then valueless shorthand attributes, followed by enum → ordinary → class → function order with A→Z within each group.",
      unsortedPattern:
        "Object destructuring properties must place non-shorthand properties before shorthand properties, followed by enum → ordinary → class → function order with A→Z within each group, and rest properties last.",
      restLast: "Destructuring rest properties must be last.",
    },
  },
  // ObjectExpression 表示整个对象字面量表达式
  // const contextValue = {
  //   store,
  //   target,
  //   value,
  // }
  // VariableDeclaration
  // └─ VariableDeclarator
  //   └─ init: ObjectExpression          // 整个 { store, target, value }
  //       └─ properties: [
  //           Property { key: store, shorthand: true },
  //           Property { key: target, shorthand: true },
  //           Property { key: value, shorthand: true }
  //         ]
  create(context) {
    const services = getTypeServices(context)

    return {
      // 对象表达式 const a =：{ ... }
      ObjectExpression(node) {
        if (!services) return

        // 拿不到排序的集合不排序
        const entries = sortableEntries(node, services)
        if (!entries) return

        reportIfUnsorted(context, node, entries, "unsorted", ",")
      },
      // 组件属性
      JSXOpeningElement(node) {
        if (!services) return

        // 拿不到排序的集合不排序
        const entries = sortableJsxEntries(node, services)
        if (!entries) return

        reportIfUnsorted(context, node, entries, "unsortedJsx", "")
      },
      // 解构模式：普通属性同样排序，rest 必须最后一个
      ObjectPattern(node) {
        const entries = services ? sortablePatternEntries(node, services) : null
        if (!entries) {
          reportRestLast(context, node)
          return
        }

        const sorted = getSorted(entries)
        if (!sorted) return

        // 剔除解构进行一次排序
        const namedEntries = entries.filter((entry) => entry.section !== 3)
        const sortedNamed = getSorted(namedEntries)

        if (sortedNamed) {
          reportWithFix(context, node, entries, sorted, "unsortedPattern", ",")
          return
        }

        // 只对解构进行排序，在 js/ts 中 ...rest 必须放在最后一个，否则报错
        const restEntry = entries.find((entry) => entry.section === 3)
        context.report({
          node: restEntry ? restEntry.node : node,
          messageId: "restLast",
          fix(fixer) {
            const replacement = buildReplacement(
              node,
              entries,
              sorted,
              context.sourceCode,
              ","
            )
            if (!replacement) return null

            return fixer.replaceTextRange(replacement.range, replacement.text)
          },
        })
      },
    }
  },
}

export default rule
