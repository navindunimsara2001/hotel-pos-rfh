import { cva } from "class-variance-authority";
import { cn } from "cn";

const POSITIVE = new Set(["PAID", "ACTIVE", "CHECKED_IN", "CONFIRMED", "COMPLETED", "SERVED", "YES"]);
const WARNING = new Set(["OPEN", "PENDING", "PREPARING", "PARTIALLY_PAID", "CHECKED_OUT", "IN_PROGRESS", "RESIDENT"]);
const NEGATIVE = new Set(["VOID", "CANCELLED", "INACTIVE", "NO"]);

const statusBadge = cva("inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium", {
	variants: {
		tone: {
			positive: "border-primary/45 bg-primary/30 text-[var(--teal-ink)]",
			warning: "border-orange-brand/45 bg-orange-brand/25 text-orange-brand-foreground",
			negative: "border-destructive/35 bg-destructive/10 text-destructive",
			default: "border-border bg-secondary text-secondary-foreground",
		},
	},
	defaultVariants: {
		tone: "default",
	},
});

export function StatusBadge({ value, className }: { value: string; className?: string }) {
	const key = value.toUpperCase();
	const tone = POSITIVE.has(key)
		? "positive"
		: WARNING.has(key)
			? "warning"
			: NEGATIVE.has(key)
				? "negative"
				: "default";

	return (
		<span className={cn(statusBadge({ tone }), className)}>
			{value.replace(/_/g, " ")}
		</span>
	);
}
