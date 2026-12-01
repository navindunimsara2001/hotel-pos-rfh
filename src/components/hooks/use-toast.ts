"use client"

import * as React from "react"
import { toast as sonnerToast, type ToastT as SonnerToast } from "sonner"

type ToastProps = Partial<Pick<SonnerToast, "id">> & Omit<SonnerToast, "description" | "id"> & {
  description?: string
}

function useToast() {
  const toast = React.useCallback(
    (props: ToastProps) => {
      return sonnerToast(props.description ?? "", {
        ...props,
        description: props.description,
      })
    },
    [],
  )

  return { toast }
}

export { useToast, type ToastProps }
