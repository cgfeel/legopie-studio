import { PromptEditor } from "@legopie/ui/web/prompt-editor"
import { PromptEditorProvider } from "@legopie/ui/web/prompt-editor-context"
import { PromptEditorDock } from "@legopie/ui/web/prompt-editor-dock"
import { alibabaModels } from "@legopie/providers/catalog"

const imageModel = alibabaModels.find((model) => model.kind === "image")
const videoModel = alibabaModels.find((model) => model.kind === "video")

const frames = [
  {
    className: "frame frame--tall frame--ember",
    number: "01",
    label: "Image",
    model: "qwen-image-3.0",
    meta: "Alibaba direct",
  },
  {
    className: "frame frame--wide frame--sea",
    number: "02",
    label: "Video",
    model: "wan3.0-video-prime",
    meta: "Alibaba direct",
  },
  {
    className: "frame frame--small frame--dusk",
    number: "03",
    label: "Gateway",
    model: "optional provider",
    meta: "Bring your own",
  },
  {
    className: "frame frame--small frame--paper",
    number: "04",
    label: "Local",
    model: "single user",
    meta: "No account",
  },
  {
    className: "frame frame--wide frame--moss",
    number: "05",
    label: "Keys",
    model: "stored by you",
    meta: "Direct or shared",
  },
  {
    className: "frame frame--tall frame--cobalt",
    number: "06",
    label: "Workbench",
    model: "images + motion",
    meta: "One desk",
  },
]

export default function HomePage() {
  return (
    <PromptEditorProvider>
      <main className="page">
        <div className="grain" aria-hidden="true" />

        <header className="masthead">
          <div className="brand">
            <span className="brand-mark" aria-hidden="true">
              <span />
              <span />
            </span>
            <span className="brand-name">Legopie</span>
            <span className="brand-sub">Studio</span>
          </div>
          <div className="masthead-meta">
            <span className="live-dot" aria-hidden="true" />
            <span>Local runtime</span>
            <span className="meta-divider" aria-hidden="true" />
            <span>Foundation 0.0.0</span>
          </div>
        </header>

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-[82px] h-[680px] overflow-hidden"
        >
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,rgba(228,182,92,0.16),transparent_52%),radial-gradient(ellipse_at_82%_36%,rgba(139,224,195,0.06),transparent_34%)]" />
          <div
            className="absolute inset-0 opacity-25"
            style={{
              backgroundImage:
                "radial-gradient(circle, rgba(242,237,222,0.16) 1px, transparent 0)",
              backgroundSize: "22px 22px",
              maskImage:
                "radial-gradient(ellipse at 50% 30%, black, transparent 72%)",
              WebkitMaskImage:
                "radial-gradient(ellipse at 50% 30%, black, transparent 72%)",
            }}
          />
        </div>

        <section
          className="relative z-[2] flex flex-col items-center gap-6 pt-16 pb-14"
          aria-labelledby="create-title"
        >
          <div className="flex w-full max-w-2xl flex-col items-center text-center">
            <h2
              id="create-title"
              className="max-w-3xl font-heading text-4xl leading-[0.95] tracking-[-0.04em] text-foreground sm:text-5xl"
            >
              What do you want to{" "}
              <em className="text-primary italic">create</em>?
            </h2>
            <div
              className="mt-5 inline-flex rounded-full border border-white/10 bg-white/[0.035] p-1 text-sm shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]"
              role="group"
              aria-label="Workspace mode"
            >
              <button
                type="button"
                aria-pressed="true"
                className="rounded-full bg-white/[0.08] px-4 py-1.5 text-foreground"
              >
                Generate
              </button>
              <button
                type="button"
                disabled
                title="Canvas is coming later"
                className="rounded-full px-4 py-1.5 text-white/35"
              >
                Canvas
              </button>
            </div>
          </div>

          <PromptEditor
            imageModel={imageModel?.displayName ?? "Qwen-Image 3.0"}
            videoModel={videoModel?.displayName ?? "Wan 3.0 Video Prime"}
          />
        </section>

        <section className="hero" aria-labelledby="hero-title">
          <div className="hero-copy">
            <p className="eyebrow">Local-first media studio</p>
            <h1 id="hero-title">
              The studio is local.
              <br />
              <em>The keys are yours.</em>
            </h1>
            <p className="lede">
              Generate images and video through the providers you choose —
              direct, or through a gateway you run yourself.
            </p>

            <div className="command">
              <span className="command-prompt" aria-hidden="true">
                $
              </span>
              <code>npx @legopie/studio@latest web</code>
              <span className="command-note">no account required</span>
            </div>

            <dl className="signals">
              <div>
                <dt>Image</dt>
                <dd>{imageModel?.displayName ?? "Qwen-Image 3.0"}</dd>
              </div>
              <div>
                <dt>Video</dt>
                <dd>{videoModel?.displayName ?? "Wan 3.0 Video Prime"}</dd>
              </div>
              <div>
                <dt>Route</dt>
                <dd>Direct or gateway</dd>
              </div>
            </dl>
          </div>

          <div className="sheet-wrap">
            <div className="sheet-head">
              <span>Contact sheet / 06</span>
              <span>Local profile</span>
            </div>
            <div className="sheet" aria-hidden="true">
              {frames.map((frame) => (
                <div key={frame.number} className={frame.className}>
                  <div className="frame-image" />
                  <div className="frame-top">
                    <span>{frame.number}</span>
                    <span>{frame.label}</span>
                  </div>
                  <div className="frame-bottom">
                    <span>{frame.model}</span>
                    <span>{frame.meta}</span>
                  </div>
                </div>
              ))}
            </div>
            <div className="sheet-foot">
              <span>Cut from one desk</span>
              <span>Direct providers · Optional gateway</span>
            </div>
          </div>
        </section>

        <footer className="footer">
          <span>Legopie Studio</span>
          <span>Image, motion, and the keys that make them.</span>
        </footer>
      </main>
      <PromptEditorDock>
        <PromptEditor
          presentation="docked"
          imageModel={imageModel?.displayName ?? "Qwen-Image 3.0"}
          videoModel={videoModel?.displayName ?? "Wan 3.0 Video Prime"}
        />
      </PromptEditorDock>
    </PromptEditorProvider>
  )
}
