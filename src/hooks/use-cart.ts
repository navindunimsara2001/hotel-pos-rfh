"use client";

import type { CartItemType } from "@components/service-orders/pos/cart-item";
import type { CatalogItem, Category } from "@types";
import { DiscountType } from "@types";
import { resolveLineDiscount, round2 } from "@utils";
import { useCallback, useReducer } from "react";

interface CartState {
	items: CartItemType[];
}

export interface CartSettings {
	serviceChargePercentage: number;
	taxPercentage: number;
}

export interface CartPrice {
	subtotal: number;
	serviceCharge: number;
	taxAmount: number;
	grandTotal: number;
	serviceChargePercent: number;
	taxPercent: number;
}

type CartAction =
	| { type: "addItem"; item: CatalogItem }
	| { type: "removeItem"; itemId: string }
	| {
			type: "updateItem";
			itemId: string;
			patch: Partial<Pick<CartItemType, "discountType" | "discountValue" | "quantity">>;
	  }
	| { type: "clearCart" };

const initialState: CartState = { items: [] };

function cartReducer(state: CartState, action: CartAction): CartState {
	switch (action.type) {
		case "addItem": {
			const { item } = action;
			const existing = state.items.find((c) => c.itemId === item.id);
			if (existing) {
				return {
					items: state.items.map((c) => (c.itemId === item.id ? { ...c, quantity: c.quantity + 1 } : c)),
				};
			}
			return {
				items: [
					...state.items,
					{
						itemId: item.id,
						name: item.name,
						category: item.category as Category,
						price: Number(item.price),
						quantity: 1,
						discountType: DiscountType.AMOUNT,
						discountValue: 0,
						notes: "",
					},
				],
			};
		}
		case "removeItem":
			return { items: state.items.filter((c) => c.itemId !== action.itemId) };
		case "updateItem":
			return {
				items: state.items.map((c) => (c.itemId === action.itemId ? { ...c, ...action.patch } : c)),
			};
		case "clearCart":
			return { items: [] };
		default:
			return state;
	}
}

export interface UseCartReturn {
	items: CartItemType[];
	price: CartPrice;
	addToCart: (item: CatalogItem) => void;
	removeFromCart: (itemId: string) => void;
	updateItem: (
		itemId: string,
		patch: Partial<Pick<CartItemType, "discountType" | "discountValue" | "quantity">>,
	) => void;
	clear: () => void;
}

export function useCart(settings: CartSettings | null = null): UseCartReturn {
	const [state, dispatch] = useReducer(cartReducer, initialState);

	const serviceChargePercent = settings?.serviceChargePercentage ?? 0;
	const taxPercent = settings?.taxPercentage ?? 0;

	const subtotal = state.items.reduce(
		(sum, item) => sum + resolveLineDiscount(item.price, item.quantity, item).lineTotal,
		0,
	);

	// No order-level discount is applied at the cart level, so base equals subtotal.
	const base = Math.max(subtotal, 0);
	const serviceCharge = round2((base * serviceChargePercent) / 100);
	const taxAmount = round2(((base + serviceCharge) * taxPercent) / 100);
	const grandTotal = round2(base + serviceCharge + taxAmount);

	const addToCart = useCallback((item: CatalogItem) => {
		dispatch({ type: "addItem", item });
	}, []);

	const removeFromCart = useCallback((itemId: string) => {
		dispatch({ type: "removeItem", itemId });
	}, []);

	const updateItem = useCallback(
		(itemId: string, patch: Partial<Pick<CartItemType, "discountType" | "discountValue" | "quantity">>) => {
			dispatch({ type: "updateItem", itemId, patch });
		},
		[],
	);

	const clearCart = useCallback(() => {
		dispatch({ type: "clearCart" });
	}, []);

	return {
		items: state.items,
		price: { subtotal, serviceCharge, taxAmount, grandTotal, serviceChargePercent, taxPercent },
		addToCart,
		removeFromCart,
		updateItem,
		clear: clearCart,
	};
}
