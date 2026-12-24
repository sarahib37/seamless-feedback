
export interface AdminFeedbackSearch {
    q?: string;
    rating?: string;
    status?: string;
    source?: string;
    attention?: string;
    from?: string;
    to?: string;
    cursor?: string;
  }
  
  export const FEEDBACK_PAGE_SIZE = 25;
  
  export interface FeedbackRecord {
    id: string;
    source: string | null;
  
    overall_rating: number;
    cleanliness_rating: number | null;
    comfort_rating: number | null;
    staff_service_rating: number | null;
    checkin_checkout_rating: number | null;
    facilities_rating: number | null;
    value_rating: number | null;
  
    enjoyed_most: string | null;
    improvement_feedback: string | null;
  
    experienced_problem: boolean | null;
    problem_description: string | null;
    problem_resolved: "yes" | "partially" | "no" | null;
  
    would_return:
      | "definitely"
      | "probably"
      | "not_sure"
      | "probably_not"
      | null;
  
    recommendation_score: number | null;
  
    follow_up_requested: boolean;
  
    guest_name: string | null;
    guest_phone: string | null;
    guest_email: string | null;
  
    status:
      | "new"
      | "reviewed"
      | "follow_up_required"
      | "resolved";
  
    needs_attention: boolean;
  
    created_at: string;
    updated_at?: string | null;
  }
  
  export interface AdminOverview {
    summary: {
      total_feedback: number;
      average_overall_rating: number | null;
      average_recommendation_score: number | null;
      would_return_percent: number;
      needs_attention_count: number;
    } | null;
  
    categories: {
      category: string;
      average_rating: number;
    }[];
  
    trends: {
      week_start: string;
      average_rating: number;
    }[];
  }
  
  export interface FeedbackList {
    rows: FeedbackRecord[];
    pageSize: number;
    hasMore: boolean;
    nextCursor: string | null;
  }
  
  async function apiRequest<T>(
    url: string,
    options?: RequestInit
  ): Promise<T> {
    const response = await fetch(url, {
      ...options,
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/json",
        ...options?.headers,
      },
      cache: "no-store",
    });
  
    const result = await response.json().catch(() => ({}));
  
    if (!response.ok) {
      throw new Error(
        result.error ||
          result.message ||
          "Something went wrong. Please try again."
      );
    }
  
    return result as T;
  }
  
  /**
   * Dashboard analytics
   */
  export async function getAdminOverview(): Promise<AdminOverview> {
    const result = await apiRequest<{
      summary: {
        total_feedback: number;
        average_rating: number;
        average_recommendation: number;
        would_return_percentage: number;
        needs_attention: number;
      };
      categories: {
        category: string;
        average: number;
      }[];
      weekly_trends: {
        week: string;
        average: number;
        count: number;
      }[];
    }>("/api/admin/feedback/analytics");
  
    return {
      summary: {
        total_feedback: result.summary.total_feedback,
        average_overall_rating:
          result.summary.average_rating,
        average_recommendation_score:
          result.summary.average_recommendation,
        would_return_percent:
          result.summary.would_return_percentage,
        needs_attention_count:
          result.summary.needs_attention,
      },
  
      categories: result.categories.map((item) => ({
        category: item.category,
        average_rating: item.average,
      })),
  
      trends: result.weekly_trends.map((item) => ({
        week_start: item.week,
        average_rating: item.average,
      })),
    };
  }
  
  /**
   * Paginated feedback list
   */
  export async function getFeedbackList(
    filters: AdminFeedbackSearch = {}
  ): Promise<FeedbackList> {
    const params = new URLSearchParams();
  
    Object.entries(filters).forEach(([key, value]) => {
      if (value?.trim()) {
        params.set(key, value.trim());
      }
    });
  
    const result = await apiRequest<{
      feedback: FeedbackRecord[];
      pageSize: number;
      hasMore: boolean;
      nextCursor: string | null;
    }>(
      `/api/admin/feedback?${params.toString()}`
    );
  
    return {
      rows: result.feedback,
      pageSize: result.pageSize,
      hasMore: result.hasMore,
      nextCursor: result.nextCursor,
    };
  }
  
  /**
   * Individual feedback response
   */
  export async function getFeedbackDetail(
    id: string
  ): Promise<FeedbackRecord> {
    const result = await apiRequest<{
      feedback: FeedbackRecord;
    }>(
      `/api/admin/feedback/${encodeURIComponent(id)}`
    );
  
    return result.feedback;
  }
  
  /**
   * Update feedback status
   */
  export async function updateFeedbackStatus(
    id: string,
    status: FeedbackRecord["status"]
  ): Promise<FeedbackRecord> {
    const result = await apiRequest<{
      success: boolean;
      feedback: FeedbackRecord;
    }>(
      `/api/admin/feedback/${encodeURIComponent(id)}`,
      {
        method: "PATCH",
        body: JSON.stringify({ status }),
      }
    );
  
    return result.feedback;
  }
  