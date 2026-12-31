import { actions } from "astro:actions";
import { PaginationControls } from "@components/custom/pagination-controls";
import { useQuery } from "@components/hooks/use-query";
import { Input } from "@components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@components/ui/tabs";
import { type CatalogItem, Category } from "@types";
import { Search } from "lucide-react";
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
	[Category.DINING]: { label: "Dining" },
	[Category.MASSAGE]: { label: "Massage" },
	[Category.TOUR]: { label: "Tour" },
};

const SearchPanel = (props: SearchPanelProps) => {
	const [selectedCategory, setSelectedCategory] = useState(
		Array.isArray(props.category) ? props.category[0] : props.category,
	);
	const [search, setSearch] = useState("");

	const query = useQuery({
		key: "pos-catalog",
		load: actions.getCatalogItems,
		initialPagination: { limit: 24 },
		query: { where: { category: selectedCategory } },
	});

	const handleCategoryChange = (value: Category) => {
		setSelectedCategory(value);
		props.clearCart();
	};

	const ids = useMemo(() => new Map(props.cart?.map((i) => [i.itemId, i.quantity]) ?? []), [props.cart]);
	const label = CategoryInfo[selectedCategory].label;

	const totalPages = Math.max(1, Math.ceil(query.total / query.query.limit));

	return (
		<div className="space-y-4 lg:col-span-8">
			{Array.isArray(props.category) ? (
				<Tabs value={selectedCategory} onValueChange={handleCategoryChange} className="mb-3">
					<TabsList className="w-full">
						<TabsTrigger value={Category.TOUR}>Tour</TabsTrigger>
						<TabsTrigger value={Category.MASSAGE}>Massage</TabsTrigger>
					</TabsList>
				</Tabs>
			) : null}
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
							<div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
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
		</div>
	);
};

export default SearchPanel;
