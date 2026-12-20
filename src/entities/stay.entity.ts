import { Column, CreateDateColumn, Entity, PrimaryColumn, UpdateDateColumn } from "typeorm";

@Entity()
export class Stay {
	@PrimaryColumn()
	id!: string;

	@Column({ nullable: true })
	externalReservationRef?: string;

	@Column()
	customerId!: string;

	@Column()
	guestName!: string;

	@Column()
	roomNumber!: string;

	@Column()
	checkInAt!: Date;

	@Column({ nullable: true })
	expectedCheckOutDate?: Date;

	@Column({ nullable: true })
	checkOutAt?: Date;

	@Column("double", { default: 0 })
	roomChargeTotal!: number;

	@Column()
	status!: string;

	@Column({ nullable: true })
	notes?: string;

	@Column("simple-json", { default: [] })
	roomChargeHistory!: Array<{
		previousAmount: number | null;
		newAmount: number;
		reason?: string;
		changedAt: Date;
	}>;

	@Column("simple-json", { default: [] })
	advancePayments!: Array<{
		method: string;
		amount: number;
		referenceNo?: string;
		paidAt: Date;
	}>;

	@CreateDateColumn()
	createdAt!: Date;

	@UpdateDateColumn()
	updatedAt!: Date;
}
