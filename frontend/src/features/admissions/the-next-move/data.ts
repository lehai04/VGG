import "server-only";
import { cache } from "react";
import {
  defaultNextMove,
  type NextMoveConfig,
} from "../../../../../backend/src/modules/events/next-move-schedule";

export const getNextMoveConfiguration = cache(async (): Promise<NextMoveConfig> => {
  const backend = process.env.BACKEND_INTERNAL_URL;
  if (!backend) return defaultNextMove;
  const response = await fetch(`${backend}/api/public/events/next-move/configuration`, {
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
  });
  if (response.status === 404) {
    const missing = await response.json().catch(() => null);
    // Preserve the existing event only when an older backend has no configuration route.
    // An explicit private-event response or an unknown 404 must stay hidden.
    if (
      missing?.statusCode === 404 &&
      missing?.error === "Not Found" &&
      missing?.message === "Route GET:/api/public/events/next-move/configuration not found"
    )
      return defaultNextMove;
    return { ...defaultNextMove, visibility: "PRIVATE", isOpen: false };
  }
  if (!response.ok) throw new Error("Không thể tải cấu hình Info Session.");
  return (await response.json()).data.item;
});
