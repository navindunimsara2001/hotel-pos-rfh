import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@components/ui/card";
import { cn } from "cn";
import type { LucideIcon } from "lucide-react";

interface StatCardProps {
	title: string;
	value: string;
	description?: string;
	icon?: LucideIcon;
	className?: string;
}

export function StatCard({ title, value, description, icon: Icon, className }: StatCardProps) {
	return (
		<Card className={cn("gap-2", className)}>
			<CardHeader className="flex flex-row items-center justify-between gap-2">
				<CardTitle className="text-muted-foreground">{title}</CardTitle>
				{Icon ? <Icon className="size-4 text-muted-foreground" /> : null}
			</CardHeader>
			<CardContent className="space-y-1">
				<div className="font-heading text-xl font-semibold tracking-tight">{value}</div>
				{description ? <CardDescription>{description}</CardDescription> : null}
			</CardContent>
		</Card>
	);
}
