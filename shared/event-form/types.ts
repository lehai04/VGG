// Public data contract: keep browser consumers independent of backend validators.
export type EventDefinition = {
  isOpen: boolean;
  visibility: "PUBLIC" | "PRIVATE";
  title: string;
  enTitle: string;
  description: string;
  enDescription: string;
  registrationEnabled: boolean;
  sessions: {
    id: string;
    date: string;
    startTime: string;
    endTime: string;
    location: string;
    enLocation: string;
    title?: string;
    enTitle?: string;
    summaryHtml?: string;
    enSummaryHtml?: string;
  }[];
  fields: {
    id: string;
    type:
      | "text"
      | "textarea"
      | "email"
      | "tel"
      | "number"
      | "date"
      | "single"
      | "multiple"
      | "select"
      | "rating";
    label: string;
    enLabel: string;
    required: boolean;
    sectionId?: string;
    width?: "full" | "half";
    labelHtml?: string;
    enLabelHtml?: string;
    options: { id: string; label: string; enLabel: string }[];
  }[];
  formDesign?: {
    scheduleTitle: string;
    enScheduleTitle: string;
    scheduleHtml: string;
    enScheduleHtml: string;
    showSessionSelection: boolean;
    theme: "rose" | "ocean" | "forest" | "minimal";
    accentColor: string;
    titleHtml: string;
    enTitleHtml: string;
    introductionHtml: string;
    enIntroductionHtml: string;
    sections: {
      id: string;
      title: string;
      enTitle: string;
      titleHtml?: string;
      enTitleHtml?: string;
      descriptionHtml: string;
      enDescriptionHtml: string;
      showSessions: boolean;
    }[];
    support: {
      title: string;
      enTitle: string;
      phone: string;
      email: string;
      bodyHtml: string;
      enBodyHtml: string;
      imageUrl: string;
      imageAlt: string;
      enImageAlt: string;
    };
  };
};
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
