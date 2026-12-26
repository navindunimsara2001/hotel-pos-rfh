import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@components/ui/card";
import { cn } from "cn";
import type { LucideIcon } from "lucide-react";

interface StatCardProps {
	title: string;
	value: string;
	description?: string;
	icon?: LucideIcon;
	tone?: "teal" | "orange";
	className?: string;
}

export function StatCard({ title, value, description, icon: Icon, tone = "teal", className }: StatCardProps) {
	return (
		<Card className={cn("gap-2", className)}>
			<CardHeader className="flex flex-row items-center justify-between gap-2">
				<CardTitle className="text-muted-foreground">{title}</CardTitle>
				{Icon ? (
					<span
						className={cn(
							"flex size-9 items-center justify-center rounded-lg border",
							tone === "orange"
								? "border-orange-brand/35 bg-orange-brand/25 text-orange-brand-foreground"
								: "border-teal-border bg-primary/35 text-[var(--teal-ink)]",
						)}
					>
						<Icon className="size-4" />
					</span>
				) : null}
			</CardHeader>
			<CardContent className="space-y-1">
				<div className="font-heading text-xl font-semibold tracking-tight">{value}</div>
				{description ? <CardDescription>{description}</CardDescription> : null}
			</CardContent>
		</Card>
	);
}
