"use client";

import { ThemeProvider as NextThemesProvider, useTheme } from "next-themes";
import * as React from "react";

function ThemeSync() {
	const { setTheme } = useTheme();

	React.useEffect(() => {
		const onThemeChange = (event: Event) => {
			const theme = (event as CustomEvent<"light" | "dark" | "system">).detail;
			if (theme) setTheme(theme);
		};
		window.addEventListener("hotel-pos-theme-change", onThemeChange);
		return () => window.removeEventListener("hotel-pos-theme-change", onThemeChange);
	}, [setTheme]);

	return null;
}

export function ThemeProvider({ children, ...props }: React.ComponentProps<typeof NextThemesProvider>) {
	return (
		<NextThemesProvider
			attribute="class"
			defaultTheme="system"
			enableSystem
			disableTransitionOnChange
			storageKey="theme"
			{...props}
		>
			<ThemeSync />
			{children}
		</NextThemesProvider>
	);
}
