"use client";

import { actions } from "astro:actions";
import { Button } from "@components/ui/button";
import { Label } from "@components/ui/label";
import { cn } from "cn";
import { X } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

interface ImageFormFieldProps {
	label: string;
	error?: string | undefined;
	value: string;
	onValueChange: (v: string) => void;
	className?: string;
	accept?: string;
}

export function ImageFormField({
	label,
	error,
	value,
	onValueChange,
	className,
	accept = "image/*",
}: ImageFormFieldProps) {
	const [preview, setPreview] = React.useState<string | null>(value || null);
	const [isUploading, setIsUploading] = React.useState(false);
	const fileInputRef = React.useRef<HTMLInputElement>(null);

	// Keep the preview in sync when the value is set from outside (e.g. edit mode).
	React.useEffect(() => {
		setPreview(value || null);
	}, [value]);

	const handleChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
		const file = e.target.files?.[0];
		if (!file) return;

		if (!file.type.startsWith("image/")) {
			toast.error("Please select an image file");
			return;
		}
		if (file.size > MAX_IMAGE_SIZE) {
			toast.error("Image must be smaller than 5 MB");
			return;
		}

		setIsUploading(true);
		const formData = new FormData();
		formData.append("file", file);

		try {
			const result = await actions.uploadImage(formData);
			if (result.error) {
				toast.error(result.error.message ?? "Failed to upload image");
			} else {
				const url = (result.data as { url: string }).url;
				setPreview(url);
				onValueChange(url);
			}
		} catch {
			toast.error("Failed to upload image");
		} finally {
			setIsUploading(false);
		}
	};

	const handleRemove = () => {
		setPreview(null);
		onValueChange("");
	};

	return (
		<div className={cn("space-y-2", className)}>
			<Label>{label}</Label>
			<div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
				<Button
					type="button"
					variant="outline"
					size="sm"
					onClick={() => fileInputRef.current?.click()}
					disabled={isUploading}
				>
					{isUploading ? "Uploading..." : "Choose image"}
				</Button>
				<input
					ref={fileInputRef}
					type="file"
					accept={accept}
					className="sr-only"
					onChange={handleChange}
					disabled={isUploading}
				/>
			</div>
			{preview && (
				<div className="relative">
					<img
						src={preview}
						alt="Image preview"
						className="max-h-48 w-auto rounded-md border border-input object-contain"
					/>
					<Button
						type="button"
						variant="destructive"
						size="icon-sm"
						className="absolute top-1 right-1"
						onClick={handleRemove}
						aria-label="Remove image"
					>
						<X className="h-3 w-3" />
					</Button>
				</div>
			)}
			{error && <p className="text-xs text-destructive">{error}</p>}
		</div>
	);
}
