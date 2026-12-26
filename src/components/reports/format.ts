export const MONTH_NAMES = [
	"January",
	"February",
	"March",
	"April",
	"May",
	"June",
	"July",
	"August",
	"September",
	"October",
	"November",
	"December",
];

export const formatMoney = (value?: number | null): string =>
	new Intl.NumberFormat("en-US", { style: "currency", currency: "LKR" }).format(value ?? 0);

export const formatLabel = (value?: string | null): string => {
	if (!value) return "—";
	return value
		.split("_")
		.map((word) => word.charAt(0) + word.slice(1).toLowerCase())
		.join(" ");
};

export const formatDate = (value: string): string =>
	new Date(`${value}T00:00:00`).toLocaleDateString("en-LK", {
		year: "numeric",
		month: "long",
		day: "numeric",
	});

export const localDateKey = (date = new Date()): string =>
	`${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
