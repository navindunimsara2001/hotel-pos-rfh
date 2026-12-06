import * as React from "react"
import { cn } from "cn"
import { Label } from "@components/ui/label"
import { Checkbox } from "@components/ui/checkbox"

type CheckboxFormFieldProps = React.ComponentProps<typeof Checkbox> & {
  label: string
  error?: string | undefined
  className?: string
}

export function CheckboxFormField({
  label,
  error,
  className,
  checked,
  onCheckedChange,
  ...props
}: CheckboxFormFieldProps) {
  return (
    <div className={cn("space-y-2 flex items-start gap-2", className)}>
      <Checkbox
        checked={checked}
        onCheckedChange={onCheckedChange}
        {...props}
      />
      <div>
        <Label className="text-sm font-medium cursor-pointer select-none">
          {label}
        </Label>
        {error && <p className="text-xs text-destructive">{error}</p>}
      </div>
    </div>
  )
}
