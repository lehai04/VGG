import event from "./next-move.json" with { type: "json" };

import { completedNextMoveSession } from "./next-move-history.js";

export const defaultNextMove = {
  archivedSessions: [completedNextMoveSession],
  isOpen: true,
  visibility: "PUBLIC" as "PUBLIC" | "PRIVATE",
  ...event,
  sessions: event.sessions.map((session) => ({
    ...session,
    enPrograms: [] as string[][],
  })),
  name: "The Next Move",
  enLabel: "Info Session · Master's Intake 1/2027",
  introduction:
    "Tìm hiểu ngành học, trao đổi với đại diện các Khoa và nhận hướng dẫn chuẩn bị hồ sơ Thạc sĩ Đợt 1/2027 cùng Viện Sau đại học Văn Lang.",
  enIntroduction:
    "Explore master's programmes, meet faculty representatives and get application guidance for Intake 1/2027 at Van Lang University.",
  supportPhone: "0988 48 6869",
  supportEmail: "tuyensinh.sdh@vlu.edu.vn",
};
export type NextMoveConfig = typeof defaultNextMove;

/** The evening session must stay open until its own published end time. */
export function isNextMoveSessionOpen(
  id: string,
  now: number,
  config = defaultNextMove,
): boolean {
  const session = config.sessions.find((item) => item.id === id);
  return Boolean(session && now <= Date.parse(session.endsAt));
}

export function nextMoveDatesLabel(
  english = false,
  config = defaultNextMove,
): string {
  const days = config.sessions.map((session) =>
    session.startsAt.slice(0, 10).split("-").reverse().join("/"),
  );
  if (days.length === 1) return days[0];
  return `${days.slice(0, -1).join(", ")}${english ? " & " : " và "}${days.at(-1)}`;
}

export function nextMoveScheduleLabel(
  english = false,
  config = defaultNextMove,
): string {
  return `${config.sessions.map((session) => `${session.startsAt.slice(5, 10).split("-").reverse().join("/")}: ${session.time}`).join(" · ")} · ${english ? "Vietnam time · Online" : "Giờ Việt Nam · Trực tuyến"}`;
}
