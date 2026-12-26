"use client";

import { actions } from "astro:actions";
import { useMutation } from "@components/hooks/use-query";
import { Button } from "@components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@components/ui/card";
import { Input } from "@components/ui/input";
import { Label } from "@components/ui/label";
import { zodResolver } from "@hookform/resolvers/zod";
import * as React from "react";
import type { Resolver } from "react-hook-form";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

const settingsFormSchema = z.object({
	serviceChargePercentage: z.coerce.number().min(0).max(100),
	taxPercentage: z.coerce.number().min(0).max(100),
});

type SettingsFormValues = z.infer<typeof settingsFormSchema>;

export function SettingsForm() {
	const [submitting, setSubmitting] = React.useState(false);
	const [loaded, setLoaded] = React.useState(false);

	const resolver = zodResolver(settingsFormSchema) as unknown as Resolver<SettingsFormValues>;

	const form = useForm<SettingsFormValues>({
		resolver,
		defaultValues: {
			serviceChargePercentage: 0,
			taxPercentage: 0,
		},
	});

	const updateSettings = useMutation({
		key: "settings",
		mutate: actions.updateSettings,
		onSuccess: () => {
			toast.success("Settings updated");
			setSubmitting(false);
		},
		onError: () => {
			toast.error("Failed to update settings");
			setSubmitting(false);
		},
	});

	React.useEffect(() => {
		let cancelled = false;
		actions.getSettings().then((result) => {
			if (!cancelled && !result.error) {
				form.reset({
					serviceChargePercentage: result.data.serviceChargePercentage,
					taxPercentage: result.data.taxPercentage,
				});
				setLoaded(true);
			}
		});
		return () => {
			cancelled = true;
		};
	}, [form]);

	const handleSubmit = (values: SettingsFormValues) => {
		setSubmitting(true);
		updateSettings(values).then(() => {
			form.reset(values);
		});
	};

	if (!loaded) {
		return <div className="text-muted-foreground">Loading settings…</div>;
	}

	return (
		<Card className="max-w-md">
			<CardHeader>
				<CardTitle>Charges & Tax</CardTitle>
				<CardDescription>Applied automatically to newly issued bills.</CardDescription>
			</CardHeader>
			<CardContent>
				<form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-5">
					<div className="space-y-2">
						<Label>Service Charge (%)</Label>
						<Input
							{...form.register("serviceChargePercentage")}
							type="number"
							min="0"
							max="100"
							step="0.01"
							placeholder="0"
							className="w-full"
						/>
						{form.formState.errors.serviceChargePercentage && (
							<span className="text-xs text-destructive">{form.formState.errors.serviceChargePercentage.message}</span>
						)}
					</div>
					<div className="space-y-2">
						<Label>Tax (%)</Label>
						<Input
							{...form.register("taxPercentage")}
							type="number"
							min="0"
							max="100"
							step="0.01"
							placeholder="0"
							className="w-full"
						/>
						{form.formState.errors.taxPercentage && (
							<span className="text-xs text-destructive">{form.formState.errors.taxPercentage.message}</span>
						)}
					</div>
					<Button type="submit" variant="orange" disabled={submitting}>
						{submitting ? "Saving…" : "Save Settings"}
					</Button>
				</form>
			</CardContent>
		</Card>
	);
}
