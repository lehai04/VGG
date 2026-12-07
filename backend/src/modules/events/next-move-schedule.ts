import event from "./next-move.json" with { type: "json" };

/** The evening session must stay open until its own published end time. */
export function isNextMoveSessionOpen(id: string, now: number): boolean {
  const session = event.sessions.find((item) => item.id === id);
  return Boolean(session && now <= Date.parse(session.endsAt));
}

export function nextMoveDatesLabel(english = false): string {
  const days = event.sessions.map((session) => session.day);
  return `${days.slice(0, -1).join(", ")}${english ? " & " : " và "}${days.at(-1)}`;
}

export function nextMoveScheduleLabel(english = false): string {
  return `${event.sessions.map((session) => `${session.day}/12: ${session.time}`).join(" · ")} · ${english ? "Vietnam time · Online" : "Giờ Việt Nam · Trực tuyến"}`;
}
