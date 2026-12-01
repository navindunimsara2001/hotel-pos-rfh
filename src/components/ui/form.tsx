"use client"

import * as React from "react"
import { cn } from "cn"
import { Label } from "@components/ui/label"

const Form = React.forwardRef<
  HTMLFormElement,
  React.ComponentPropsWithoutRef<"form">
>(({ className, ...props }, ref) => (
  <form
    ref={ref}
    className={cn("space-y-4", className)}
    {...props}
  />
))
Form.displayName = "Form"

function FormField({
  className,
  children,
  ...props
}: React.ComponentProps<"div"> & {
  children?: React.ReactNode
}) {
  return (
    <div className={cn("space-y-2", className)} {...props}>
      {children}
    </div>
  )
}

function FormItem({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return <div className={cn("mb-4", className)} {...props} />
}

function FormLabel({
  className,
  ...props
}: React.ComponentProps<"label">) {
  return (
    <Label className={cn("text-sm font-medium", className)} {...props} />
  )
}

function FormControl({ ...props }: React.ComponentProps<"input">) {
  return <input className="h-7 w-full rounded-md border border-input bg-input/20 px-2 py-0.5 text-sm transition-colors outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:text-xs/relaxed dark:bg-input/30" {...props} />
}

function FormMessage({
  className,
  children,
  ...props
}: React.ComponentProps<"div"> & {
  children?: React.ReactNode
}) {
  return (
    <div
      className={cn("text-xs text-destructive", className)}
      {...props}
    >
      {children}
    </div>
  )
}

export {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
}
