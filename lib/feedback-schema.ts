
import { z } from "zod";

const optionalText = (max: number) =>
  z.string().trim().max(max).optional().or(z.literal(""));

const optionalRating = z
  .number()
  .int()
  .min(1)
  .max(5)
  .nullable()
  .optional();

export const feedbackSchema = z.object({
  source: z.string().trim().min(1).max(80).default("website"),

  overall_rating: z.number().int().min(1).max(5),

  cleanliness_rating: optionalRating,
  comfort_rating: optionalRating,
  staff_service_rating: optionalRating,
  checkin_checkout_rating: optionalRating,
  facilities_rating: optionalRating,
  value_rating: optionalRating,

  enjoyed_most: optionalText(2000),
  improvement_feedback: optionalText(2000),

  experienced_problem: z.boolean().default(false),
  problem_description: optionalText(2000),

  problem_resolved: z
    .enum(["yes", "partially", "no"])
    .nullable()
    .optional(),

  would_return: z
    .enum(["definitely", "probably", "not_sure", "probably_not"])
    .nullable()
    .optional(),

  recommendation_score: z.number().int().min(0).max(10).nullable().optional(),

  follow_up_requested: z.boolean().default(false),

  guest_name: optionalText(120),
  guest_phone: optionalText(40),
  guest_email: z
    .union([z.string().trim().email().max(254), z.literal("")])
    .optional(),
});

export type FeedbackInput = z.infer<typeof feedbackSchema>;

export const feedbackStatuses = [
  "new",
  "reviewed",
  "follow_up_required",
  "resolved",
] as const;

export const feedbackStatusSchema = z.object({
  status: z.enum(feedbackStatuses),
});
