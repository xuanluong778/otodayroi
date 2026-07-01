import { API_BASE } from "@/lib/types";
import { getToken } from "@/lib/auth";

export type CarTrackEvent = "view" | "phone_click" | "zalo_click" | "contact_submit";

export interface TrackExtra {
  buyer_name?: string;
  buyer_phone?: string;
  buyer_email?: string;
  message?: string;
}

const firedViews = new Set<number>();

export async function trackCarEvent(
  listingId: number,
  eventType: CarTrackEvent,
  extra?: TrackExtra,
): Promise<void> {
  if (eventType === "view") {
    if (firedViews.has(listingId)) return;
    firedViews.add(listingId);
  }

  const headers: Record<string, string> = { "Content-Type": "application/json" };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  try {
    await fetch(`${API_BASE}/cars/${listingId}/track`, {
      method: "POST",
      headers,
      body: JSON.stringify({ event_type: eventType, ...extra }),
      keepalive: eventType !== "view",
    });
  } catch {
    // tracking không chặn UX
  }
}
