import { actions } from "astro:actions";
import { useQuery } from "@components/hooks/use-query";
import { Card, CardContent, CardHeader, CardTitle } from "@components/ui/card";
import { Input } from "@components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@components/ui/tabs";
import { PaginationControls } from "@components/custom/pagination-controls";
import { type CatalogItem, Category } from "@types";
import { Cake, HeartPlus, Search } from "lucide-react";
import { useMemo, useState } from "react";
import type { CartItemType } from "./cart-item";
import SearchPanelItem from "./search-panel-item";

type SearchPanelProps = {
	category: Category | Category[];
	addToCart: (item: CatalogItem) => void;
	clearCart: () => void;
	cart: CartItemType[] | null;
	showCode?: boolean;
};

const CategoryInfo = {
	[Category.DINING]: { label: "Dining", desc: "Dining items for checked-in guests and walk-ins.", icon: Cake },
	[Category.MASSAGE]: {
		label: "Massage",
		desc: "Massage appointments for checked-in guests and walk-ins.",
		icon: HeartPlus,
	},
	[Category.TOUR]: { label: "Tour", desc: "Tour items for checked-in guests and walk-ins.", icon: Cake },
};

const SearchPanel = (props: SearchPanelProps) => {
	const [selectedCategory, setSelectedCategory] = useState(
		Array.isArray(props.category) ? props.category[0] : props.category,
	);
	const [search, setSearch] = useState("");

	const query = useQuery({
		key: "pos-catalog",
    load: actions.getCatalogItems,
		initialPagination: {limit: 15},
		query: { where: { category: selectedCategory }},
	});

	const handleCategoryChange = (value: Category) => {
		setSelectedCategory(value);
		props.clearCart();
	};

	const ids = useMemo(() => new Map(props.cart?.map((i) => [i.itemId, i.quantity]) ?? []), [props.cart]);
	const Icon = CategoryInfo[selectedCategory].icon;
	const label = CategoryInfo[selectedCategory].label;
	const desc = CategoryInfo[selectedCategory].desc;

	const totalPages = Math.max(1, Math.ceil(query.total / query.query.limit));

	return (
		<div className="space-y-4 lg:col-span-7">
			<Card>
				<CardHeader>
					{Array.isArray(props.category) ? (
						<Tabs value={selectedCategory} onValueChange={handleCategoryChange} className="mb-3">
							<TabsList className="w-full">
								<TabsTrigger value={Category.TOUR}>Tour</TabsTrigger>
								<TabsTrigger value={Category.MASSAGE}>Massage</TabsTrigger>
							</TabsList>
						</Tabs>
					) : null}

					<CardTitle className="flex items-center gap-2">
						<Icon className="h-5 w-5" />
						<div>
							{label} Items
							<p className="text-sm text-muted-foreground">{desc}</p>
						</div>
					</CardTitle>
				</CardHeader>
				<CardContent>
					{query.loading && (
						<div className="flex items-center justify-center py-8 text-center text-sm text-muted-foreground">
							Loading {label} catalog items...
						</div>
					)}
					{query.error && (
						<div className="rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
							{query.error}
						</div>
					)}
					<div className="space-y-2">
						<div className="relative mb-3 flex items-center">
							<Search className="pointer-events-none absolute left-3 size-4 text-muted-foreground" />
							<Input
								type="search"
								placeholder="Search items..."
								value={search}
								onChange={(e) => {
									query.setSearch(e.target.value);
									setSearch(e.target.value);
								}}
								className="w-full max-w-sm pl-9"
							/>
						</div>
						{!query.loading && !query.error && (
							<>
								{query.items.length === 0 ? (
									<div className="py-4 text-center text-sm text-muted-foreground">No dining items found</div>
								) : (
									<div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
										{query.items.map((item) => (
											<SearchPanelItem
												key={item.id}
												item={item}
												addToCart={() => props.addToCart(item)}
												showCode={props.showCode}
												inCart={ids.get(item.id) ?? 0}
											/>
										))}
									</div>
								)}
								{query.items.length > 0 && totalPages > 1 && (
									<PaginationControls
										currentPage={query.query.page}
										totalPages={totalPages}
										onChange={(page) => query.updateQuery({ page })}
									/>
								)}
							</>
						)}
					</div>
				</CardContent>
			</Card>
		</div>
	);
};

export default SearchPanel;
