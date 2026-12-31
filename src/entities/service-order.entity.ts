import { DiscountType, OrderItemStatus } from "@types";
import { Column, CreateDateColumn, Entity, PrimaryColumn, UpdateDateColumn } from "typeorm";

@Entity()
export class ServiceOrder {
	@PrimaryColumn()
	id!: string;

	@Column({ unique: true })
	orderNo!: string;

	@Column()
	category!: string;

	@Column({ nullable: true })
	customerId?: string;

	@Column({ nullable: true })
	stayId?: string;

	@Column()
	billingMode!: string;

	@Column()
	status!: string;

	@Column({ nullable: true })
	scheduledStart?: Date;

	@Column({ nullable: true })
	scheduledEnd?: Date;

	@Column({ nullable: true })
	guestsCount?: number;

	@Column({ nullable: true })
	notes?: string;

	@Column({ nullable: true })
	paymentMethod?: string;

	@Column({ nullable: true })
	paymentRef?: string;

	@Column({ nullable: true })
	serviceChargePercentage?: number;

	@Column({ nullable: true })
	billId?: string;

	@Column({ nullable: true })
	completedAt?: Date;
	@Column("simple-json", { default: [] })
	items!: OrderItem[];

	@CreateDateColumn()
	createdAt!: Date;

	@UpdateDateColumn()
	updatedAt!: Date;
}

export interface OrderItem {
	id: string;
	itemId: string;
	code: string;
	name: string;
	category: string;
	quantity: number;
	unitPrice: number;
	discountType?: DiscountType;
	discountValue?: number;
	discountAmount: number;
	lineTotal: number;
	notes?: string;
	status: OrderItemStatus;
}
