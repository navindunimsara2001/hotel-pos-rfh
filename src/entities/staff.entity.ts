import { StaffRole } from "@types";
import { Column, CreateDateColumn, Entity, PrimaryColumn, UpdateDateColumn } from "typeorm";

@Entity()
export class Staff {
	@PrimaryColumn()
	id!: string;

	@Column({ type: "varchar" })
	fullName!: string;

	@Column({ type: "varchar", unique: true })
	email!: string;

	@Column({ type: "varchar" })
	phone!: string;

	@Column({ type: "varchar", default: StaffRole.STAFF })
	role!: StaffRole;

	@Column({ type: "boolean", default: true })
	active!: boolean;

	@CreateDateColumn()
	createdAt!: Date;

	@UpdateDateColumn()
	updatedAt!: Date;
}
