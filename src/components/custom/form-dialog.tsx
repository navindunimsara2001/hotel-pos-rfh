"use client";

import * as React from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@components/ui/dialog";
import { Button } from "@components/ui/button";

interface FormDialogProps {
  open: boolean;
  isEdit: boolean;
  isValid: boolean;
  what: string;
  onClose: () => void;
  onSubmit: React.SubmitEventHandler<HTMLFormElement>;
  children: React.ReactNode;
}

export function FormDialog({
  open,
  onClose,
  isEdit,
  isValid,
  what,
  children,
  onSubmit
}: FormDialogProps) {
  return (
    <>

      <Dialog open={open} onOpenChange={onClose}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {" "}
              {isEdit ? `Edit ${what}` : `Add ${what}`}
            </DialogTitle>
            <DialogDescription>
              {isEdit ? "Update" : "Enter"} the dish details below
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={(e) => {
            console.log(e);
            onSubmit(e)
          }} className="space-y-4">
            {children}
            <DialogFooter>
              {" "}
              <Button type="button" variant={"outline"} onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" disabled={!isValid}>
                {isEdit ? "Save Changes" : `Create ${what}`}
              </Button>
            </DialogFooter>
          </form>

          </DialogContent>
      </Dialog>
    </>
  );
}
