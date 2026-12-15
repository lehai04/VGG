import type { NextMoveConfig } from "../../../../../backend/src/modules/events/next-move-schedule";

// Keep completed sessions visible without adding them back to registration choices.
const december13: NextMoveConfig["sessions"][number] = {
  id: "2026-12-13",
  day: "13",
  startsAt: "2026-12-13T13:30:00+07:00",
  endsAt: "2026-12-13T15:00:00+07:00",
  time: "13:30–15:00",
  title: "Kinh doanh, logistics, tài chính và luật",
  enTitle: "Business, logistics, finance and law",
  short: "Kinh doanh, logistics, tài chính và luật",
  enShort: "Business, logistics, finance and law",
  summary: "Quản trị kinh doanh, Logistics và Quản lý chuỗi cung ứng, Tài chính – Ngân hàng, Kế toán, Luật Kinh tế.",
  enSummary: "Business Administration, Logistics and Supply Chain Management, Finance and Banking, Accounting, Economic Law.",
  reason: "Buổi tư vấn ngày 13/12/2026 đã diễn ra.",
  programs: [],
  enPrograms: [],
};

export function nextMoveDisplaySchedule(event: NextMoveConfig): NextMoveConfig {
  if (event.id !== "the-next-move-2026-12" || event.sessions.some(session => session.id === december13.id)) return event;
  return {
    ...event,
    sessions: [december13, ...event.sessions].sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt)),
  };
}
