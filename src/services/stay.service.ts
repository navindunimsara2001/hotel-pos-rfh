import type { Paginated } from "@dto/paginated.dto";
import {
	type AdvancePaymentRequest,
	type ChangeRoomChargeRequest,
	type ListStaysParams,
	listStaysParamsDto,
	type StayRequest,
	type UpdateStayCustomerRequest,
	type UpdateStayRequest,
} from "@dto/stay.dto";
import { Customer } from "@entities/customer.entity";
import { Stay } from "@entities/stay.entity";
import { getRepository } from "@lib/db";
import { paginate } from "@lib/pagination";
import { generateId, round2 } from "@lib/util";
import { StayStatus } from "@types";
import type { FindOptionsOrder, FindOptionsWhere } from "typeorm";
import { Between, LessThanOrEqual, Like, MoreThanOrEqual } from "typeorm";

const escapeRegex = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const getStays = async (rawParams: Partial<ListStaysParams> = {}): Promise<Paginated<Stay>> => {
	const params = listStaysParamsDto.parse(rawParams);

	const stayRepo = await getRepository(Stay);
	const { where, ...rest } = params;

	const search = rest.search.trim();
	const sort: FindOptionsOrder<Stay> = { [rest.sortBy]: rest.sortOrder === "desc" ? "DESC" : "ASC" };

	if (search) {
		const baseFilter: FindOptionsWhere<Stay> = {};
		if (where.status) baseFilter.status = where.status;
		if (where.roomNumber) baseFilter.roomNumber = where.roomNumber;
		if (where.customerId) baseFilter.customerId = where.customerId;

		const filter: FindOptionsWhere<Stay>[] = [
			{ ...baseFilter, guestName: Like(`%${escapeRegex(search)}%`) },
			{ ...baseFilter, roomNumber: Like(`%${escapeRegex(search)}%`) },
			{ ...baseFilter, externalReservationRef: Like(`%${escapeRegex(search)}%`) },
		];
		return await paginate(stayRepo, params, filter as FindOptionsWhere<Stay>, sort);
	}

	const filter: FindOptionsWhere<Stay> = {};
	if (where.status) filter.status = where.status;
	if (where.roomNumber) filter.roomNumber = where.roomNumber;
	if (where.customerId) filter.customerId = where.customerId;
	if (where.checkInFrom || where.checkInTo) {
		if (where.checkInFrom && where.checkInTo) {
			filter.checkInAt = Between(where.checkInFrom, where.checkInTo) as unknown as Date;
		} else if (where.checkInFrom) {
			filter.checkInAt = MoreThanOrEqual(where.checkInFrom) as unknown as Date;
		} else {
			filter.checkInAt = LessThanOrEqual(where.checkInTo) as unknown as Date;
		}
	}
	return await paginate(stayRepo, params, filter, sort);
};

export const getStayById = async (id: string): Promise<Stay | null> => {
	const stayRepo = await getRepository(Stay);
	return await stayRepo.findOneBy({ id });
};

export const getCustomerActiveStay = async (customerId: string): Promise<Stay | null> => {
	const stayRepo = await getRepository(Stay);
	return await stayRepo.findOne({ where: { customerId, status: StayStatus.CHECKED_IN } });
};

// CHECK-IN. The room charge is typed in manually; the first history entry is logged here
// (was previously a schema pre-validate hook). Returns null when the customer does not exist.
export const createStay = async (input: StayRequest): Promise<Stay | null> => {
	const customerRepo = await getRepository(Customer);
	const customer = await customerRepo.findOneBy({ id: input.customerId });
	if (!customer) return null;

	const stayRepo = await getRepository(Stay);
	const occupied = await stayRepo.findOne({ where: { roomNumber: input.roomNumber, status: StayStatus.CHECKED_IN } });
	if (occupied) throw new Error(`Room ${input.roomNumber} is already occupied`);

	const now = new Date();
	const stay = stayRepo.create({
		id: generateId(),
		...input,
		guestName: customer.fullName,
		checkInAt: now,
		roomChargeHistory: [
			{
				previousAmount: null,
				newAmount: input.roomChargeTotal,
				reason: "Entered at check-in",
				changedAt: now,
			},
		],
		advancePayments: [],
		status: StayStatus.CHECKED_IN,
	});
	return await stayRepo.save(stay);
};

// Edits notes / expected check-out / reservation ref / room number. NOT the room charge.
export const updateStay = async (id: string, input: UpdateStayRequest): Promise<Stay | null> => {
	const stayRepo = await getRepository(Stay);
	const stay = await stayRepo.findOneBy({ id });
	if (!stay) return null;
	if (stay.status !== StayStatus.CHECKED_IN) {
		throw new Error("Only checked-in stays can be edited");
	}

	// Whitelist the fields, so nothing else can be mass-assigned.
	const { roomNumber, expectedCheckOutDate, externalReservationRef, notes } = input;
	if (roomNumber !== undefined && roomNumber !== stay.roomNumber) {
		const occupied = await stayRepo.findOne({ where: { roomNumber, status: StayStatus.CHECKED_IN } });
		if (occupied && occupied.id !== stay.id) throw new Error(`Room ${roomNumber} is already occupied`);
		stay.roomNumber = roomNumber;
	}
	if (expectedCheckOutDate !== undefined) stay.expectedCheckOutDate = expectedCheckOutDate;
	if (externalReservationRef !== undefined) stay.externalReservationRef = externalReservationRef;
	if (notes !== undefined) stay.notes = notes;

	return await stayRepo.save(stay);
};

// Changes the room charge during the stay and logs old -> new with the reason.
// (was StaySchema.methods.changeRoomCharge)
export const changeRoomCharge = async (id: string, input: ChangeRoomChargeRequest): Promise<Stay | null> => {
	const stayRepo = await getRepository(Stay);
	const stay = await stayRepo.findOneBy({ id });
	if (!stay) return null;

	if (stay.status !== StayStatus.CHECKED_IN) {
		throw new Error("Room charge can only be changed while the guest is checked in");
	}
	const next = round2(input.amount);
	if (next === stay.roomChargeTotal) return stay;

	stay.roomChargeHistory.push({
		previousAmount: stay.roomChargeTotal,
		newAmount: next,
		reason: input.reason,
		changedAt: new Date(),
	});
	stay.roomChargeTotal = next;
	return await stayRepo.save(stay);
};

// Oldest first; the first entry is the amount entered at check-in.
export const getRoomChargeHistory = async (id: string): Promise<Stay["roomChargeHistory"] | null> => {
	const stayRepo = await getRepository(Stay);
	const stay = await stayRepo.findOneBy({ id });
	if (!stay) return null;
	return stay.roomChargeHistory;
};

// Advance deposit while the guest is in-house (carried onto the bill at checkout).
export const addAdvancePayment = async (id: string, input: AdvancePaymentRequest): Promise<Stay | null> => {
	const stayRepo = await getRepository(Stay);
	const stay = await stayRepo.findOneBy({ id });
	if (!stay) return null;
	if (stay.status !== StayStatus.CHECKED_IN) {
		throw new Error("Advance payments can only be added to checked-in stays");
	}

	stay.advancePayments.push({
		...input,
		paidAt: input.paidAt ?? new Date(),
	});
	return await stayRepo.save(stay);
};

/**
 * Edits the in-house guest's customer profile together with stay details,
 * keeping Stay.guestName synchronized with Customer.fullName and enforcing
 * the one-guest-per-room rule when a room change is requested.
 */
export const updateStayCustomer = async (
	stayId: string,
	input: UpdateStayCustomerRequest,
): Promise<{ stay: Stay; customer: Customer } | null> => {
	const stayRepo = await getRepository(Stay);
	const customerRepo = await getRepository(Customer);
	const stay = await stayRepo.findOneBy({ id: stayId });
	if (!stay) return null;
	if (stay.status !== StayStatus.CHECKED_IN) {
		throw new Error("Only checked-in stays can be edited");
	}
	const customer = await customerRepo.findOneBy({ id: stay.customerId });
	if (!customer) throw new Error("Customer not found for this stay");

	if (input.roomNumber !== undefined && input.roomNumber !== stay.roomNumber) {
		const occupied = await stayRepo.findOne({ where: { roomNumber: input.roomNumber, status: StayStatus.CHECKED_IN } });
		if (occupied && occupied.id !== stay.id) {
			throw new Error(`Room ${input.roomNumber} is already occupied`);
		}
	}

	customerRepo.merge(customer, {
		fullName: input.fullName,
		phone: input.phone,
		email: input.email,
		nicPassport: input.nicPassport,
		nationality: input.nationality,
		address: input.address,
	});
	const savedCustomer = await customerRepo.save(customer);

	stayRepo.merge(stay, {
		guestName: savedCustomer.fullName,
		...(input.roomNumber !== undefined ? { roomNumber: input.roomNumber } : {}),
		...(input.expectedCheckOutDate !== undefined ? { expectedCheckOutDate: input.expectedCheckOutDate } : {}),
		...(input.externalReservationRef !== undefined ? { externalReservationRef: input.externalReservationRef } : {}),
		...(input.notes !== undefined ? { notes: input.notes } : {}),
	});
	const savedStay = await stayRepo.save(stay);

	return { stay: savedStay, customer: savedCustomer };
};
