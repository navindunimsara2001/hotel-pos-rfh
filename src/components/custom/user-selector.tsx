"use client";
import deepEqual from "fast-deep-equal";
import { actions } from "astro:actions";
import { Button } from "@components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@components/ui/dialog";
import { Input } from "@components/ui/input";
import { ScrollArea } from "@components/ui/scroll-area";
import { Tabs, TabsList, TabsTrigger } from "@components/ui/tabs";
import type { SearchCustomerResult } from "@dto/service-order.dto";
import { useDebouncedCallback } from "@tanstack/react-pacer";
import { cn } from "cn";
import { Building2, Loader2, Search, User, X } from "lucide-react";
import * as React from "react";

export interface CustomerSelection {
	stayId: string | null;
	customerId: string | null;
	roomNumber: string;
	guestName: string;
	phone: string;
	type: string;
}

interface SearchResult extends SearchCustomerResult {
	avatarText: string;
}

interface UserSelectorProps {
	value: CustomerSelection | null;
	onChange: (value: CustomerSelection | null) => void;
	includeRoomSearch?: boolean;
	onlyRoom?: boolean;
	mode?: "checkout" | "checkin";
	className?: string;
}

function AvatarFallback({ className, text }: { className?: string; text: string }) {
	return (
		<div
			className={React.useMemo(
				() => `flex items-center justify-center rounded-full bg-primary/10 text-primary font-medium ${className ?? ""}`,
				[className],
			)}
		>
			{text}
		</div>
	);
}

function initials(name: string): string {
	return name
		.split(" ")
		.map((n) => n[0])
		.join("")
		.toUpperCase()
		.slice(0, 2);
}

export function UserSelector({
	value,
	onChange,
	onlyRoom = false,
	includeRoomSearch = false,
	mode = "checkin",
	className,
}: UserSelectorProps) {
	const [open, setOpen] = React.useState(false);
	const [inputValue, setInputValue] = React.useState("");
	const [tab, setTab] = React.useState<"customer" | "room">(onlyRoom ? "room" : "customer");
	const [selected, setSelected] = React.useState<CustomerSelection | null>(value);
	const [results, setResults] = React.useState<SearchResult[]>([]);
	const [isLoading, setIsLoading] = React.useState(false);

	React.useEffect(() => {
		if (!deepEqual(value, selected)) {
			setSelected(value);
		}
	}, [value, selected]);

	React.useEffect(() => {
		setTab(onlyRoom ? "room" : "customer");
	}, [onlyRoom]);

	const debouncedSearch = useDebouncedCallback(
		async (search: string) => {
			setIsLoading(true);
			try {
				const result = await actions.searchCustomers({
					search,
					limit: 20,
					mode,
				});
				if (result.error) {
					setResults([]);
				} else {
					const data = result.data as SearchCustomerResult[];
					setResults(
						data.map((r) => ({
							...r,
							avatarText: initials(r.guestName),
						})),
					);
				}
			} finally {
				setIsLoading(false);
			}
		},
		{ wait: 250 },
	);

	React.useEffect(() => {
		if (open && !inputValue.trim()) {
			debouncedSearch("");
		}
	}, [open, inputValue, debouncedSearch]);

	const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
		setInputValue(e.target.value);
		debouncedSearch(e.target.value);
	};

	const handleSelect = (result: CustomerSelection | null) => {
		setSelected(result);
		onChange(result);
		setOpen(false);
		setInputValue("");
		setResults([]);
	};

	const handleClear = () => {
		setSelected(null);
		onChange(null);
		setOpen(false);
		setInputValue("");
		setResults([]);
	};

	const filteredResults = results.filter((r) => (tab === "customer" ? r.type === "customer" : r.type === "stay"));

	const renderResults = () => {
		if (isLoading) {
			return (
				<div className="flex justify-center p-4">
					<Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
				</div>
			);
		}
		if (filteredResults.length === 0) {
			return (
				<div className="py-6 text-center text-sm text-muted-foreground">
					{!inputValue.trim()
						? tab === "customer"
							? "Type to search customers..."
							: "Type to search rooms..."
						: tab === "customer"
							? "No customers found."
							: "No rooms found."}
				</div>
			);
		}
		return (
			<div className="flex flex-col gap-1">
				{filteredResults.map((r) => (
					<Button
						key={r.customerId ?? r.stayId ?? ""}
						type="button"
						variant="ghost"
						className="flex w-full items-center gap-3 rounded-sm px-2 py-2 text-left text-sm transition-colors hover:bg-accent"
						onClick={() => handleSelect(r)}
					>
						<AvatarFallback className="h-8 w-8 shrink-0" text={r.avatarText} />
						<div className="flex w-full flex-col items-start overflow-hidden">
							{mode === "checkout" || tab === "room" ? (
								<>
									<span className="w-full truncate font-medium">
										Room {r.roomNumber} - {r.guestName}
									</span>
									<span className="w-full truncate text-xs text-muted-foreground">Customer: {r.customerId}</span>
								</>
							) : (
								<>
									<span className="w-full truncate font-medium">{r.guestName}</span>
									<span className="flex w-full gap-1 truncate text-xs text-muted-foreground">{r.phone}</span>
								</>
							)}
						</div>
					</Button>
				))}
			</div>
		);
	};

	return (
		<>
			{selected ? (
				<div
					className={cn(
						"flex h-12 w-full items-center justify-between gap-3 rounded-md border bg-background px-3 py-2 shadow-sm",
						className,
					)}
				>
					<div
						className="mr-2 flex grow cursor-pointer items-center gap-3 overflow-hidden"
						onClick={() => setOpen(true)}
					>
						<AvatarFallback className="size-8 shrink-0" text={initials(selected.guestName)} />
						<div className="flex grow flex-col items-start truncate text-sm">
							<span className="w-full truncate font-semibold">{selected.guestName}</span>
							{selected.roomNumber ? (
								<span className="w-full truncate text-xs text-muted-foreground">Room {selected.roomNumber}</span>
							) : (
								<span className="flex w-full gap-1 truncate text-xs text-muted-foreground">{selected.customerId}</span>
							)}
						</div>
					</div>
					<div className="flex shrink-0 items-center gap-1">
						<Button variant="ghost" size="icon" onClick={handleClear} className="h-8 w-8">
							<X className="h-4 w-4" />
						</Button>
					</div>
				</div>
			) : (
				<Button
					variant="outline"
					className={cn("h-12 w-full justify-start font-normal", className)}
					onClick={() => setOpen(true)}
				>
					<Search className="mr-2 h-4 w-4 opacity-50" />
					Select a customer...
				</Button>
			)}

			<Dialog open={open} onOpenChange={setOpen}>
				<DialogContent className="gap-0 p-0 sm:max-w-[425px]">
					<DialogHeader className="p-4 pb-0">
						<DialogTitle className="sr-only">Select Customer</DialogTitle>
						{includeRoomSearch && !onlyRoom ? (
							<div className="mt-2 flex gap-1">
								<Tabs value={tab} onValueChange={setTab}>
									<TabsList>
										<TabsTrigger value="customer">
											<User className="mr-2 h-3.5 w-3.5" />
											Customer
										</TabsTrigger>
										<TabsTrigger value="room">
											<Building2 className="mr-2 h-3.5 w-3.5" />
											Room
										</TabsTrigger>
									</TabsList>
								</Tabs>
							</div>
						) : null}

						<div className="flex items-center border-b py-2">
							<Search className="mr-2 h-4 w-4 shrink-0 opacity-50" />
							<Input
								placeholder={mode === "checkout" ? "Search rooms..." : "Search customers..."}
								value={inputValue}
								onChange={handleInputChange}
								className="flex-1 border-0 shadow-none focus-visible:ring-0"
							/>
						</div>
					</DialogHeader>
					<ScrollArea className="max-h-[300px] min-h-[150px]">{renderResults()}</ScrollArea>
				</DialogContent>
			</Dialog>
		</>
	);
}
