"use client";

import { ThemeProvider } from "@components/theme/theme-provider";
import { Button } from "@components/ui/button";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import * as React from "react";
import { toast } from "sonner";

function ThemeToggleButton() {
	const { resolvedTheme, setTheme } = useTheme();
	const [mounted, setMounted] = React.useState(false);

	React.useEffect(() => {
		setMounted(true);
	}, []);

	const isDark = resolvedTheme === "dark";

	const handleToggle = () => {
		const next = isDark ? "light" : "dark";
		setTheme(next);
		window.dispatchEvent(new CustomEvent("hotel-pos-theme-change", { detail: next }));
		toast.success(`${next === "dark" ? "Dark" : "Light"} mode enabled`);
	};

	return (
		<Button
			type="button"
			variant="ghost"
			size="icon-sm"
			onClick={handleToggle}
			aria-label={mounted ? `Switch to ${isDark ? "light" : "dark"} mode` : "Toggle theme"}
			title={mounted ? `Switch to ${isDark ? "light" : "dark"} mode` : "Toggle theme"}
			className="text-muted-foreground hover:text-[var(--teal-ink)]"
		>
			{mounted ? isDark ? <Sun /> : <Moon /> : <span className="size-4" />}
		</Button>
	);
}

export function ThemeToggle() {
	return (
		<ThemeProvider>
			<ThemeToggleButton />
		</ThemeProvider>
	);
}
