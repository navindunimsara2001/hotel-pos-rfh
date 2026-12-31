import { DiscountControls } from "@components/custom/discount-controls";
import { Button } from "@components/ui/button";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@components/ui/input-group";
import type { Category, DiscountType } from "@types";
import { resolveLineDiscount } from "@utils";
import { formatMoney } from "@utils/client";
import { Minus, Percent, Plus, Trash2 } from "lucide-react";
import { useState } from "react";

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
	const [showDiscount, setShowDiscount] = useState(false);
	const updateQuantity = (quantity: number) => {
		if (quantity < 1 || !Number.isFinite(quantity) || Number.isNaN(quantity)) return;
		onChange({ ...item, quantity });
	};

	const updateDiscount = (v: Partial<Pick<CartItemType, "discountType" | "discountValue">>) => {
		onChange({ ...item, ...v });
	};

	return (
		<div key={item.itemId} className="mb-1 space-y-2 border-b border-teal-border p-2.5 last:border-b-0">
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
						onClick={() => setShowDiscount(item.discountValue > 0 || !showDiscount)}
						className="p-1"
						disabled={item.discountValue > 0}
					>
						<Percent className="h-3 w-3" />
					</Button>

					<InputGroup className="w-[12ch] grow-0 px-0">
						<InputGroupInput
							value={item.quantity}
							onChange={(v) => {
								const parsed = Number.parseInt(v.target.value);
								if (parsed > 0 && Number.isFinite(parsed) && !Number.isNaN(parsed)) {
									updateQuantity(parsed);
								}
							}}
							className="text-center"
						/>
						<InputGroupAddon align="inline-start" className="pl-1">
							<InputGroupButton
								type="button"
								variant="outline"
								size="icon-sm"
								className="rounded-r-none"
								onClick={() => updateQuantity(item.quantity + 1)}
							>
								<Plus />
							</InputGroupButton>
						</InputGroupAddon>
						<InputGroupAddon align="inline-end" className="pr-1">
							<InputGroupButton
								type="button"
								variant="outline"
								size="icon-sm"
								className="rounded-l-none"
								onClick={() => updateQuantity(Math.max(1, item.quantity - 1))}
							>
								<Minus />
							</InputGroupButton>
						</InputGroupAddon>
					</InputGroup>
					<Button type="button" variant="destructive" size="icon-sm" onClick={onRemove} className="p-1">
						<Trash2 className="h-3 w-3" />
					</Button>
				</div>
			</div>
			{(showDiscount || item.discountValue > 0) && (
				<DiscountControls
					label="Discount"
					type={item.discountType}
					value={item.discountValue}
					gross={item.price * item.quantity}
					onTypeChange={(discountType) => updateDiscount({ discountType })}
					onValueChange={(discountValue) => updateDiscount({ discountValue })}
				/>
			)}
		</div>
	);
};
export default CartItem;
