import { Button } from "../components/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../components/dialog"

import type { Meta, StoryObj } from "@storybook/react-vite"

const meta = {
  title: "UI/Dialog",
  component: Dialog,
  tags: ["autodocs"],
} satisfies Meta<typeof Dialog>

const Default: Story = {
  render: () => (
    <Dialog>
      <DialogTrigger render={<Button>Open provider dialog</Button>} />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Connect a provider</DialogTitle>
          <DialogDescription>
            The key stays on this machine and is encrypted at rest.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button>Save connection</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  ),
}

export { Default }

export default meta
type Story = StoryObj<typeof meta>
