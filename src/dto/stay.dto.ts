import { z } from "zod";
import { PaymentMethod, StayStatus } from "@models/enums";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");

export const stayIdParamDto = z.object({ id: objectId });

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

// PATCH /stays/:id/room-charge
export const changeRoomChargeRequestDto = z.object({
    amount: z.coerce.number().min(0),
    reason: z.string().trim().max(255).optional(), // e.g. "Extended 2 nights"
});
export type ChangeRoomChargeRequest = z.infer<typeof changeRoomChargeRequestDto>;

// POST /stays/:id/advance-payments
export const advancePaymentRequestDto = z.object({
    method: z.nativeEnum(PaymentMethod),
    amount: z.coerce.number().positive(),
    referenceNo: z.string().trim().max(60).optional(),
    paidAt: z.coerce.date().optional(),
});
export type AdvancePaymentRequest = z.infer<typeof advancePaymentRequestDto>;

// GET /stays
export const listStaysParamsDto = z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    search: z.string().default(""), // guest name, room number or reservation ref
    status: z.nativeEnum(StayStatus).optional(),
    roomNumber: z.string().trim().optional(), // exact match
    customerId: objectId.optional(),
    checkInFrom: z.coerce.date().optional(),
    checkInTo: z.coerce.date().optional(),
    sortBy: z.enum(["checkInAt", "roomNumber", "roomChargeTotal", "createdAt"]).default("checkInAt"),
    sortOrder: z.enum(["asc", "desc"]).default("desc"),
});
export type ListStaysParams = z.infer<typeof listStaysParamsDto>;