import {
  defaultDesign,
  type EventDefinition,
  type FormDesign,
  type FormField,
  type FormSection,
} from "../../../../shared/event-form/types";
const field = (
  id: string,
  type: FormField["type"],
  label: string,
  enLabel: string,
  sectionId: string,
  required = true,
  options: [string, string][] = [],
): FormField => ({
  id,
  type,
  label,
  enLabel,
  sectionId,
  required,
  width: "full",
  options: options.map(([label, enLabel], index) => ({
    id: `${id}-${index + 1}`,
    label,
    enLabel,
  })),
});
const section = (
  id: string,
  title: string,
  enTitle: string,
  showSessions = false,
): FormSection => ({
  id,
  title,
  enTitle,
  descriptionHtml: "",
  enDescriptionHtml: "",
  showSessions,
});
export const formTemplates = [
  {
    id: "blank",
    title: "Tự tạo từ đầu",
    description: "Canvas trống để tự thêm section và câu hỏi.",
    theme: "minimal",
  },
  {
    id: "next-move",
    title: "Tư vấn · The Next Move",
    description: "Liên hệ, ngành quan tâm, buổi tham dự và nhu cầu tư vấn.",
    theme: "rose",
  },
  {
    id: "workshop",
    title: "Hội thảo / Workshop",
    description: "Thông tin cá nhân, đơn vị công tác và câu hỏi cho diễn giả.",
    theme: "ocean",
  },
  {
    id: "community",
    title: "Gặp gỡ & giao lưu",
    description: "Thông tin tham dự, nhu cầu hỗ trợ và kỳ vọng sự kiện.",
    theme: "forest",
  },
] as const;
export function applyFormTemplate(id: string): {
  fields: FormField[];
  formDesign: FormDesign;
} {
  const design = defaultDesign();
  design.showSessionSelection = false;
  design.support.phone = "0988 48 6869";
  design.support.email = "tuyensinh.sdh@vlu.edu.vn";
  design.titleHtml = "<p>Đăng ký tham dự</p>";
  design.enTitleHtml = "<p>Register to attend</p>";
  if (id === "blank")
    return {
      fields: [],
      formDesign: {
        ...design,
        theme: "rose",
        accentColor: "#d71936",
        sections: [section("section-1", "Section 1", "Section 1")],
      },
    };
  const contact = [
    field("fullName", "text", "Họ và tên", "Full name", "contact"),
    {
      ...field("phone", "tel", "Số điện thoại", "Phone number", "contact"),
      width: "half" as const,
    },
    {
      ...field("email", "email", "Email", "Email", "contact"),
      width: "half" as const,
    },
  ];
  design.sections = [
    section("contact", "Thông tin liên hệ", "Contact information"),
    section("attendance", "Buổi tham dự", "Sessions", true),
    section("needs", "Thông tin bổ sung", "Additional information"),
  ];
  if (id === "next-move") {
    design.scheduleTitle = "Lịch tư vấn";
    design.enScheduleTitle = "Counselling schedule";
    design.sections[1].title = "Ngành và buổi tham dự";
    design.sections[1].enTitle = "Programme and sessions";
    design.sections[2].title = "Nhu cầu tư vấn";
    design.sections[2].enTitle = "Counselling needs";
    return {
      formDesign: design,
      fields: [
        ...contact,
        field(
          "isVluAlumnus",
          "single",
          "Bạn có phải là cựu sinh viên Văn Lang không?",
          "Are you a Van Lang alumnus?",
          "contact",
          true,
          [
            ["Có", "Yes"],
            ["Không", "No"],
          ],
        ),
        field(
          "programme",
          "select",
          "Ngành thạc sĩ quan tâm",
          "Master's programme of interest",
          "attendance",
          true,
          [
            ["Chưa xác định ngành", "Not decided yet"],
            ["Quản trị kinh doanh", "Business Administration"],
            ["Kinh doanh thương mại", "Commercial Business"],
            [
              "Logistics và Quản lý chuỗi cung ứng",
              "Logistics and Supply Chain Management",
            ],
            ["Tài chính – Ngân hàng", "Finance and Banking"],
            ["Kế toán", "Accounting"],
            ["Luật Kinh tế", "Economic Law"],
            ["Kỹ thuật môi trường", "Environmental Engineering"],
            [
              "Quản lý tài nguyên và môi trường",
              "Natural Resources and Environmental Management",
            ],
            ["Công nghệ sinh học", "Biotechnology"],
            ["Kỹ thuật ô tô", "Automotive Engineering"],
            ["Kỹ thuật xây dựng", "Civil Engineering"],
            ["Kiến trúc", "Architecture"],
            ["Công nghệ thông tin", "Information Technology"],
            ["Quan hệ công chúng", "Public Relations"],
            ["Marketing", "Marketing"],
            ["Mỹ thuật ứng dụng", "Applied Fine Arts"],
            [
              "Lý luận và Lịch sử mỹ thuật ứng dụng",
              "Theory and History of Applied Fine Arts",
            ],
            ["Ngôn ngữ Anh", "English Language"],
            ["Quản trị khách sạn", "Hotel Management"],
          ],
        ),
        field(
          "applicationStage",
          "select",
          "Tình trạng hồ sơ",
          "Application stage",
          "needs",
          false,
          [
            ["Đang tìm hiểu chương trình", "Exploring programmes"],
            ["Đang chuẩn bị hồ sơ", "Preparing an application"],
            ["Đã đăng ký xét tuyển", "Application submitted"],
          ],
        ),
        field(
          "question",
          "textarea",
          "Câu hỏi muốn gửi trước",
          "Questions for the event",
          "needs",
          false,
        ),
      ],
    };
  }
  if (id === "workshop")
    return {
      formDesign: { ...design, theme: "ocean", accentColor: "#176a91" },
      fields: [
        ...contact,
        field(
          "organization",
          "text",
          "Đơn vị công tác / Trường học",
          "Organization / Institution",
          "contact",
          false,
        ),
        field(
          "question",
          "textarea",
          "Câu hỏi cho diễn giả",
          "Questions for the speaker",
          "needs",
          false,
        ),
      ],
    };
  return {
    formDesign: { ...design, theme: "forest", accentColor: "#21724b" },
    fields: [
      ...contact,
      field(
        "expectation",
        "textarea",
        "Bạn mong đợi điều gì ở sự kiện?",
        "What do you hope to gain from this event?",
        "needs",
        false,
      ),
      field(
        "support",
        "textarea",
        "Nhu cầu hỗ trợ đặc biệt",
        "Accessibility or other support needs",
        "needs",
        false,
      ),
    ],
  };
}
export function newEventDefinition(): EventDefinition {
  return {
    title: "",
    enTitle: "",
    description: "",
    enDescription: "",
    registrationEnabled: true,
    isOpen: true,
    visibility: "PUBLIC",
    sessions: [
      {
        id: "session-1",
        date: "",
        startTime: "",
        endTime: "",
        location: "",
        enLocation: "",
      },
    ],
    ...applyFormTemplate("blank"),
  };
}
