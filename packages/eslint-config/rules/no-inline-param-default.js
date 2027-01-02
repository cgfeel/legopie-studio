const ALLOCATED_KINDS = {
  ArrayExpression: "array",
  ArrowFunctionExpression: "function",
  CallExpression: "call result",
  ClassExpression: "class",
  FunctionExpression: "function",
  NewExpression: "object from new",
  ObjectExpression: "object",
  TaggedTemplateExpression: "tagged template result",
}

// 查出 “会产生新引用”的表达式类型，查出的类型都要往上报告，否则其他类型都放行
// 除非业务 allow 了
function collectAllocated(node) {
  if (!node) return []
  switch (node.type) {
    // AwaitExpression：= await x，递归检查 argument
    // ChainExpression：可选链 = a?.b / ()?.b，递归检查 expression
    //  - 需要说明的是，这里不会判断 a?.b 的值，而是根据 expression 层层排查是否通过方法调用
    //  - 只要是通过 CallExpression 方法调用的情况一律视为动态调用，抛 error
    // TSAsExpression：= x as T，递归检查 expression
    //  - 和 ChainExpression 一样，同样检查 x 是否为 CallExpression
    // TSNonNullExpression：= x!，同上递归检查 expression
    // TSSatisfiesExpression： = x satisfies T，同上递归检查 expression
    // TSTypeAssertion：= <T>x 这种尖括号断言，递归检查 expression
    //  - 这种断言方式只能用于非 tsx 中，和  <T>x 和 x as T 是一样的
    // UnaryExpression：= !x、-x、typeof x、void x 等，递归检查 argument
    //  - 值分别对应：boolean, 取反, string, undefined
    case "AwaitExpression":
    case "ChainExpression":
    case "TSAsExpression":
    case "TSNonNullExpression":
    case "TSSatisfiesExpression":
    case "TSTypeAssertion":
    case "UnaryExpression":
      return collectAllocated(node.expression ?? node.argument)
    // BinaryExpression：二元运算，如 +、-、*、/、===、!==、<、>、in、instanceof 等
    // 下面列子中 left 是 AssignmentPattern，只看右侧
    //  - function f(x = a + b) {}        // BinaryExpression，两边都是 Identifier，放行
    //  - function f(x = a === DEFAULT) {} // BinaryExpression，放行
    //  - function f(x = make() + 1) {}    // BinaryExpression，left 是 CallExpression，报错 make()
    //  - function f(x = a in obj) {}      // BinaryExpression，放行
    // LogicalExpression：逻辑运算，只有 &&、||、?? 三种。例如 a && b、a || DEFAULT、a ?? {}。
    //  - function f(x = a ?? {}) {}       // LogicalExpression，right 是 ObjectExpression，报错 {}
    //  - function f(x = a || make()) {}   // LogicalExpression，报错 make()
    //  - function f(x = a && DEFAULT) {}  // LogicalExpression，放行
    // 这里对 right 的左右两边都 left 和 right ，意思就是运算符两边
    // 如果说是  a + c + e 这种情况就多次递归 BinaryExpression
    case "BinaryExpression":
    case "LogicalExpression":
      return [
        ...collectAllocated(node.left),
        ...collectAllocated(node.right),
      ]
    // AssignmentExpression 表示赋值表达式，例如 b = {}、b = make()、obj.x = [] 等。
    // 下面几个例子都可以理解为 a = xxx 同时赋值了一个 b，所以这里取右边类型判断
    //  - function f(a = (b = {})) {}    // right 是 {}，报错
    //  - function f(a = (b = make())) {} // right 是 make()，报错
    //  - function f(a = (b = DEFAULT)) {} // right 是 Identifier，放行
    case "AssignmentExpression":
      return collectAllocated(node.right)
    // 是三元表达式 cond ? a : b，节点分为三部分，规则会对这三部分都递归调用 collectAllocated，然后把结果合并。
    //  - function f(x = cond ? {} : []) {}         // 报 {} 和 []
    //  - function f(x = cond ? DEFAULT : OTHER) {} // 放行
    //  - function f(x = check() ? {} : DEFAULT) {} // check() 报错，{} 报错
    // 连 test 也检查，是因为 check() 会在每次调用默认值时执行，同样可能产生新引用或调用。
    case "ConditionalExpression":
      return [
        ...collectAllocated(node.test),
        ...collectAllocated(node.consequent),
        ...collectAllocated(node.alternate),
      ]
    // 逗号表达式 a, b, c 这种结构，node.expressions 是一个表达式数组，每个元素按从左到右的顺序执行
    //  - function f(x = (a, a in { test:1  })) {}          // 报 {}
    //  - 规则递归 SequenceExpression 的每一项，在第二项里看到 BinaryExpression（in），再检查 right 的 { test: 1 }；
    //  - 它是每次调用都会新建的对象，因此报错。
    //  - function f(x = (make(), DEFAULT)) {} // 报 make()（虽然它的结果被丢弃）
    //  - 相当于没有提供参数 x 的时候，默认调用一次函数 make，然后默认赋值 DEFAULT 给 x
    //  - function f(x = (a = 1, b = 2, a + b)) {} 
    //  - 这里三项都是赋值表达式或二元表达式（BinaryExpression），没有对象字面量、函数调用等；规则递归检查每一部分后都返回空，因此放行。
    //  - 前置条件是 a、b 在作用域里已声明（通常是外层变量）。
    case "SequenceExpression":
      return node.expressions.flatMap((expression) =>
        collectAllocated(expression)
      )
    // 属性访问，比如 obj.prop、obj[key]、obj?.prop。它有两个子节点
    //  - node.object：总是检查，因为对象表达式可能包含新建引用或调用，如 getDefaults().value
    //  - node.property：只在 computed 为 true（方括号 obj[key]）时检查；点号访问的 prop 只是属性名，不是表达式，不需要检查
    // 例子：
    //  - function f(x = DEFAULTS.value) {}        // 放行，object 是 Identifier
    //  - function f(x = getDefaults().value) {}   // 报错，object 是 CallExpression
    //  - function f(x = items[index]) {}          // 放行，两边都是 Identifier
    //  - function f(x = items[getIndex()]) {}     // 报错，computed property 是 CallExpression
    //  - function f(x = {}.value) {}              // 报错，object 是 ObjectExpression
    case "MemberExpression":
      return [
        ...collectAllocated(node.object),
        ...(node.computed ? collectAllocated(node.property) : []),
      ]
    // 字面量，包括数字、字符串、布尔、null，以及正则表达式
    //  - 通字面量都是原始值，赋值不会产生引用问题，返回 [] 放行；
    //  - 正则字面量 /abc/ 每次求值都会创建一个新的 RegExp 对象，所以 node.regex 为真时返回该节点并报错。
    case "Literal":
      return node.regex ? [node] : []
    // 匹配到的类型都是“默认值每次求值都会产生新引用”的表达式类型，因此被报告；否则放行。 
    default:
      return ALLOCATED_KINDS[node.type] ? [node] : []
  }
}

// 传递过来的一定是方法中的某一项参数，以下是所有参数，然后将其拍平成参数数组集合返回
// [
//   { type: "Identifier", name: "a" },
//   { type: "ObjectPattern", properties: [...] },       // { b = 1 }: Props 整体是一个参数
//   { type: "AssignmentPattern", left: ..., right: ... }, // items = []
//   { type: "RestElement", argument: ... },              // ...rest
// ]
function collectAssignmentPatterns(pattern) {
  if (!pattern) return []
  switch (pattern.type) {
    // 默认赋值，如：a = 1，也有可能会是 { a = 1 } = {}
    // 无论哪种情况都递归 left，再根据 left 返回的结果拍平
    // 注意，即便会递归 left，依旧会返回最：外层 AssignmentPattern({ a } = {})
    // 因为整个参数有可能都是默认赋值
    case "AssignmentPattern":
      return [pattern, ...collectAssignmentPatterns(pattern.left)]
    // 当形参节点本身是对象解构 { ... }，将对象每一个属性拍平递归
    // 属性需要根据是否是解构类型区分 pattern
    case "ObjectPattern":
      return pattern.properties.flatMap((property) =>
        collectAssignmentPatterns(
          property.type === "RestElement"
            ? property.argument
            : property.value
        )
      )
    // 当形参节点本身是对象解构 [ ... ]，将数组每一个项拍平递归
    case "ArrayPattern":
      return pattern.elements.flatMap((element) =>
        collectAssignmentPatterns(element)
      )
    // 当形参是 ...rest 的时候，递归参数
    case "RestElement":
      return collectAssignmentPatterns(pattern.argument)
    // 在构造函数参数前写了 private、public、protected、readonly 或 override 中的任意一个时
    case "TSParameterProperty":
      return collectAssignmentPatterns(pattern.parameter)
    // 其他情况一律不检查，如 function f (this: Foo, a) 中的参数 a, this: Foo 等
    // 也包括从 AssignmentPattern 拿到的 left 在上述 case 无法匹配的时候返回空数组
    default:
      return []
  }
}

/**
 * A parameter default is evaluated on every call. Reference values created
 * inline there therefore get a fresh identity each time, which invalidates
 * effect and memo dependencies. Require constants or stable references instead.
 *
 * @type {import("eslint").Rule.RuleModule}
 */
const rule = {
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Disallow parameter defaults that create a new reference on every call.",
    },
    schema: [
      {
        type: "object",
        properties: {
          allow: {
            type: "array",
            items: { type: "string" },
            uniqueItems: true,
          },
        },
        additionalProperties: false,
      },
    ],
    messages: {
      inlineDefault:
        'Default for "{{name}}" creates a new {{kind}} on every call. Use a module constant or another stable reference instead.',
    },
  },
  create(context) {
    // sourceCode 用于通过 node，例如 pattern.right 捕获具体代码
    // allow 将业务提交过来的正则转换成允许的代码段，例如 `["^Object\\.freeze\\("]` 允许所有 Object.freeze( 开头的代码段 
    const sourceCode = context.sourceCode
    const allow = (context.options[0]?.allow ?? []).map(
      (pattern) => new RegExp(pattern)
    )

    function checkAssignmentPattern(pattern) {
      // 将每一个值右侧的值类型拿到，如果没有任何匹配到，放行
      const candidates = collectAllocated(pattern.right)
      if (candidates.length === 0) return

      // 如果默认值左边的绑定是 Identifier（比如 a = {}），name 就是变量名 a。
      // 如果左边是解构模式（比如 ({ a } = {}) 或 ([a] = [])），name 会取 pattern.left 的源码文本，也就是 "{ a }" 或 "[a]"
      // 仅用于让报错信息能指出是哪个参数。
      const name =
        pattern.left.type === "Identifier"
          ? pattern.left.name
          : sourceCode.getText(pattern.left)

      for (const candidate of candidates) {
        // 遍历返回的，会生成引用的表达式类型，拿到代码，看是否在允许的范围，剔除掉
        const text = sourceCode.getText(candidate)
        const allowed = allow.some((regex) => {
          // 复位正则的搜索位置。如果在 allow 中传入的正则带 g 或 y 标志，
          // test() 会更新 lastIndex；不复位的话，后续调用会从上次结束的位置继续匹配，可能漏报
          regex.lastIndex = 0
          return regex.test(text)
        })
        if (allowed) continue

        // 这里的 data 用于填充 inlineDefault 占位符，name 变量名，kind 类型
        context.report({
          node: candidate,
          messageId: "inlineDefault",
          data: {
            kind: kindFor(candidate),
            name,
          },
        })
      }
    }

    function checkFunction(node) {
      // 核心是为了处理解构形参：形参本身是 ObjectPattern（{...}）或 ArrayPattern（[...]）时
      // 默认值位于解构内部的属性里；不进入解构结构，就找不到这些默认值。
      for (const pattern of node.params.flatMap((param) =>
        collectAssignmentPatterns(param)
      )) {
        checkAssignmentPattern(pattern)
      }
    }

    return {
      // 箭头函数，如 const C = ({ value = {} }) => null、useMemo(() => ..., [])
      ArrowFunctionExpression: checkFunction,
      // 函数声明，如 function PromptEditor({ defaultValue = {} }) {}
      FunctionDeclaration: checkFunction,
      // 函数表达式，通常出现在赋值或调用参数中，如 const C = function ({ value = {} }) {}；
      // 对象字面量中的方法、class 的方法和 constructor 在 ESTree 里也是 FunctionExpression，因此也会被覆盖
      FunctionExpression: checkFunction,
    }
  },
}

function kindFor(node) {
  if (node.type === "Literal" && node.regex) return "regular expression"
  return ALLOCATED_KINDS[node.type]
}

export default rule
