import { cn } from "cn"
import { texts } from '@/texts';

import { Loader2Icon } from "lucide-react"

function Spinner({ className, ...props }: React.ComponentProps<"svg">) {
  const { shell } = texts
  return (
    <Loader2Icon data-slot="spinner" role="status" aria-label={shell.loading} className={cn("size-4 animate-spin", className)} {...props} />
  )
}

export { Spinner }
