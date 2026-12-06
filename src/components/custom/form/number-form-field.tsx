import * as React from "react"
import { cn } from "cn"
import { Label } from "@components/ui/label"
import { Input } from "@components/ui/input"

type NumberFormFieldProps = React.ComponentProps<typeof Input> & {
  label: string
  error?: string | undefined
  className?: string
}

export function NumberFormField({
  label,
  error,
  className,
  ...props
}: NumberFormFieldProps) {
  return (
    <div className={cn("space-y-2", className)}>
      <Label>{label}</Label>
      <Input type="number" {...props} />
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  )
}
