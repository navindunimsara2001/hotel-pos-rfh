import { Column, CreateDateColumn, Entity, PrimaryColumn, UpdateDateColumn } from "typeorm";

@Entity()
export class Setting {
	@PrimaryColumn()
	id!: string; // the key

	@Column()
	value!: string; // stored as JSON string

	@Column({ nullable: true })
	description?: string;

	@CreateDateColumn()
	createdAt!: Date;

	@UpdateDateColumn()
	updatedAt!: Date;
}
