import "server-only";
import type { ManagedEventInput } from "../../../../backend/src/modules/events/managed-schema";
export type PublicEvent = ManagedEventInput & { id: string; publishedAt: string };
export type EventListing = {
  items: PublicEvent[];
  total: number;
  page: number;
  totalPages: number;
};
async function eventFetch(path: string) {
  const backend = process.env.BACKEND_INTERNAL_URL;
  if (!backend) throw new Error("Events backend is not configured");
  return fetch(`${backend}/api/public/events${path}`, {
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
  });
}
export async function getEvents(page = 1, limit = 12): Promise<EventListing> {
  const response = await eventFetch(`?page=${page}&limit=${limit}`);
  if (!response.ok) throw new Error("Unable to load events");
  return (await response.json()).data;
}
export async function getEvent(
  id: string,
): Promise<(PublicEvent & { availableSessionIds: string[] }) | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const response = await eventFetch(`/${id}`);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error("Unable to load event");
  const event: PublicEvent = (await response.json()).data.item;
  const now = Date.now();
  return {
    ...event,
    availableSessionIds: event.sessions
      .filter((s) => new Date(`${s.date}T${s.endTime || s.startTime}:00+07:00`).getTime() > now)
      .map((s) => s.id),
  };
}
