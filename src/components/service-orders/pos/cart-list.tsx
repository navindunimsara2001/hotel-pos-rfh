import { Label } from "@components/ui/label";
import { ScrollArea } from "@components/ui/scroll-area";
import type { UseCartReturn } from "@hooks/use-cart";
import CartItem from "./cart-item";

const CartList = ({ cart }: { cart: UseCartReturn }) => {
	return (
		<div className="space-y-2 overflow-clip">
			<Label>Items</Label>
			<ScrollArea className="max-h-[75vh] w-full overflow-y-scroll border border-teal-border">
				{cart.items.length === 0 ? (
					<div className="py-4 text-center text-sm text-muted-foreground">No items added</div>
				) : (
					cart.items.map((item) => (
						<CartItem
							key={item.itemId}
							item={item}
							onChange={(v) => {
								cart.updateItem(item.itemId, v);
							}}
							onRemove={() => cart.removeFromCart(item.itemId)}
						/>
					))
				)}
			</ScrollArea>
		</div>
	);
};

export default CartList;
