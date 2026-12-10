import type { ManagedEventInput } from "../../backend/src/modules/events/managed-schema";
export type EventDefinition = ManagedEventInput;
export type FormField = EventDefinition["fields"][number];
export type FormDesign = NonNullable<EventDefinition["formDesign"]>;
export type FormSection = FormDesign["sections"][number];
export const defaultDesign = (): FormDesign => ({
  scheduleTitle: "Lịch tổ chức",
  scheduleHtml: "",
  enScheduleHtml: "",
  showSessionSelection: true,
  enScheduleTitle: "Event schedule",
  theme: "rose",
  accentColor: "#d71936",
  titleHtml: "",
  enTitleHtml: "",
  introductionHtml: "",
  enIntroductionHtml: "",
  sections: [],
  support: {
    title: "Cần hỗ trợ?",
    enTitle: "Need help?",
    phone: "",
    email: "",
    bodyHtml: "",
    enBodyHtml: "",
    imageUrl: "",
    imageAlt: "",
    enImageAlt: "",
  },
});
export function getDesign(event: EventDefinition): FormDesign {
  const base = defaultDesign();
  return {
    ...base,
    ...event.formDesign,
    showSessionSelection:
      event.formDesign?.showSessionSelection ??
      event.sessions.some((session) =>
        Boolean(session.date && session.startTime),
      ),
    support: { ...base.support, ...event.formDesign?.support },
    sections: event.formDesign?.sections ?? [],
  };
}
export function plainText(html: string) {
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}
