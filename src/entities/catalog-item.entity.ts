import { Column, CreateDateColumn, Entity, PrimaryColumn, UpdateDateColumn } from "typeorm";

@Entity()
export class CatalogItem {
	@PrimaryColumn()
	id!: string;

	@Column({ unique: true })
	code!: string;

	@Column()
	name!: string;

	@Column({ nullable: true })
	description?: string;

	@Column("double")
	price!: number;

	@Column({ nullable: true })
	image?: string;

	@Column({ default: true })
	active!: boolean;

	@Column()
	category!: string;

	// Dish-specific
	@Column({ nullable: true })
	dishType?: string;

	@Column({ default: false })
	isVegetarian!: boolean;

	@Column({ nullable: true })
	spiceLevel?: number;

	// Tour-specific
	@Column({ nullable: true })
	durationHours?: number;

	@Column({ nullable: true })
	maxParticipants?: number;

	@Column({ default: false })
	pickupIncluded!: boolean;

	@Column({ nullable: true })
	meetingPoint?: string;

	// Massage-specific
	@Column({ nullable: true })
	durationMinutes?: number;

	@Column({ nullable: true })
	therapyType?: string;

	@CreateDateColumn()
	createdAt!: Date;

	@UpdateDateColumn()
	updatedAt!: Date;
}

export interface Dish extends CatalogItem {}
export interface Tour extends CatalogItem {}
export interface Massage extends CatalogItem {}
