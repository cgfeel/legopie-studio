export function bindingNames(pattern) {
  if (!pattern) return []

  switch (pattern.type) {
    // const { a: b, c = 1, ...rest } = obj - ["b", "c", "rest"]
    // const [x, , y = 1, ...z] = arr - ["x", "y", "z"]
    case "Identifier":
      return [pattern.name]
    // 对象则拍平对象遍历，根据属性是否为 ...rest 决定如何执行
    case "ObjectPattern":
      return pattern.properties.flatMap((property) =>
        property.type === "RestElement"
          ? bindingNames(property.argument)
          : bindingNames(property.value)
      )
    // 数组分别递归调用数组项，包括 ...rest
    case "ArrayPattern":
      return pattern.elements.flatMap((element) =>
        element ? bindingNames(element) : []
      )
    // 默认赋值，如：const { a = 1 } = obj 中的 a
    case "AssignmentPattern":
      return bindingNames(pattern.left)
    // 解构对象
    case "RestElement":
      return bindingNames(pattern.argument)
    default:
      return []
  }
}
