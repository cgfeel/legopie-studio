import { Button } from "../components/button"
import { CenterToast, toast, Toaster } from "../web/toast"

import type { Meta, StoryObj } from "@storybook/react-vite"

const meta = {
  title: "Web/Toast",
  component: CenterToast,
  tags: ["autodocs"],
} satisfies Meta<typeof CenterToast>

// Center: put the triggers at the bottom so queued toasts do not cover them.
const Center: Story = {
  render: () => (
    <>
      <CenterToast />
      <div className="fixed inset-x-0 bottom-6 flex flex-wrap justify-center gap-3">
        <Triggers />
      </div>
    </>
  ),
}

// Bottom right: the baseline Toaster, verifying the extended toast export works there too.
const BottomRight: Story = {
  render: () => (
    <>
      <Toaster />
      <div className="flex min-h-screen flex-wrap items-center justify-center gap-3">
        <Triggers />
      </div>
    </>
  ),
}

function Triggers() {
  return (
    <>
      <Button
        onClick={() =>
          toast.add({ title: "Saved", description: "Your changes are live." })
        }
      >
        Default toast
      </Button>
      <Button
        variant="destructive"
        onClick={() =>
          toast.add({
            title: "Action failed",
            description: "Please try again.",
          })
        }
      >
        Error toast
      </Button>
      <Button
        variant="outline"
        onClick={() => toast.add({ title: "Stays open", timeout: 0 })}
      >
        No auto-dismiss
      </Button>
      <Button
        variant="secondary"
        onClick={() => {
          toast.add({ title: "First toast" })
          toast.add({ title: "Second toast" })
          toast.add({ title: "Third toast" })
        }}
      >
        Queue three
      </Button>
    </>
  )
}

export { BottomRight, Center }

export default meta
type Story = StoryObj<typeof meta>
