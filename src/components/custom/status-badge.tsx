import { cn } from "cn";

const POSITIVE = new Set(["PAID", "ACTIVE", "CHECKED_IN", "CONFIRMED", "COMPLETED", "SERVED", "YES"]);
const WARNING = new Set(["OPEN", "PENDING", "PREPARING", "PARTIALLY_PAID", "CHECKED_OUT", "IN_PROGRESS", "RESIDENT"]);
const NEGATIVE = new Set(["VOID", "CANCELLED", "INACTIVE", "NO"]);

export function StatusBadge({ value, className }: { value: string; className?: string }) {
	const key = value.toUpperCase();
	const tone = POSITIVE.has(key)
		? "border-primary/45 bg-primary/30 text-[var(--teal-ink)]"
		: WARNING.has(key)
			? "border-orange-brand/45 bg-orange-brand/25 text-orange-brand-foreground"
			: NEGATIVE.has(key)
				? "border-destructive/35 bg-destructive/10 text-destructive"
				: "border-border bg-secondary text-secondary-foreground";

	return (
		<span
			className={cn("inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium", tone, className)}
		>
			{value.replace(/_/g, " ")}
		</span>
	);
}
