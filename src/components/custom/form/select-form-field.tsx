import * as React from "react"
import { cn } from "cn"
import { Label } from "@components/ui/label"
import {
  Select,
  SelectContent,
  SelectTrigger,
  SelectValue,
} from "@components/ui/select"

type SelectFormFieldProps = React.ComponentProps<typeof Select> & {
  label: string
  error?: string | undefined
  className?: string
  placeholder?: string
  children: React.ReactNode
}

export function SelectFormField({
  label,
  error,
  className,
  placeholder,
  children,
  ...props
}: SelectFormFieldProps) {
  return (
    <div className={cn("space-y-2", className)}>
      <Label>{label}</Label>
      <Select {...props}>
        <SelectTrigger>
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>{children}</SelectContent>
      </Select>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  )
}
