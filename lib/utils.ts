import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const categories = [
  {
    key: "cleanliness",
    label: "Room cleanliness",
    column: "cleanliness_rating",
  },
  {
    key: "comfort",
    label: "Room comfort",
    column: "comfort_rating",
  },
  {
    key: "staff",
    label: "Staff & service",
    column: "staff_service_rating",
  },
  {
    key: "checkin",
    label: "Check-in / check-out",
    column: "checkin_checkout_rating",
  },
  {
    key: "facilities",
    label: "Facilities",
    column: "facilities_rating",
  },
  {
    key: "value",
    label: "Value for money",
    column: "value_rating",
  },
] as const;

export type CategoryKey = (typeof categories)[number]["key"];

export type ReturnChoice =
  | "definitely"
  | "probably"
  | "not_sure"
  | "probably_not";

export type ResolutionChoice = "yes" | "partially" | "no";

export interface FeedbackFormState {
  overall: number | null;
  ratings: Record<CategoryKey, number | null>;
  enjoyed: string;
  improvement: string;
  experiencedProblem: boolean | null;
  problemDescription: string;
  problemResolved: ResolutionChoice | null;
  wouldReturn: ReturnChoice | null;
  recommendation: number | null;
  followUp: boolean | null;
  guestName: string;
  guestPhone: string;
  guestEmail: string;
}

export const blankForm: FeedbackFormState = {
  overall: null,
  ratings: {
    cleanliness: null,
    comfort: null,
    staff: null,
    checkin: null,
    facilities: null,
    value: null,
  },
  enjoyed: "",
  improvement: "",
  experiencedProblem: null,
  problemDescription: "",
  problemResolved: null,
  wouldReturn: null,
  recommendation: null,
  followUp: null,
  guestName: "",
  guestPhone: "",
  guestEmail: "",
};