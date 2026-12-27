import { round2 } from "@lib/util";
import { DiscountType } from "@types";
import { Column, CreateDateColumn, Entity, PrimaryColumn, UpdateDateColumn } from "typeorm";

@Entity()
export class Bill {
	@PrimaryColumn()
	id!: string;

	@Column({ unique: true })
	billNo!: string;

	@Column()
	billType!: string;

	@Column({ nullable: true })
	customerId?: string;

	@Column({ nullable: true })
	customerName?: string;

	@Column({ nullable: true })
	stayId?: string;

	@Column("simple-json", { nullable: true })
	stayInfo: {
		roomNumber: string;
		checkInAt: Date;
		checkOutAt: Date;
		nights: number;
		roomCharge: number;
	} | null = null;

	@Column("double", { default: 0 })
	subtotal!: number;

	@Column("double", { default: 0 })
	discountAmount!: number;

	@Column("double", { default: 0 })
	serviceCharge!: number;

	@Column("double", { default: 0 })
	taxAmount!: number;

	@Column("double", { default: 0 })
	grandTotal!: number;

	@Column("double", { default: 0 })
	amountPaid!: number;

	@Column()
	status!: string;

	@Column({ default: true })
	isActive!: boolean;

	@Column()
	issuedAt!: Date;

	@Column({ nullable: true })
	paidAt?: Date;

	@Column({ nullable: true })
	notes?: string;

	@Column("simple-json", { default: [] })
	lines!: Array<{
		id: string;
		lineType: string;
		category?: string;
		itemId?: string;
		itemName?: string;
		orderId?: string;
		orderItemId?: string;
		description: string;
		quantity: number;
		unitPrice: number;
		discountType?: DiscountType;
		discountValue?: number;
		discountAmount: number;
		lineTotal: number;
		serviceDate: Date;
	}>;

	@Column("simple-json", { default: [] })
	payments!: Array<{
		id: string;
		paymentType: string;
		method: string;
		amount: number;
		referenceNo?: string;
		paidAt: Date;
	}>;

	@CreateDateColumn()
	createdAt!: Date;

	@UpdateDateColumn()
	updatedAt!: Date;

	get balanceDue(): number {
		return round2(Math.max(this.grandTotal - this.amountPaid, 0));
	}
}

export interface BillLine {
	id: string;
	lineType: string;
	category?: string;
	itemId?: string;
	itemName?: string;
	orderId?: string;
	orderItemId?: string;
	description: string;
	quantity: number;
	unitPrice: number;
	discountType?: DiscountType;
	discountValue?: number;
	discountAmount: number;
	lineTotal: number;
	serviceDate: Date;
}

export interface BillPayment {
	id: string;
	paymentType: string;
	method: string;
	amount: number;
	referenceNo?: string;
	paidAt: Date;
}
