"use client";

import { Button } from "@components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@components/ui/dialog";
import * as React from "react";

interface FormDialogProps {
	open: boolean;
	isEdit: boolean;
	isValid: boolean;
	what: string;
	onClose: () => void;
	onSubmit: React.SubmitEventHandler<HTMLFormElement>;
	children: React.ReactNode;
}

export function FormDialog({ open, onClose, isEdit, isValid, what, children, onSubmit }: FormDialogProps) {
	return (
		<>
			<Dialog open={open} onOpenChange={onClose}>
				<DialogContent>
					<DialogHeader>
						<DialogTitle> {isEdit ? `Edit ${what}` : `Add ${what}`}</DialogTitle>
						<DialogDescription>
							{isEdit ? "Update" : "Enter"} the {what} details below
						</DialogDescription>
					</DialogHeader>

					<form onSubmit={onSubmit} className="space-y-5">
						{children}
						<DialogFooter>
							{" "}
							<Button type="button" variant={"outline"} onClick={onClose}>
								Cancel
							</Button>
							<Button type="submit" variant="orange" disabled={!isValid}>
								{isEdit ? "Save Changes" : `Create ${what}`}
							</Button>
						</DialogFooter>
					</form>
				</DialogContent>
			</Dialog>
		</>
	);
}
