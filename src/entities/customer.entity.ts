import { CustomerType } from "@types";
import { Column, CreateDateColumn, Entity, PrimaryColumn, UpdateDateColumn } from "typeorm";

@Entity()
export class Customer {
	@PrimaryColumn()
	id!: string;

	@Column({ type: "varchar" })
	fullName!: string;

	@Column({ type: "varchar" })
	phone!: string;

	@Column({ type: "varchar" })
	email!: string;

	@Column({ type: "varchar" })
	nicPassport!: string;

	@Column({ type: "varchar" })
	nationality!: string;

	@Column({ type: "varchar" })
	address!: string;

	@Column({ type: "varchar", default: CustomerType.WALK_IN })
	customerType!: CustomerType;

	@CreateDateColumn()
	createdAt!: Date;

	@UpdateDateColumn()
	updatedAt!: Date;
}
