import { Bill } from "@entities/bill.entity";
import { CatalogItem } from "@entities/catalog-item.entity";
import { Counter } from "@entities/counter.entity";
import { Customer } from "@entities/customer.entity";
import { ServiceOrder } from "@entities/service-order.entity";
import { Setting } from "@entities/setting.entity";
import { Staff } from "@entities/staff.entity";
import { Stay } from "@entities/stay.entity";
import { nextNumber } from "@lib/counter";
import { getRepository } from "@lib/db";
import { resolveLineDiscount } from "@lib/discount";
import { hashPassword } from "@lib/password";
import { generateId, round2 } from "@lib/util";
import {
	BillStatus,
	BillType,
	Category,
	DiscountType,
	DishType,
	LineType,
	OrderItemStatus,
	OrderStatus,
	PaymentMethod,
	PaymentType,
	StayStatus,
} from "@types";

export const DEFAULT_ADMIN_EMAIL = import.meta.env.SEED_ADMIN_EMAIL;
export const DEFAULT_ADMIN_PASSWORD = import.meta.env.SEED_ADMIN_PASSWORD;

const daysAgo = (days: number, hour = 12): Date => {
	const now = new Date();
	return new Date(now.getFullYear(), now.getMonth(), now.getDate() - days, hour, 15, 0);
};

const daysAhead = (days: number): Date => {
	const now = new Date();
	return new Date(now.getFullYear(), now.getMonth(), now.getDate() + days, 11, 0, 0);
};

const thisMonthDay = (day: number, hour = 14): Date => {
	const now = new Date();
	return new Date(now.getFullYear(), now.getMonth(), Math.max(1, Math.min(day, now.getDate())), hour, 30, 0);
};

type LineInput = {
	lineType: string;
	category?: string;
	itemId?: string;
	itemName?: string;
	description: string;
	quantity: number;
	unitPrice: number;
	discountType?: DiscountType;
	discountValue?: number;
	discountAmount?: number;
	serviceDate: Date;
};

type BillLine = ReturnType<typeof makeLine>;

const makeLine = (input: LineInput) => ({
	id: generateId(),
	...input,
	discountType: input.discountType ?? DiscountType.AMOUNT,
	discountValue: input.discountValue ?? input.discountAmount ?? 0,
	discountAmount: round2(input.discountAmount ?? 0),
	lineTotal: round2(input.quantity * input.unitPrice - (input.discountAmount ?? 0)),
});

const calcTotals = (
	lines: Array<{ lineTotal: number }>,
	{
		discountAmount = 0,
		serviceChargePercent,
		taxPercent,
		payments,
	}: {
		discountAmount?: number;
		serviceChargePercent: number;
		taxPercent: number;
		payments: Bill["payments"];
	},
) => {
	const subtotal = round2(lines.reduce((sum, line) => sum + line.lineTotal, 0));
	const base = Math.max(subtotal - discountAmount, 0);
	const serviceCharge = round2((base * serviceChargePercent) / 100);
	const taxAmount = round2(((base + serviceCharge) * taxPercent) / 100);
	const grandTotal = round2(base + serviceCharge + taxAmount);
	const amountPaid = round2(
		payments.reduce((sum, p) => sum + (p.paymentType === PaymentType.REFUND ? -p.amount : p.amount), 0),
	);
	return { subtotal, serviceCharge, taxAmount, grandTotal, amountPaid };
};

const payment = (
	method: PaymentMethod,
	amount: number,
	paidAt: Date,
	paymentType = PaymentType.BILL_PAYMENT,
	referenceNo?: string,
): Bill["payments"][number] => ({
	id: generateId(),
	paymentType,
	method,
	amount,
	referenceNo,
	paidAt,
});

/**
 * Populates a realistic hotel POS demo dataset once, when the database is empty.
 * Paid bills are dated within the current month (several today) so the default
 * monthly and daily reports immediately show meaningful numbers.
 */
export const seedDemoData = async (): Promise<void> => {
	const customerRepo = await getRepository(Customer);
	if ((await customerRepo.count()) > 0) return;

	const settingRepo = await getRepository(Setting);
	const staffRepo = await getRepository(Staff);
	const catalogRepo = await getRepository(CatalogItem);
	const stayRepo = await getRepository(Stay);
	const orderRepo = await getRepository(ServiceOrder);
	const billRepo = await getRepository(Bill);
	const counterRepo = await getRepository(Counter);

	// Counters keep demo bill/order numbers sequential with the rest of the app.
	if ((await counterRepo.count()) === 0) {
		await counterRepo.save([counterRepo.create({ id: "INV", seq: 0 }), counterRepo.create({ id: "BL", seq: 0 })]);
	}

	const serviceChargePercent = 10;
	const taxPercent = 8;

	await settingRepo.save(
		settingRepo.create({
			id: "settings",
			value: JSON.stringify({ serviceChargePercentage: serviceChargePercent, taxPercentage: taxPercent }),
		}),
	);

	const demoPasswordHash = await hashPassword(DEFAULT_ADMIN_PASSWORD || "admin123");
	await staffRepo.save([
		staffRepo.create({
			id: generateId(),
			fullName: "Nimal Perera",
			email: "nimal@hotelpos.lk",
			password: demoPasswordHash,
			active: true,
		}),
		staffRepo.create({
			id: generateId(),
			fullName: "Kavindi Silva",
			email: "kavindi@hotelpos.lk",
			password: demoPasswordHash,
			active: true,
		}),
		staffRepo.create({
			id: generateId(),
			fullName: "Rohan Fernando",
			email: "rohan@hotelpos.lk",
			password: demoPasswordHash,
			active: true,
		}),
		staffRepo.create({
			id: generateId(),
			fullName: "Administrator",
			email: (DEFAULT_ADMIN_EMAIL || "admin@hotelpos.lk").toLowerCase().trim(),
			password: demoPasswordHash,
			active: true,
		}),
	]);

	const customers = await customerRepo.save([
		customerRepo.create({
			id: generateId(),
			fullName: "Anura Jayawardena",
			phone: "+94 77 456 1122",
			email: "anura.j@example.com",
			nicPassport: "198512345678",
			nationality: "Sri Lankan",
			address: "12 Galle Road, Colombo 03",
		}),
		customerRepo.create({
			id: generateId(),
			fullName: "Sophie Martin",
			phone: "+33 6 12 34 56 78",
			email: "sophie.martin@example.com",
			nicPassport: "FR8492013",
			nationality: "French",
			address: "Paris, France",
		}),
		customerRepo.create({
			id: generateId(),
			fullName: "David Chen",
			phone: "+1 415 555 0198",
			email: "david.chen@example.com",
			nicPassport: "US7921045",
			nationality: "American",
			address: "San Francisco, USA",
		}),
		customerRepo.create({
			id: generateId(),
			fullName: "Dilan Wickramasinghe",
			phone: "+94 76 889 3344",
			email: "dilan.w@example.com",
			nicPassport: "199811223344",
			nationality: "Sri Lankan",
			address: "45 Kandy Road, Kurunegala",
		}),
		customerRepo.create({
			id: generateId(),
			fullName: "Emma Wilson",
			phone: "+44 7700 900123",
			email: "emma.wilson@example.com",
			nicPassport: "GB5539182",
			nationality: "British",
			address: "London, UK",
		}),
		customerRepo.create({
			id: generateId(),
			fullName: "Sunil Rajapaksa",
			phone: "+94 71 556 7788",
			email: "sunil.r@example.com",
			nicPassport: "199022334455",
			nationality: "Sri Lankan",
			address: "8 Marine Drive, Negombo",
		}),
	]);
	const [anura, sophie, david, dilan, emma, sunil] = customers;

	const items = await catalogRepo.save([
		// Dishes
		catalogRepo.create({
			id: generateId(),
			code: "DISH-001",
			name: "Rice & Curry Platter",
			description: "Traditional Sri Lankan rice with curry and sambol",
			price: 1450,
			active: true,
			category: Category.DINING,
			dishType: DishType.MAIN,
			isVegetarian: false,
			spiceLevel: 3,
		}),
		catalogRepo.create({
			id: generateId(),
			code: "DISH-002",
			name: "Margherita Pizza",
			description: "Wood-fired pizza with mozzarella and basil",
			price: 2200,
			active: true,
			category: Category.DINING,
			dishType: DishType.MAIN,
			isVegetarian: true,
			spiceLevel: 0,
		}),
		catalogRepo.create({
			id: generateId(),
			code: "DISH-003",
			name: "Seafood Pasta",
			description: "Creamy pasta with prawns and calamari",
			price: 2650,
			active: true,
			category: Category.DINING,
			dishType: DishType.MAIN,
			isVegetarian: false,
			spiceLevel: 1,
		}),
		catalogRepo.create({
			id: generateId(),
			code: "DISH-004",
			name: "Chicken Kottu",
			description: "Street-style chopped roti with chicken",
			price: 1350,
			active: true,
			category: Category.DINING,
			dishType: DishType.MAIN,
			isVegetarian: false,
			spiceLevel: 3,
		}),
		catalogRepo.create({
			id: generateId(),
			code: "DISH-005",
			name: "Mango Sticky Rice",
			description: "Sweet coconut rice with fresh mango",
			price: 950,
			active: true,
			category: Category.DINING,
			dishType: DishType.DESSERT,
			isVegetarian: true,
			spiceLevel: 0,
		}),
		catalogRepo.create({
			id: generateId(),
			code: "DISH-006",
			name: "Ceylon Tea",
			description: "Single estate black tea with milk",
			price: 450,
			active: true,
			category: Category.DINING,
			dishType: DishType.BEVERAGE,
			isVegetarian: true,
			spiceLevel: 0,
		}),
		// Tours
		catalogRepo.create({
			id: generateId(),
			code: "TOUR-001",
			name: "Colombo City Tour",
			description: "Half-day guided tour of landmarks and markets",
			price: 6500,
			active: true,
			category: Category.TOUR,
			durationHours: 4,
			maxParticipants: 8,
			pickupIncluded: true,
			meetingPoint: "Hotel Lobby",
		}),
		catalogRepo.create({
			id: generateId(),
			code: "TOUR-002",
			name: "Temple of Tooth & Kandy Tour",
			description: "Full-day cultural excursion to Kandy",
			price: 12500,
			active: true,
			category: Category.TOUR,
			durationHours: 8,
			maxParticipants: 10,
			pickupIncluded: true,
			meetingPoint: "Hotel Lobby",
		}),
		catalogRepo.create({
			id: generateId(),
			code: "TOUR-003",
			name: "Sunset Boat Safari",
			description: "Evening lagoon boat ride with refreshments",
			price: 7800,
			active: true,
			category: Category.TOUR,
			durationHours: 2,
			maxParticipants: 6,
			pickupIncluded: false,
			meetingPoint: "Lagoon Jetty",
		}),
		// Massages
		catalogRepo.create({
			id: generateId(),
			code: "MSG-001",
			name: "Swedish Full Body Massage",
			description: "Relaxing long-stroke therapy",
			price: 8500,
			active: true,
			category: Category.MASSAGE,
			durationMinutes: 60,
			therapyType: "Swedish",
		}),
		catalogRepo.create({
			id: generateId(),
			code: "MSG-002",
			name: "Aromatherapy Massage",
			description: "Essential oil therapy for deep relaxation",
			price: 9800,
			active: true,
			category: Category.MASSAGE,
			durationMinutes: 75,
			therapyType: "Aromatherapy",
		}),
		catalogRepo.create({
			id: generateId(),
			code: "MSG-003",
			name: "Deep Tissue Therapy",
			description: "Targeted muscle and pressure point work",
			price: 11000,
			active: true,
			category: Category.MASSAGE,
			durationMinutes: 60,
			therapyType: "Deep Tissue",
		}),
	]);
	const [riceCurry, pizza, pasta, kottu, mango, tea, cityTour, , boatSafari, swedish, aroma, deepTissue] = items;

	const stays = await stayRepo.save([
		stayRepo.create({
			id: generateId(),
			customerId: anura.id,
			guestName: anura.fullName,
			roomNumber: "101",
			checkInAt: daysAgo(4),
			expectedCheckOutDate: daysAhead(2),
			roomChargeTotal: 42000,
			status: StayStatus.CHECKED_IN,
			externalReservationRef: "RES-4410",
			notes: "Sea view room",
			roomChargeHistory: [
				{ previousAmount: null, newAmount: 42000, reason: "Entered at check-in", changedAt: daysAgo(4) },
			],
			advancePayments: [
				{ method: PaymentMethod.CASH, amount: 10000, referenceNo: "ADV-101", paidAt: thisMonthDay(2, 10) },
			],
		}),
		stayRepo.create({
			id: generateId(),
			customerId: sophie.id,
			guestName: sophie.fullName,
			roomNumber: "205",
			checkInAt: daysAgo(3),
			expectedCheckOutDate: daysAhead(3),
			roomChargeTotal: 52500,
			status: StayStatus.CHECKED_IN,
			externalReservationRef: "RES-4418",
			notes: "Late checkout requested",
			roomChargeHistory: [
				{ previousAmount: null, newAmount: 45000, reason: "Entered at check-in", changedAt: daysAgo(3) },
				{ previousAmount: 45000, newAmount: 52500, reason: "Extended 1 night", changedAt: daysAgo(1) },
			],
			advancePayments: [
				{ method: PaymentMethod.CARD, amount: 15000, referenceNo: "ADV-205", paidAt: thisMonthDay(3, 11) },
			],
		}),
		stayRepo.create({
			id: generateId(),
			customerId: david.id,
			guestName: david.fullName,
			roomNumber: "302",
			checkInAt: daysAgo(2),
			expectedCheckOutDate: daysAhead(1),
			roomChargeTotal: 38000,
			status: StayStatus.CHECKED_IN,
			roomChargeHistory: [
				{ previousAmount: null, newAmount: 38000, reason: "Entered at check-in", changedAt: daysAgo(2) },
			],
			advancePayments: [
				{
					method: PaymentMethod.ONLINE,
					amount: 12000,
					referenceNo: "ADV-302",
					paidAt: thisMonthDay(new Date().getDate(), 9),
				},
			],
		}),
	]);
	const [anuraStay, sophieStay, davidStay] = stays;

	const checkedOutStay = await stayRepo.save(
		stayRepo.create({
			id: generateId(),
			customerId: dilan.id,
			guestName: dilan.fullName,
			roomNumber: "401",
			checkInAt: daysAgo(9),
			checkOutAt: daysAgo(6),
			expectedCheckOutDate: daysAgo(6),
			roomChargeTotal: 36000,
			status: StayStatus.CHECKED_OUT,
			notes: "Three-night business stay",
			roomChargeHistory: [
				{ previousAmount: null, newAmount: 36000, reason: "Entered at check-in", changedAt: daysAgo(9) },
			],
			advancePayments: [{ method: PaymentMethod.CASH, amount: 10000, paidAt: daysAgo(9) }],
		}),
	);

	const createOrder = async (input: {
		category: Category;
		billingMode: string;
		customerId?: string;
		stayId?: string;
		status: OrderStatus;
		createdAt: Date;
		billId?: string;
		items: Array<{ item: CatalogItem; quantity: number; discount?: number; status?: OrderItemStatus }>;
	}) => {
		const orderItems = input.items.map(({ item, quantity, discount = 0, status = OrderItemStatus.SERVED }) => ({
			id: generateId(),
			itemId: item.id,
			code: item.code,
			name: item.name,
			category: item.category,
			quantity,
			unitPrice: item.price,
			discountAmount: discount,
			lineTotal: round2(quantity * item.price - discount),
			status,
		}));
		return orderRepo.save(
			orderRepo.create({
				id: generateId(),
				orderNo: await nextNumber("ORD", { withDate: true }),
				category: input.category,
				billingMode: input.billingMode,
				customerId: input.customerId,
				stayId: input.stayId,
				status: input.status,
				items: orderItems,
				createdAt: input.createdAt,
				completedAt: input.status === OrderStatus.COMPLETED ? input.createdAt : undefined,
				billId: input.billId,
				scheduledStart:
					input.category === Category.TOUR || input.category === Category.MASSAGE ? input.createdAt : undefined,
				scheduledEnd:
					input.category === Category.TOUR || input.category === Category.MASSAGE
						? new Date(input.createdAt.getTime() + 2 * 3_600_000)
						: undefined,
				guestsCount: input.items.reduce((sum, i) => sum + i.quantity, 0),
			}),
		);
	};

	const createBill = async (input: {
		billType: BillType;
		customerId?: string;
		customerName?: string;
		stayId?: string;
		stayInfo?: Bill["stayInfo"];
		lines: BillLine[];
		discountAmount?: number;
		status: BillStatus;
		issuedAt: Date;
		paidAt?: Date;
		payments: Bill["payments"];
	}) => {
		const { subtotal, serviceCharge, taxAmount, grandTotal, amountPaid } = calcTotals(input.lines, {
			discountAmount: input.discountAmount ?? 0,
			serviceChargePercent,
			taxPercent,
			payments: input.payments,
		});
		return billRepo.save(
			billRepo.create({
				id: generateId(),
				billNo: await nextNumber(input.billType === BillType.STAY ? "BL" : "INV"),
				billType: input.billType,
				customerId: input.customerId,
				customerName: input.customerName,
				stayId: input.stayId,
				stayInfo: input.stayInfo ?? null,
				lines: input.lines,
				payments: input.payments,
				subtotal,
				discountAmount: input.discountAmount ?? 0,
				serviceCharge,
				taxAmount,
				grandTotal,
				amountPaid,
				status: input.status,
				isActive: input.status !== BillStatus.VOID,
				issuedAt: input.issuedAt,
				paidAt: input.status === BillStatus.PAID ? (input.paidAt ?? input.issuedAt) : undefined,
			}),
		);
	};

	const lineFromOrderItem = (
		item: {
			itemId: string;
			name: string;
			category: string;
			quantity: number;
			unitPrice: number;
			discountAmount: number;
			lineTotal: number;
		},
		date: Date,
	) =>
		makeLine({
			lineType: LineType.SERVICE,
			category: item.category,
			itemId: item.itemId,
			itemName: item.name,
			description: item.name,
			quantity: item.quantity,
			unitPrice: item.unitPrice,
			discountAmount: item.discountAmount,
			serviceDate: date,
		});

	// ---- Paid SERVICE bills (walk-in earnings) ----
	const paidServiceSpecs = [
		{
			customer: dilan,
			items: [
				{ item: riceCurry, qty: 2 },
				{ item: tea, qty: 2 },
			],
			method: PaymentMethod.CASH,
			day: thisMonthDay(1, 13),
		},
		{
			customer: emma,
			items: [
				{ item: pizza, qty: 1 },
				{ item: pasta, qty: 2, discountType: DiscountType.PERCENT, discountValue: 10 },
				{ item: mango, qty: 2 },
			],
			method: PaymentMethod.CARD,
			day: thisMonthDay(new Date().getDate() - 2, 19),
		},
		{
			customer: sunil,
			items: [
				{ item: kottu, qty: 3 },
				{ item: tea, qty: 3 },
			],
			method: PaymentMethod.ONLINE,
			day: thisMonthDay(new Date().getDate() - 1, 12),
		},
		{
			customer: emma,
			items: [{ item: boatSafari, qty: 2 }],
			method: PaymentMethod.CARD,
			day: thisMonthDay(new Date().getDate(), 15),
		},
		{
			customer: sunil,
			items: [
				{ item: swedish, qty: 1 },
				{ item: aroma, qty: 1, discountType: DiscountType.AMOUNT, discountValue: 500 },
			],
			method: PaymentMethod.BANK_TRANSFER,
			day: thisMonthDay(new Date().getDate(), 16),
		},
	];

	for (const spec of paidServiceSpecs) {
		const resolvedItems = spec.items.map(({ item, qty, discountType, discountValue }) => ({
			item,
			qty,
			...resolveLineDiscount(item.price, qty, { discountType, discountValue }),
		}));
		const lines = resolvedItems.map(({ item, qty, discountAmount, discountType, discountValue }) =>
			makeLine({
				lineType: LineType.SERVICE,
				category: item.category,
				itemId: item.id,
				itemName: item.name,
				description: item.name,
				quantity: qty,
				unitPrice: item.price,
				discountType,
				discountValue,
				discountAmount,
				serviceDate: spec.day,
			}),
		);
		const total = calcTotals(lines, { serviceChargePercent, taxPercent, payments: [] }).grandTotal;
		const bill = await createBill({
			billType: BillType.SERVICE,
			customerId: spec.customer.id,
			customerName: spec.customer.fullName,
			lines,
			status: BillStatus.PAID,
			issuedAt: spec.day,
			paidAt: spec.day,
			payments: [payment(spec.method, total, spec.day, PaymentType.BILL_PAYMENT, `RCPT-${generateId().slice(0, 6)}`)],
		});
		await createOrder({
			category: spec.items[0].item.category as Category,
			billingMode: "PAY_NOW",
			customerId: spec.customer.id,
			status: OrderStatus.COMPLETED,
			createdAt: spec.day,
			billId: bill.id,
			items: resolvedItems.map(({ item, qty, discountAmount }) => ({ item, quantity: qty, discount: discountAmount })),
		});
	}

	// A fully paid bill with a partial refund today (shows refunds in the daily cash summary).
	const refundDay = thisMonthDay(new Date().getDate(), 17);
	const refundLines = [
		makeLine({
			lineType: LineType.SERVICE,
			category: Category.DINING,
			itemId: tea.id,
			itemName: tea.name,
			description: tea.name,
			quantity: 2,
			unitPrice: tea.price,
			serviceDate: refundDay,
		}),
	];
	const refundTotal = calcTotals(refundLines, { serviceChargePercent, taxPercent, payments: [] }).grandTotal;
	const refundHalf = round2(refundTotal / 2);
	await createBill({
		billType: BillType.SERVICE,
		customerId: emma.id,
		customerName: emma.fullName,
		lines: refundLines,
		status: BillStatus.PAID,
		issuedAt: refundDay,
		paidAt: refundDay,
		payments: [
			payment(PaymentMethod.CASH, refundTotal, refundDay),
			payment(PaymentMethod.CASH, refundHalf, refundDay, PaymentType.REFUND, "REF-001"),
			payment(PaymentMethod.CARD, refundHalf, refundDay, PaymentType.BILL_PAYMENT, "RCPT-REFUND"),
		],
	});

	// ---- Paid STAY bill for the checked-out guest (resident earnings & stay stats) ----
	const stayOrder = await createOrder({
		category: Category.DINING,
		billingMode: "CHARGE_TO_ROOM",
		customerId: checkedOutStay.customerId,
		stayId: checkedOutStay.id,
		status: OrderStatus.COMPLETED,
		createdAt: daysAgo(8),
		items: [
			{ item: pizza, quantity: 2 },
			{ item: mango, quantity: 2 },
		],
	});
	const stayPaidAt = daysAgo(6, 11);
	const stayLines: BillLine[] = [
		makeLine({
			lineType: LineType.ROOM,
			description: "Room charge",
			quantity: 1,
			unitPrice: 36000,
			serviceDate: stayPaidAt,
		}),
		...stayOrder.items.map((item) => lineFromOrderItem(item, stayPaidAt)),
	];
	const stayAdvance = checkedOutStay.advancePayments.map((p) =>
		payment(p.method as PaymentMethod, p.amount, new Date(p.paidAt), PaymentType.ADVANCE, p.referenceNo),
	);
	const stayDraft = calcTotals(stayLines, { serviceChargePercent, taxPercent, payments: stayAdvance });
	stayAdvance.push(
		payment(
			PaymentMethod.CARD,
			round2(stayDraft.grandTotal - stayDraft.amountPaid),
			stayPaidAt,
			PaymentType.BILL_PAYMENT,
			"STAY-401",
		),
	);
	const stayBill = await createBill({
		billType: BillType.STAY,
		customerId: checkedOutStay.customerId,
		customerName: checkedOutStay.guestName,
		stayId: checkedOutStay.id,
		stayInfo: {
			roomNumber: "401",
			checkInAt: checkedOutStay.checkInAt,
			checkOutAt: stayPaidAt,
			nights: 3,
			roomCharge: 36000,
		},
		lines: stayLines,
		status: BillStatus.PAID,
		issuedAt: stayPaidAt,
		paidAt: stayPaidAt,
		payments: stayAdvance,
	});
	await orderRepo.update({ id: stayOrder.id }, { billId: stayBill.id });

	// ---- Unbilled orders charged to rooms of in-house guests ----
	await createOrder({
		category: Category.DINING,
		billingMode: "CHARGE_TO_ROOM",
		customerId: anura.id,
		stayId: anuraStay.id,
		status: OrderStatus.COMPLETED,
		createdAt: daysAgo(1),
		items: [
			{ item: riceCurry, quantity: 2 },
			{ item: tea, quantity: 2 },
		],
	});
	await createOrder({
		category: Category.TOUR,
		billingMode: "CHARGE_TO_ROOM",
		customerId: sophie.id,
		stayId: sophieStay.id,
		status: OrderStatus.CONFIRMED,
		createdAt: daysAgo(1),
		items: [{ item: cityTour, quantity: 2 }],
	});
	await createOrder({
		category: Category.MASSAGE,
		billingMode: "CHARGE_TO_ROOM",
		customerId: david.id,
		stayId: davidStay.id,
		status: OrderStatus.IN_PROGRESS,
		createdAt: thisMonthDay(new Date().getDate(), 14),
		items: [{ item: deepTissue, quantity: 1 }],
	});
	await createOrder({
		category: Category.DINING,
		billingMode: "PAY_NOW",
		customerId: sunil.id,
		status: OrderStatus.PENDING,
		createdAt: thisMonthDay(new Date().getDate(), 13),
		items: [
			{ item: pasta, quantity: 1 },
			{ item: mango, quantity: 1 },
		],
	});

	// ---- OPEN, PARTIALLY_PAID and VOID bills (excluded from monthly analytics) ----
	const draftLines = [
		makeLine({
			lineType: LineType.SERVICE,
			category: Category.DINING,
			itemId: pizza.id,
			itemName: pizza.name,
			description: pizza.name,
			quantity: 1,
			unitPrice: pizza.price,
			serviceDate: daysAgo(2),
		}),
	];
	const draftTotal = calcTotals(draftLines, { serviceChargePercent, taxPercent, payments: [] }).grandTotal;
	await createBill({
		billType: BillType.SERVICE,
		customerId: sunil.id,
		customerName: sunil.fullName,
		lines: draftLines,
		status: BillStatus.OPEN,
		issuedAt: daysAgo(2),
		payments: [],
	});
	await createBill({
		billType: BillType.SERVICE,
		customerId: emma.id,
		customerName: emma.fullName,
		lines: draftLines,
		status: BillStatus.PARTIALLY_PAID,
		issuedAt: daysAgo(3),
		payments: [payment(PaymentMethod.CASH, round2(draftTotal / 2), daysAgo(3))],
	});
	await createBill({
		billType: BillType.SERVICE,
		customerId: dilan.id,
		customerName: dilan.fullName,
		lines: draftLines,
		status: BillStatus.VOID,
		issuedAt: daysAgo(4),
		payments: [],
	});
};

/**
 * Creates a default admin staff member when the staff table is empty.
 * Idempotent: safe to call on every request; only seeds once per database.
 */
export async function seedDefaultStaff(): Promise<void> {
	const staffRepo = await getRepository(Staff);
	const existing = await staffRepo.count();
	if (existing !== 0) return;

	if (!DEFAULT_ADMIN_EMAIL || !DEFAULT_ADMIN_PASSWORD) {
		throw new Error("No staff users and SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD not set");
	}

	await staffRepo.save(
		staffRepo.create({
			id: generateId(),
			fullName: "Administrator",
			email: DEFAULT_ADMIN_EMAIL,
			password: await hashPassword(DEFAULT_ADMIN_PASSWORD),
			active: true,
		}),
	);
}
