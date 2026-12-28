import { DiscountControls } from "@components/custom/discount-controls";
import { Button } from "@components/ui/button";
import { Input } from "@components/ui/input";
import type { Category, DiscountType } from "@types";
import { resolveLineDiscount } from "@utils";
import { formatMoney } from "@utils/client";
import { Minus, Plus, Trash2 } from "lucide-react";

export interface CartItemType {
	itemId: string;
	name: string;
	price: number;
	quantity: number;
	category: Category;
	discountType: DiscountType;
	discountValue: number;
	notes: string;
}

interface CartItemProps {
	item: CartItemType;
	onChange: (item: Partial<Pick<CartItemType, "discountType" | "discountValue" | "quantity">>) => void;
	onRemove: () => void;
}

const CartItem = ({ item, onChange, onRemove }: CartItemProps) => {
	const updateQuantity = (quantity: number) => {
		if (quantity < 1 || !Number.isFinite(quantity) || Number.isNaN(quantity)) return;
		onChange({ ...item, quantity });
	};

	const updateDiscount = (v: Partial<Pick<CartItemType, "discountType" | "discountValue">>) => {
		onChange({ ...item, ...v });
	};

	return (
		<div key={item.itemId} className="space-y-2 rounded-md border border-teal-border p-2.5">
			<div className="flex items-center gap-2">
				<div className="min-w-0 flex-1">
					<div className="truncate text-sm font-medium">{item.name}</div>
					<div className="text-xs text-muted-foreground">
						LKR {item.price.toFixed(2)} each ·{" "}
						{formatMoney(resolveLineDiscount(item.price, item.quantity, item).lineTotal)}
					</div>
				</div>
				<div className="flex items-center gap-1">
					<Button
						type="button"
						variant="outline"
						size="icon-sm"
						onClick={() => updateQuantity(Math.max(1, item.quantity - 1))}
						className="p-1"
					>
						<Minus className="h-3 w-3" />
					</Button>
					<Input
						type="text"
						readOnly
						value={item.quantity}
						onChange={(e) => updateQuantity(Math.max(1, Number(e.target.value) || 1))}
						className="h-9 w-14 text-center text-sm"
					/>
					<Button
						type="button"
						variant="outline"
						size="icon-sm"
						onClick={() => updateQuantity(item.quantity + 1)}
						className="p-1"
					>
						<Plus className="h-3 w-3" />
					</Button>
					<Button type="button" variant="destructive" size="icon-sm" onClick={onRemove} className="p-1">
						<Trash2 className="h-3 w-3" />
					</Button>
				</div>
			</div>
			<DiscountControls
				label="Discount"
				type={item.discountType}
				value={item.discountValue}
				gross={item.price * item.quantity}
				onTypeChange={(discountType) => updateDiscount({ discountType })}
				onValueChange={(discountValue) => updateDiscount({ discountValue })}
			/>
		</div>
	);
};
export default CartItem;
