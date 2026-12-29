import ts from "typescript"

import { compareNames } from "./lib/compare-names.js"
import { GROUP_RANK } from "./lib/group-rank.js"
import { classifyType, getTypeServices } from "./lib/type-groups.js"

// 是属性名返回 name，是字面量返回 key 的 value，否则返回 null，例如[fn()]: 'xxx'
function nameOf(key) {
  if (key.type === "Identifier") return key.name
  if (key.type === "Literal") return String(key.value)
  return null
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

function sortableEntries(node, services) {
  // 表达式属性少于 2 个不用排序
  if (node.properties.length < 2) return null

  const entries = []
  const names = new Set()

  for (const property of node.properties) {
    // 展开属性放在最前面，多个展开之间保持原顺序
    // 在排序过程中会优先通过 section 进行排序
    if (property.type === "SpreadElement") {
      entries.push({ node: property, section: 0 })
      continue
    }

    if (
      // Property：普通属性
      property.type !== "Property" ||
      // "init"：普通属性，"get"：getter，"set"：setter
      property.kind !== "init" ||
      // 表示键是不是通过计算表达式得到的：{ [key]: 1 }
      property.computed
    ) {
      return null
    }

    // 拿不到属性名也不排序
    const name = nameOf(property.key)
    if (name === null) return null

    // 获取属性的类型
    const tsProperty = services.esTreeNodeToTSNodeMap.get(property)
    const type = tsProperty
      ? typeOfProperty(tsProperty, services.checker)
      : null

    // 获取不到类型不排序，一个对象存在重复属性不排序
    if (!type) return null
    if (names.has(name)) return null
    names.add(name)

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

/**
 * Enforce object property ordering and destructuring rest placement.
 *
 * @type {import("eslint").Rule.RuleModule}
 */
const rule = {
  meta: {
    type: "layout",
    docs: {
      description:
        "Require spread properties first, shorthand properties last, destructuring rest properties last, and enum → ordinary → class → function order with A→Z within each literal section.",
    },
    schema: [],
    messages: {
      unsorted:
        "Object literal properties must place spread properties first, then non-shorthand properties, then shorthand properties, followed by enum → ordinary → class → function order with A→Z within each group.",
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

        const sorted = [...entries].sort((a, b) => {
          // 先按展开 → 普通属性 → 简写属性分档
          if (a.section !== b.section) return a.section - b.section
          // 多个展开之间不排序，保持原顺序
          if (a.section === 0) return 0
          // 然后根据属性类型排序，最后再根据属性名称排序
          return a.rank - b.rank || compareNames(a.name, b.name)
        })

        // 如果排序后无变化不排序
        if (
          sorted.every((entry, index) => entry.node === entries[index].node)
        ) {
          return
        }

        // 只报告不修复，因为有可能破坏语序，比如 Object.keys
        context.report({ node, messageId: "unsorted" })
      },
      // 匹配的是对象，参数解构模式，当 ...rest 不是最后一个的时候报错
      ObjectPattern(node) {
        const lastIndex = node.properties.length - 1

        for (const [index, property] of node.properties.entries()) {
          if (property.type === "RestElement" && index !== lastIndex) {
            context.report({ node: property, messageId: "restLast" })
          }
        }
      },
    }
  },
}

export default rule
