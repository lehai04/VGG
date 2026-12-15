import type { NextMoveConfig } from "../../../../../backend/src/modules/events/next-move-schedule";
import { defaultNextMove } from "../../../../../backend/src/modules/events/next-move-schedule";

export function nextMoveDisplaySchedule(event: NextMoveConfig): NextMoveConfig {
  // Older backends omit this property; an explicit empty array stays empty.
  const archived = event.archivedSessions ?? defaultNextMove.archivedSessions;
  const currentIds = new Set(event.sessions.map((session) => session.id));
  return {
    ...event,
    sessions: [
      ...archived.filter((session) => !currentIds.has(session.id)),
      ...event.sessions,
    ].sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt)),
  };
}
