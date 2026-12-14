import { z } from 'zod';
import {
  STARTING_CREDITS,
  MAX_ACTIVE_BOOKINGS,
  CATEGORIES,
  LEVELS,
  DURATIONS,
  calculateRefund,
  slotsOverlap,
} from '../../shared/rules.js';

export const createOfferSchema = z.object({
  mentorId: z.string().uuid(),
  title: z.string().trim().min(1, 'Title is required.').max(80, 'Title max 80 chars.'),
  description: z.string().trim().min(10, 'Description at least 10 chars.').max(500, 'Description max 500 chars.'),
  category: z.enum(CATEGORIES),
  level: z.enum(LEVELS),
  duration: z.number().int().refine((d) => DURATIONS.includes(d as 30 | 60), 'Duration must be 30 or 60.'),
  cost: z.number().int().min(1).max(5),
  slots: z.array(z.string().datetime()).min(1, 'Add at least one future time slot.'),
});

export const bookSlotSchema = z.object({
  learnerId: z.string().uuid(),
  offerId: z.string().uuid(),
  slotId: z.string().uuid(),
});

export const rateBookingSchema = z.object({
  learnerId: z.string().uuid(),
  rating: z.number().int().min(1).max(5),
});

export class RuleError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export { STARTING_CREDITS, MAX_ACTIVE_BOOKINGS, calculateRefund, slotsOverlap };
