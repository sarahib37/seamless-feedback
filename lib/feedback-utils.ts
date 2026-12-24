
import { Timestamp } from "firebase-admin/firestore";

export function serializeFeedback(
  data: Record<string, any>,
  id: string
) {
  return {
    ...data,
    id,
    created_at:
      data.created_at instanceof Timestamp
        ? data.created_at.toDate().toISOString()
        : data.created_at ?? null,
    updated_at:
      data.updated_at instanceof Timestamp
        ? data.updated_at.toDate().toISOString()
        : data.updated_at ?? null,
  };
}

// Initial attention rule. Adjust this if your original
// Supabase view used a different definition.
export function calculateNeedsAttention(data: {
  overall_rating?: number;
  experienced_problem?: boolean;
  problem_resolved?: string | null;
  follow_up_requested?: boolean;
}) {
  return (
    (data.overall_rating ?? 5) <= 2 ||
    data.follow_up_requested === true ||
    (
      data.experienced_problem === true &&
      data.problem_resolved !== "yes"
    )
  );
}
