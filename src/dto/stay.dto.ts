import { PaymentMethod, StaySortBy, StayStatus } from "@types";
import { z } from "zod";
import { paginationParamsSchema } from "./paginated.dto";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");

export const stayIdParamDto = z.object({ id: objectId });

// Room entry fields (stayRequestDto without customerId, which is set from the selected customer).
export const stayRoomEntryDto = z.object({
	roomNumber: z.string().trim().min(1).max(10),
	roomChargeTotal: z.coerce.number().min(0),
	checkInAt: z.coerce.date().optional(),
	expectedCheckOutDate: z.coerce.date().optional(),
	externalReservationRef: z.string().trim().max(50).optional(),
	notes: z.string().trim().max(500).optional(),
});
export type StayRoomEntry = z.infer<typeof stayRoomEntryDto>;

// POST /stays  (check-in)
export const stayRequestDto = z
	.object({
		customerId: objectId,
		roomNumber: z.string().trim().min(1).max(10),
		roomChargeTotal: z.coerce.number().min(0), // total room charge, entered manually
		checkInAt: z.coerce.date().optional(), // defaults to "now"
		expectedCheckOutDate: z.coerce.date().optional(),
		externalReservationRef: z.string().trim().max(50).optional(),
		notes: z.string().trim().max(500).optional(),
	})
	.refine((v) => !v.checkInAt || !v.expectedCheckOutDate || v.expectedCheckOutDate >= v.checkInAt, {
		message: "expectedCheckOutDate cannot be before checkInAt",
		path: ["expectedCheckOutDate"],
	});
export type StayRequest = z.infer<typeof stayRequestDto>;

// PATCH /stays/:id  - deliberately NOT Partial<StayRequest>: customer, check-in time and
// the room charge cannot be changed here (room charge has its own audited endpoint).
export const updateStayRequestDto = z.object({
	roomNumber: z.string().trim().min(1).max(10).optional(), // room change during the stay
	expectedCheckOutDate: z.coerce.date().optional(),
	externalReservationRef: z.string().trim().max(50).optional(),
	notes: z.string().trim().max(500).optional(),
});
export type UpdateStayRequest = z.infer<typeof updateStayRequestDto>;

// PATCH /stays/:id/customer - edit the in-house guest's profile and stay details together,
// keeping the denormalized Stay.guestName in sync with the Customer record.
export const updateStayCustomerDto = z.object({
	stayId: objectId,
	fullName: z.string().trim().min(1, "Full name is required"),
	phone: z.string().trim().default(""),
	email: z.string().trim().toLowerCase().default(""),
	nicPassport: z.string().trim().default(""),
	nationality: z.string().trim().default(""),
	address: z.string().trim().default(""),
	roomNumber: z.string().trim().min(1).max(10).optional(),
	expectedCheckOutDate: z.coerce.date().optional(),
	externalReservationRef: z.string().trim().max(50).optional(),
	notes: z.string().trim().max(500).optional(),
});
export type UpdateStayCustomerRequest = z.infer<typeof updateStayCustomerDto>;

// PATCH /stays/:id/room-charge
export const changeRoomChargeRequestDto = z.object({
	amount: z.coerce.number().min(0),
	reason: z.string().trim().max(255).optional(), // e.g. "Extended 2 nights"
});
export type ChangeRoomChargeRequest = z.infer<typeof changeRoomChargeRequestDto>;

// POST /stays/:id/advance-payments
export const advancePaymentRequestDto = z.object({
	method: z.enum(PaymentMethod),
	amount: z.coerce.number().positive(),
	referenceNo: z.string().trim().max(60).optional(),
	paidAt: z.coerce.date().optional(),
});
export type AdvancePaymentRequest = z.infer<typeof advancePaymentRequestDto>;

// GET /stays
export const listStaysParamsDto = paginationParamsSchema.extend({
	where: z
		.object({
			status: z.enum(StayStatus).optional(),
			roomNumber: z.string().trim().optional(), // exact match
			customerId: objectId.optional(),
			checkInFrom: z.coerce.date().optional(),
			checkInTo: z.coerce.date().optional(),
		})
		.optional()
		.default({}),
	sortBy: z.enum(StaySortBy).default(StaySortBy.CHECK_IN_AT),
});

export type ListStaysParams = z.infer<typeof listStaysParamsDto>;
