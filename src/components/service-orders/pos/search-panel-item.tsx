import { Button } from "@components/ui/button";
import type { CatalogItem } from "@types";
import { Plus, ShoppingCart } from "lucide-react";

type SearchItemProps = {
	item: CatalogItem;
	addToCart: () => void;
	showCode?: boolean;
	inCart?: number;
};

const SearchPanelItem = ({ item, addToCart, showCode, inCart }: SearchItemProps) => {
	return (
		<div
			key={item.id}
			className="flex flex-col gap-2 rounded-xl border border-teal-border bg-input/20 p-3 transition-all hover:border-orange-brand/50 hover:bg-accent/50"
		>
			<div className="relative">
				{item.image ? (
					<img src={item.image} alt={item.name} className="mb-2 h-24 w-full rounded-md object-cover" />
				) : (
					<div className="mb-2 flex h-24 w-full items-center justify-center rounded-md border border-dashed bg-muted/50">
						<span className="text-center text-sm text-muted-foreground">No image set</span>
					</div>
				)}
				{showCode && item.code ? (
					<span className="absolute bottom-2 left-1 shrink-0 rounded-none border border-teal-border bg-primary/30 px-0.5 text-[10px] font-semibold text-[var(--teal-ink)]">
						{item.code}
					</span>
				) : null}
			</div>

			<div className="truncate font-medium">{item.name}</div>

			<div className="text-sm text-muted-foreground">LKR {Number(item.price).toFixed(2)}</div>
			<Button type="button" onClick={addToCart} className="w-full">
				{inCart ? <ShoppingCart className="mr-2 h-4 w-4" /> : <Plus className="mr-2 h-4 w-4" />}
				{inCart ? `${inCart} in Cart` : "Add"}
			</Button>
		</div>
	);
};

export default SearchPanelItem;
