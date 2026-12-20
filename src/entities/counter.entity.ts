import { Column, Entity, PrimaryColumn } from "typeorm";

@Entity()
export class Counter {
	@PrimaryColumn()
	id!: string;

	@Column({ default: 0 })
	seq!: number;
}
