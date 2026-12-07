import Stay, { type IRoomChargeChange, type StayDocument } from "@models/stay.model";
import Customer from "@models/customer.model";
import type { QueryFilter } from "mongoose";
import { StayStatus } from "@models/enums";
import {
    type AdvancePaymentRequest,
    type ChangeRoomChargeRequest,
    listStaysParamsDto,
    type ListStaysParams,
    type StayRequest,
    type UpdateStayRequest,
} from "@dto/stay.dto";
import type { Paginated } from "@dto/paginated.dto";
import { paginate } from "@lib/pagination";
import { toJSON } from "@lib/util";

// Escape user input before building a RegExp (otherwise "(" or "[" would throw).
const escapeRegex = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const isDuplicateKey = (err: unknown): boolean =>
    typeof err === "object" && err !== null && (err as { code?: number }).code === 11000;

const isVersionError = (err: unknown): boolean =>
    err instanceof Error && err.name === "VersionError";

// Turns low-level save errors into readable messages.
const rethrowSaveError = (err: unknown, roomNumber?: string): never => {
    if (isDuplicateKey(err)) {
        throw new Error(
            roomNumber ? `Room ${roomNumber} already has a checked-in guest` : "Duplicate value",
        );
    }
    if (isVersionError(err)) {
        throw new Error("This stay was modified by someone else. Reload and try again.");
    }
    throw err;
};

export const getStays = async (
    rawParams: Partial<ListStaysParams> = {},
): Promise<Paginated<StayDocument>> => {
    const params = listStaysParamsDto.parse(rawParams);

    const filter: QueryFilter<StayDocument> = {};
    if (params.status) filter.status = params.status;
    if (params.roomNumber) filter.roomNumber = params.roomNumber;
    if (params.customerId) filter.customerId = params.customerId;
    if (params.checkInFrom || params.checkInTo) {
        filter.checkInAt = {
            ...(params.checkInFrom && { $gte: params.checkInFrom }),
            ...(params.checkInTo && { $lte: params.checkInTo }),
        };
    }

    const search = params.search.trim();
    if (search) {
        const regex = { $regex: new RegExp(escapeRegex(search), "i") };
        filter.$or = [{ guestName: regex }, { roomNumber: regex }, { externalReservationRef: regex }];
    }

    const sortOrder = params.sortOrder === "desc" ? -1 : 1;
    const sort: Record<string, 1 | -1> = { [params.sortBy]: sortOrder };

    const paginated = await paginate(Stay, params, filter, sort);

    return {
        ...paginated,
        data: toJSON(paginated.data),
    };
};

export const getStayById = async (id: string): Promise<StayDocument | null> => {
    const docs = await Stay.find({ _id: id }).limit(1).lean();
    return toJSON(docs[0]) ?? null;
};

// CHECK-IN. The room charge is typed in manually; the first history entry is logged by the model.
// Returns null when the customer does not exist.
export const createStay = async (input: StayRequest): Promise<StayDocument | null> => {
    const customer = await Customer.findById(input.customerId).lean();
    if (!customer) return null;

    try {
        const stay = await Stay.create({ ...input, guestName: customer.fullName });
        return toJSON(stay);
    } catch (err) {
        return rethrowSaveError(err, input.roomNumber);
    }
};

// Edits notes / expected check-out / reservation ref / room number. NOT the room charge.
export const updateStay = async (
    id: string,
    input: UpdateStayRequest,
): Promise<StayDocument | null> => {
    const stay = await Stay.findById(id);
    if (!stay) return null;
    if (stay.status !== StayStatus.CHECKED_IN) {
        throw new Error("Only checked-in stays can be edited");
    }

    // Whitelist the fields, so nothing else can be mass-assigned.
    const { roomNumber, expectedCheckOutDate, externalReservationRef, notes } = input;
    if (roomNumber !== undefined) stay.roomNumber = roomNumber;
    if (expectedCheckOutDate !== undefined) stay.expectedCheckOutDate = expectedCheckOutDate;
    if (externalReservationRef !== undefined) stay.externalReservationRef = externalReservationRef;
    if (notes !== undefined) stay.notes = notes;

    try {
        await stay.save();
    } catch (err) {
        return rethrowSaveError(err, roomNumber);
    }
    return toJSON(stay);
};

// Changes the room charge during the stay and logs old -> new with the reason.
export const changeRoomCharge = async (
    id: string,
    input: ChangeRoomChargeRequest,
): Promise<StayDocument | null> => {
    const stay = await Stay.findById(id);
    if (!stay) return null;

    try {
        await stay.changeRoomCharge(input.amount, input.reason);
    } catch (err) {
        return rethrowSaveError(err);
    }
    return toJSON(stay);
};

// Oldest first; the first entry is the amount entered at check-in.
export const getRoomChargeHistory = async (
    id: string,
): Promise<IRoomChargeChange[] | null> => {
    const docs = await Stay.find({ _id: id }).select("roomChargeHistory").limit(1).lean();
    if (!docs[0]) return null;
    // Plain sub-entries (no ObjectIds, only Dates), so no toJSON() needed - Dates serialize themselves.
    return docs[0].roomChargeHistory;
};

// Advance deposit while the guest is in-house (carried onto the bill at checkout).
export const addAdvancePayment = async (
    id: string,
    input: AdvancePaymentRequest,
): Promise<StayDocument | null> => {
    const updated = await Stay.findOneAndUpdate(
        { _id: id, status: StayStatus.CHECKED_IN },
        { $push: { advancePayments: { ...input, paidAt: input.paidAt ?? new Date() } } },
        { returnDocument: "after", runValidators: true },
    );

    if (!updated) {
        // Either the stay does not exist, or it is no longer checked in.
        if (!(await Stay.exists({ _id: id }))) return null;
        throw new Error("Advance payments can only be added to checked-in stays");
    }
    return toJSON(updated);
};