const MAX_TERNARY_DEPTH = 1

/**
 * Limit the nesting depth of ternary expressions.
 *
 * @type {import("eslint").Rule.RuleModule}
 */
const rule = {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Disallow ternary expressions nested more than one level deep.",
    },
    schema: [],
    messages: {
      tooDeep:
        "Ternary expression depth {{depth}} exceeds the maximum of {{max}}.",
    },
  },
  create(context) {
    let depth = 0
    let maxDepth = 0

    return {
      // 只针对三元表达式
      ConditionalExpression() {
        depth += 1
        maxDepth = Math.max(maxDepth, depth)
      },
      "ConditionalExpression:exit"(node) {
        if (depth === 1 && maxDepth > MAX_TERNARY_DEPTH) {
          context.report({
            node,
            messageId: "tooDeep",
            data: {
              depth: maxDepth,
              max: MAX_TERNARY_DEPTH,
            },
          })
        }

        depth -= 1
        if (depth === 0) maxDepth = 0
      },
    }
  },
}

export default rule
