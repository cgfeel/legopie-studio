import { createLucideIcon } from "lucide-react"

/**
 * 实心播放三角（作品轮播的播放键用）。
 *
 * 路径取自演示首页 `homepage.js` 的 `paths.play`：一个**纯填充**的三角，
 * `fill=currentColor` + `stroke=none`，所以根 svg 上 lucide 默认的 `fill=none`
 * 与 `stroke-width` 对它都不生效 —— 不需要、也不要再传 `strokeWidth`。
 *
 * 与 lucide 自带的 `Play` 的区别：那个是描边三角（内部留空），小尺寸下会显得细；
 * 这里要的是「按下即实心」的播放键，跟暂停的方块图标才配得平。
 */
const PlayStroke = createLucideIcon("play-stroke", [
  [
    "path",
    {
      d: "m8 5 11 7-11 7z",
      fill: "currentColor",
      key: "play-stroke",
      stroke: "none",
    },
  ],
])

/**
 * 反向播放三角（`PlayStroke` 的左右镜像，尖角朝左）。
 *
 * 按 24 视窗的竖直中轴 `x = 12` 镜像路径：原三角三个顶点 `(8,5) / (19,12) / (8,19)`
 * 对应 `(16,5) / (5,12) / (16,19)`，没有用 CSS `scaleX(-1)`，所以描边、填充和尺寸仍按
 * 图标自身的坐标系绘制。同样是纯填充三角，不要再传 `strokeWidth`。
 */
const PlayStrokeReverse = createLucideIcon("play-stroke-reverse", [
  [
    "path",
    {
      d: "m16 5-11 7 11 7z",
      fill: "currentColor",
      key: "play-stroke-reverse",
      stroke: "none",
    },
  ],
])

/**
 * 实心暂停（两根竖条），配 `PlayStroke` 用在同一个播放开关上。
 *
 * lucide 自带的 `Pause` 是描边版本，和实心三角摆在一起线重对不上；
 * 两条 3×13 的圆角矩形在 24 视窗里，按 18px 渲染时约等于演示稿的 2px 双竖条。
 */
const PauseStroke = createLucideIcon("pause-stroke", [
  [
    "rect",
    {
      fill: "currentColor",
      height: "13",
      key: "pause-bar-left",
      rx: "1",
      stroke: "none",
      width: "3",
      x: "7.5",
      y: "5.5",
    },
  ],
  [
    "rect",
    {
      fill: "currentColor",
      height: "13",
      key: "pause-bar-right",
      rx: "1",
      stroke: "none",
      width: "3",
      x: "13.5",
      y: "5.5",
    },
  ],
])

/**
 * 视频播放（PixVerse 侧边栏图标，取自 https://app.pixverse.ai/）。
 *
 * 源图是 16×16 视窗、单条 `evenodd` 路径：顶部横条 + 圆角卡片 + 镂空播放三角。
 * 这里按 16→24 等比缩放，并把它居中到 lucide 的 24 视窗。
 */
const VideoPlay = createLucideIcon("video-play", [
  [
    "path",
    {
      d: "M2.667 2.5a.5.5 0 01.5-.5h9.666a.5.5 0 110 1H3.167a.5.5 0 01-.5-.5M1.333 6.167a2.5 2.5 0 012.5-2.5h8.334a2.5 2.5 0 012.5 2.5V11.5a2.5 2.5 0 01-2.5 2.5H3.833a2.5 2.5 0 01-2.5-2.5zm5.613.551a.5.5 0 01.526.052l2.166 1.667a.5.5 0 010 .793l-2.166 1.666a.5.5 0 01-.805-.396V7.167a.5.5 0 01.279-.449",
      fill: "currentColor",
      fillRule: "evenodd",
      key: "video-play",
      stroke: "none",
      transform: "translate(12 12) scale(1.5) translate(-8 -8)",
    },
  ],
])

/**
 * PixVerse 创作页视频分类的 5 个模式图标（取自 https://app.pixverse.ai/）。
 *
 * 对应图标下的文字：Image & Text / Reference / Transition / Template / Edit。
 * 沿用源图的 24×24 视窗与 `currentColor`，部分子路径带 `fill-opacity: .6`。
 */
const ImageText = createLucideIcon("image-text", [
  [
    "path",
    {
      d: "M12 2c4.714 0 7.07 0 8.535 1.465C22 4.929 22 7.286 22 12l-.002 1H19.61a6 6 0 00-4.243 1.758l-.61.61A6 6 0 0013 19.61v2.388L12 22c-4.714 0-7.07 0-8.535-1.465C2 19.071 2 16.714 2 12s0-7.07 1.465-8.535C4.929 2 7.286 2 12 2m-1.013 6.274C9.994 7.6 8.5 8.228 8.5 9.538v4.924c0 1.31 1.494 1.94 2.487 1.264l3.62-2.462a1.518 1.518 0 00.158-2.405l-.159-.123z",
      fill: "currentColor",
      key: "image-text-1",
      stroke: "none",
    },
  ],
  [
    "path",
    {
      d: "M18.328 15.129c.05-.172.294-.172.344 0l.322 1.102c.25.856.92 1.524 1.775 1.775l1.102.322c.172.05.172.294 0 .344l-1.102.322a2.61 2.61 0 00-1.775 1.775l-.322 1.102c-.05.172-.294.172-.344 0l-.322-1.102a2.61 2.61 0 00-1.775-1.775l-1.102-.322c-.172-.05-.172-.294 0-.344l1.102-.322a2.61 2.61 0 001.775-1.775z",
      fill: "currentColor",
      key: "image-text-2",
      stroke: "none",
    },
  ],
])

const Reference = createLucideIcon("reference", [
  [
    "path",
    {
      d: "M19.807 5.606a1.8 1.8 0 011.026 1.62v9.547c0 .689-.398 1.317-1.026 1.62l-7.086 3.422a1.86 1.86 0 01-1.622-.002l-7.022-3.418a1.8 1.8 0 01-1.021-1.618V7.223a1.8 1.8 0 011.021-1.618l7.022-3.418a1.86 1.86 0 011.622-.002zm-2.448 4.17a.864.864 0 00.37-1.175.89.89 0 00-1.196-.364l-4.623 2.4-4.619-2.4a.89.89 0 00-1.195.363.863.863 0 00.369 1.176l4.563 2.372v5.55c0 .481.396.871.885.871s.885-.39.885-.87v-5.554z",
      fill: "currentColor",
      fillRule: "evenodd",
      key: "reference-1",
      stroke: "none",
    },
  ],
])

const Transition = createLucideIcon("transition", [
  [
    "path",
    {
      d: "m18.744 11.52-5.185-6.459a1.028 1.028 0 00-1.616-.012l-5.331 6.46a1.19 1.19 0 000 1.502l5.332 6.444c.43.518 1.192.513 1.614-.012l5.185-6.444a1.19 1.19 0 000-1.478",
      fill: "currentColor",
      fillOpacity: ".6",
      key: "transition-1",
      stroke: "none",
    },
  ],
  [
    "path",
    {
      d: "M1.269 13.002a1.186 1.186 0 010-1.504l6.779-8.116a1.027 1.027 0 011.598 0l6.779 8.116c.358.43.358 1.075 0 1.504l-6.78 8.117a1.027 1.027 0 01-1.597 0zM19.5 2c.394 0 .715.32.715.714v1.072h1.071a.714.714 0 010 1.428h-1.071v1.072a.715.715 0 01-1.429 0V5.214h-1.072a.714.714 0 010-1.428h1.072V2.714c0-.394.32-.714.714-.714",
      fill: "currentColor",
      key: "transition-2",
      stroke: "none",
    },
  ],
])

const Template = createLucideIcon("template", [
  [
    "path",
    {
      d: "M10.946 2.415c.162-.553.946-.553 1.108 0l.713 2.438a8.66 8.66 0 005.88 5.88l2.438.713c.553.162.553.946 0 1.108l-2.439.713a8.66 8.66 0 00-5.879 5.88l-.713 2.438c-.162.553-.946.553-1.108 0l-.713-2.439a8.66 8.66 0 00-5.88-5.879l-2.438-.713c-.553-.162-.553-.946 0-1.108l2.438-.713a8.66 8.66 0 005.88-5.88z",
      fill: "currentColor",
      key: "template-1",
      stroke: "none",
    },
  ],
  [
    "path",
    {
      d: "M19.389 16.183c.043-.148.252-.148.294 0l.277.945a2.24 2.24 0 001.52 1.52l.946.277c.147.043.147.252 0 .295l-.945.276a2.24 2.24 0 00-1.521 1.52l-.277.946a.153.153 0 01-.294 0l-.277-.945a2.24 2.24 0 00-1.52-1.521l-.945-.276a.154.154 0 010-.295l.945-.277a2.24 2.24 0 001.52-1.52z",
      fill: "currentColor",
      fillOpacity: ".6",
      key: "template-2",
      stroke: "none",
    },
  ],
])

const VideoEdit = createLucideIcon("video-edit", [
  [
    "path",
    {
      d: "M12 2c4.714 0 7.07 0 8.535 1.465C22 4.929 22 7.286 22 12l-.002 1H19.61a6 6 0 00-4.243 1.758l-.61.61A6 6 0 0013 19.61v2.388L12 22c-4.714 0-7.07 0-8.535-1.465C2 19.071 2 16.714 2 12s0-7.07 1.465-8.535C4.929 2 7.286 2 12 2m-1.013 6.274C9.994 7.6 8.5 8.228 8.5 9.538v4.924c0 1.31 1.494 1.94 2.487 1.264l3.62-2.462a1.518 1.518 0 00.158-2.405l-.159-.123z",
      fill: "currentColor",
      key: "video-edit-1",
      stroke: "none",
    },
  ],
  [
    "path",
    {
      d: "M16.926 20.57a.5.5 0 01-.232.131l-1.644.411a.3.3 0 01-.364-.364l.412-1.643a.5.5 0 01.13-.232l3.235-3.235 1.698 1.697zm4.18-5.596a1 1 0 010 1.415l-.273.271-1.696-1.696.274-.273a1 1 0 011.413 0z",
      fill: "currentColor",
      key: "video-edit-2",
      stroke: "none",
    },
  ],
])

export {
  ImageText,
  PauseStroke,
  PlayStroke,
  PlayStrokeReverse,
  Reference,
  Template,
  Transition,
  VideoEdit,
  VideoPlay,
}
