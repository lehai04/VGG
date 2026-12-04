// Nguồn: Sổ làm việc1.xlsx, Trang_tính1, các ô B4:O4, C5. Mã ngành và thông tin chưa xác nhận được giữ theo nguồn.
import { programmeSharedContent } from "./shared-content";
import type { Programme, ProgrammePageContent } from "../programmes";
import type { CurriculumTrack } from "../curricula";
export const tamLyHocProgramme: Programme = {
  id: "tam-ly-hoc",
  code: "310401",
  title: "Tâm lý học",
  englishTitle: "Master of Psychology",
  degree: "Thạc sĩ",
  field: "Luật, Nhân văn & Truyền thông",
  orientation: "Ứng dụng và nghiên cứu",
  orientations: ["Ứng dụng", "Nghiên cứu"],
  credits: 53,
  creditsLabel: "53–60",
  duration: "20 tháng",
  studyMode: "Chính quy",
  summary: "Thấu hiểu con người – Nâng tầm chuyên môn – Kiến tạo giá trị cho cộng đồng.",
  tuition: "Chưa có thông tin",
  intake: "Tuyển sinh Thạc sĩ",
};
export const tamLyHocPageContent: ProgrammePageContent = {
  hero: {
    ...programmeSharedContent.hero,
    heroLead: "Thấu hiểu con người – Nâng tầm chuyên môn – Kiến tạo giá trị cho cộng đồng.",
    heroTitle: "Tâm lý học",
    heroSlogan: "FUTURE",
  },
  facts: {
    ...programmeSharedContent.facts,
    quickFactsDetailed: [
      {
        label: "Mã ngành",
        value: "310401",
        detail: "Trình độ: Thạc sĩ",
      },
      {
        label: "Khối lượng chương trình",
        value: "53–60 tín chỉ",
        detail: "Ứng dụng: 53 tín chỉ · Nghiên cứu: 60 tín chỉ",
      },
      {
        label: "Thời gian đào tạo",
        value: "20 tháng",
        detail: "Cho cả hai định hướng",
      },
      {
        label: "Hình thức đào tạo",
        value: "Chính quy",
        detail: "5 học kỳ",
      },
      {
        label: "Ngôn ngữ đào tạo",
        value: "Tiếng Việt",
      },
      {
        label: "Học phí toàn khóa",
        value: "Chưa có thông tin",
      },
    ],
  },
  section01: {
    ...programmeSharedContent.overview,
    sectionNumber: "01",
    overviewTitle: "Tổng quan chương trình",
    headline: "Thấu hiểu con người. Kiến tạo giá trị bền vững.",
    overview: [
      "Chương trình Thạc sĩ Tâm lý học tại Trường Đại học Văn Lang được xây dựng nhằm bổ sung, cập nhật và nâng cao kiến thức lý luận, thực tiễn, phát triển năng lực chuyên môn chuyên sâu về tâm lý học theo định hướng nghiên cứu tâm lý và định hướng ứng dụng trong tham vấn.",
      "Chương trình trang bị cho học viên khả năng vận dụng kiến thức chuyên ngành và phương pháp nghiên cứu khoa học, các lý thuyết và kỹ thuật tham vấn tâm lý trong hỗ trợ cá nhân, nhóm và cộng đồng; đồng thời phát triển năng lực sử dụng các phương pháp, công cụ đánh giá tâm lý trong nghiên cứu và thực hành nghề nghiệp.",
      "Bên cạnh đó, học viên được phát triển khả năng ứng dụng tâm lý học trong lĩnh vực tổ chức, nhân sự, tuyển dụng, đào tạo và phát triển nguồn nhân lực, góp phần nâng cao hiệu quả hoạt động của cá nhân và tổ chức.",
      "Văn bằng tốt nghiệp: Thạc sĩ Tâm lý học (Master of Psychology).",
    ],
    focusAreas: [
      "Nghiên cứu tâm lý",
      "Tham vấn tâm lý",
      "Lượng giá tâm lý",
      "Sức khỏe tâm thần",
      "Tâm lý học tổ chức",
      "Phát triển con người",
    ],
    tags: ["Ứng dụng", "Nghiên cứu"],
  },
  section02: {
    ...programmeSharedContent.highlights,
    sectionNumber: "02",
    highlights: [
      {
        title: "Kiến thức chuyên sâu và tiếp cận liên ngành",
        text: "Kết hợp kiến thức tâm lý học với khoa học thần kinh, đa dạng văn hóa và những tiến bộ khoa học – công nghệ để phân tích, đánh giá các vấn đề tâm lý trong nhiều bối cảnh khác nhau.",
      },
      {
        title: "Phát triển năng lực tham vấn tâm lý",
        text: "Vận dụng các lý thuyết, mô hình và kỹ thuật tham vấn dựa trên bằng chứng khoa học, đáp ứng nhu cầu hỗ trợ tâm lý của cá nhân, nhóm và cộng đồng.",
      },
      {
        title: "Nâng cao năng lực nghiên cứu khoa học",
        text: "Tiếp cận các phương pháp nghiên cứu định lượng, định tính và phân tích dữ liệu nâng cao, phát triển tư duy phản biện và khả năng nghiên cứu độc lập.",
      },
      {
        title: "Ứng dụng công nghệ số và trí tuệ nhân tạo",
        text: "Khai thác công nghệ số, công cụ phân tích dữ liệu và AI trong nghiên cứu, tham vấn và cập nhật kiến thức chuyên môn, bảo đảm các nguyên tắc đạo đức và bảo mật.",
      },
      {
        title: "Ứng dụng tâm lý học trong tổ chức và cộng đồng",
        text: "Phát triển khả năng vận dụng kiến thức tâm lý học vào giáo dục, quản trị nhân sự, phát triển nguồn nhân lực và các chương trình hỗ trợ sức khỏe tinh thần.",
      },
      {
        title: "Đề cao đạo đức và trách nhiệm nghề nghiệp",
        text: "Hình thành năng lực thực hành nghề nghiệp có trách nhiệm, tuân thủ các chuẩn mực đạo đức, chủ động phát triển chuyên môn và học tập suốt đời.",
      },
    ],
    learningOutcomes: {
      intro: "",
      items: [
        {
          code: "PLO 1",
          title: "Kiến thức chuyên sâu và tích hợp liên ngành",
          text: "Ứng dụng: Đánh giá các vấn đề tâm lý trong thực hành tham vấn trên cơ sở kiến thức chuyên sâu của Tâm lý học và tri thức liên ngành.\n\nNghiên cứu: Đánh giá các hiện tượng và vấn đề tâm lý trong các bối cảnh nghiên cứu khác nhau trên cơ sở kiến thức chuyên sâu của Tâm lý học và tri thức liên ngành.",
        },
        {
          code: "PLO 2",
          title: "Lựa chọn phương pháp chuyên môn phù hợp",
          text: "Ứng dụng: Lựa chọn phương pháp hỗ trợ dựa trên nhu cầu tâm lý và bằng chứng khoa học trong thực hành tham vấn.\n\nNghiên cứu: Lựa chọn phương pháp nghiên cứu và phương pháp phân tích dữ liệu nâng cao phù hợp trong nghiên cứu Tâm lý học.",
        },
        {
          code: "PLO 3",
          title: "Kỹ năng chuyên môn và ứng dụng công nghệ",
          text: "Ứng dụng: Vận dụng linh hoạt kỹ năng tham vấn và giao tiếp chuyên môn, kết hợp cùng các công cụ chuyên dụng và công nghệ số (bao gồm AI) trong thực tiễn tham vấn.\n\nNghiên cứu: Thực hiện hiệu quả các hoạt động nghiên cứu tâm lý học thông qua hệ thống phương pháp, công cụ phân tích dữ liệu và công nghệ số (bao gồm AI), kết hợp đồng bộ với các hình thức trao đổi học thuật chuyên môn.",
        },
        {
          code: "PLO 4",
          title: "Thiết kế và phát triển giải pháp chuyên môn",
          text: "Ứng dụng: Xây dựng kế hoạch tham vấn tâm lý bám sát nhu cầu thực tiễn và đặc điểm của đối tượng, góp phần nâng cao chất lượng cùng đổi mới phương thức thực hành tham vấn.\n\nNghiên cứu: Thiết kế các hoạt động nghiên cứu Tâm lý học phù hợp với vấn đề và mục tiêu nghiên cứu, hướng tới phát triển tri thức mới và đổi mới sáng tạo.",
        },
        {
          code: "PLO 5",
          title: "Năng lực phát triển chuyên môn độc lập",
          text: "Ứng dụng: Phát triển độc lập năng lực chuyên môn thông qua tự học, nghiên cứu, phản tư nghề nghiệp và cập nhật bằng chứng khoa học.\n\nNghiên cứu: Phát triển độc lập năng lực chuyên môn tâm lý học thông qua hoạt động tự học, nghiên cứu, đổi mới sáng tạo và cập nhật tri thức.",
        },
        {
          code: "PLO 6",
          title: "Đạo đức, trách nhiệm và năng lực dẫn dắt",
          text: "Ứng dụng: Thể hiện trách nhiệm, đạo đức nghề nghiệp và năng lực dẫn dắt trong hoạt động tham vấn và chuyên môn Tâm lý học.\n\nNghiên cứu: Thể hiện trách nhiệm, đạo đức nghề nghiệp và năng lực dẫn dắt trong hoạt động nghiên cứu và chuyên môn Tâm lý học.",
        },
      ],
    },
  },
  section03: {
    sectionNumber: "03",
    audienceHeading: "Chương trình phù hợp với ai?",
    audience: [
      {
        title: "Người làm việc trong lĩnh vực tâm lý",
        text: "Nâng cao năng lực nghiên cứu, tham vấn và lượng giá tâm lý",
      },
      {
        title: "Người làm việc trong lĩnh vực giáo dục",
        text: "Ứng dụng tâm lý học trong giáo dục, tham vấn học đường và hỗ trợ người học",
      },
      {
        title: "Người làm việc trong lĩnh vực y tế",
        text: "Phát triển kiến thức về tâm lý và hỗ trợ sức khỏe tinh thần",
      },
      {
        title: "Người làm công tác tổ chức, nhân sự",
        text: "Ứng dụng tâm lý học trong đánh giá, đào tạo và phát triển nguồn nhân lực",
      },
      {
        title: "Người làm công tác xã hội",
        text: "Xây dựng và triển khai các chương trình hỗ trợ tâm lý cho cộng đồng",
      },
      {
        title: "Người định hướng nghiên cứu",
        text: "Phát triển năng lực nghiên cứu chuyên sâu và tiếp tục học tập ở trình độ tiến sĩ",
      },
    ],
    requirements: [
      {
        title: "Ngành tốt nghiệp có phù hợp?",
        paragraphs: [
          "Người dự tuyển tốt nghiệp đại học ngành Tâm lý học, Tâm lý giáo dục, Tâm lý học lâm sàng hoặc Tham vấn học đường được dự tuyển mà không phải học bổ sung kiến thức và không yêu cầu thâm niên công tác. Người tốt nghiệp các ngành gần thuộc lĩnh vực y tế, công tác xã hội, giáo dục, sư phạm và các ngành khác trong danh mục như Triết học, Xã hội học, Nhân học, Quản lý giáo dục cần hoàn thành chương trình bổ sung kiến thức từ 9–12 tín chỉ, đồng thời có tối thiểu 3 tháng thực tập hoặc làm việc tại các đơn vị có hoạt động liên quan đến tâm lý học, tham vấn tâm lý, sức khỏe tâm thần hoặc chăm sóc sức khỏe nói chung.",
        ],
      },
      {
        title: "Phương thức tuyển sinh",
        paragraphs: [
          "Chương trình Thạc sĩ Tâm lý học tuyển sinh thông qua ba vòng: xét duyệt hồ sơ dự tuyển, bài luận cá nhân theo hình thức thi tập trung và phỏng vấn chuyên môn. Quá trình tuyển chọn tập trung đánh giá kiến thức nền tảng, khả năng tư duy và vận dụng kiến thức vào thực tiễn, động lực học tập, kinh nghiệm, định hướng chuyên môn và mức độ phù hợp của ứng viên với chương trình đào tạo. Kết quả tuyển chọn được xác định trên cơ sở kết quả phỏng vấn và các quy định tuyển sinh hiện hành của Trường Đại học Văn Lang.",
        ],
      },
      {
        title: "Yêu cầu ngoại ngữ",
        paragraphs: [
          "Ứng viên đáp ứng yêu cầu ngoại ngữ khi có một trong các minh chứng sau:\n- Bằng tốt nghiệp đại học trở lên ngành ngôn ngữ nước ngoài hoặc chương trình được thực hiện chủ yếu bằng ngôn ngữ nước ngoài.\n- Bằng tốt nghiệp đại học trở lên do chính cơ sở đào tạo cấp trong thời gian không quá 2 năm, có chuẩn đầu ra ngoại ngữ từ Bậc 3 trở lên.",
        ],
      },
      {
        title: "Các hình thức minh chứng ngoại ngữ đầu vào",
        points: [
          "Văn bằng hoặc chứng chỉ ngoại ngữ tương đương Bậc 3 trở lên hoặc chứng chỉ tương đương được Bộ Giáo dục và Đào tạo công nhận, còn hiệu lực đến ngày đăng ký dự tuyển.",
          "Ứng viên nước ngoài theo học chương trình bằng tiếng Việt phải đáp ứng yêu cầu năng lực tiếng Việt từ Bậc 4 trở lên hoặc có văn bằng phù hợp theo quy định.",
        ],
      },
    ],
  },
  section04: {
    sectionNumber: "04",
    careerHeading: "Cơ hội nghề nghiệp và phát triển",
    headline: "Thấu hiểu con người - Phát triển chuyên môn - Lan tỏa giá trị.",
    intro:
      "Nền tảng kiến thức tâm lý học, năng lực nghiên cứu, tham vấn và lượng giá tâm lý mở ra nhiều hướng phát triển nghề nghiệp tại các cơ sở giáo dục,\nviện nghiên cứu, trung tâm tham vấn, doanh nghiệp, tổ chức xã hội và các đơn vị chăm sóc sức khỏe tâm thần.",
    careers: [
      {
        title: "Tham vấn và hỗ trợ tâm lý",
        sub: "Tham gia các hoạt động tham vấn, hỗ trợ tâm lý và triển khai chương trình chăm sóc sức khỏe tinh thần cho cá nhân, nhóm và cộng đồng.",
      },
      {
        title: "Lượng giá tâm lý",
        sub: "Vận dụng các phương pháp và công cụ đánh giá tâm lý phù hợp trong nghiên cứu, giáo dục và hoạt động hỗ trợ tâm lý.",
      },
      {
        title: "Tâm lý tổ chức và nhân sự",
        sub: "Tham gia đánh giá, đào tạo, phát triển nguồn nhân lực, nghiên cứu hành vi tổ chức và xây dựng môi trường làm việc tích cực.",
      },
      {
        title: "Phát triển dự án tâm lý và cộng đồng",
        sub: "Xây dựng, triển khai, điều phối và đánh giá các chương trình hỗ trợ tâm lý, nâng cao sức khỏe tinh thần và phát triển con người.",
      },
      {
        title: "Nghiên cứu tâm lý học",
        sub: "Tham gia nghiên cứu về tâm lý, hành vi, sức khỏe tinh thần và phát triển con người tại các trường đại học, viện và trung tâm nghiên cứu.",
      },
      {
        title: "Tiếp tục học tập nâng cao",
        sub: "Phát triển năng lực nghiên cứu chuyên sâu và tiếp tục học tập ở trình độ Tiến sĩ ngành Tâm lý học hoặc các lĩnh vực liên ngành phù hợp.",
      },
    ],
  },
  section05: {
    ...programmeSharedContent.curriculum,
    sectionNumber: "05",
    curriculumIntro: ["", ""],
    trackCredits: ["53 tín chỉ", "60 tín chỉ"],
    trackDurations: ["20 tháng", "20 tháng"],
    completion: {
      heading: "Hoàn thành chương trình",
      items: [
        "Học viên hoàn thành đầy đủ các học phần trong chương trình đào tạo, đáp ứng chuẩn ngoại ngữ tương đương Bậc 4 hoặc minh chứng phù hợp theo quy định.",
        "Bảo vệ luận văn hoặc đề án đạt điểm từ 5,5 trở lên; Hoàn thành việc chỉnh sửa, nộp và lưu trữ luận văn hoặc đề án, đồng thời thực hiện đầy đủ các nghĩa vụ theo quy định của Trường Đại học Văn Lang.",
      ],
    },
  },
  consultation: {
    ...programmeSharedContent.consultation,
    ctaHeading: ["Trao đổi về chương trình Tâm lý học"],
    ctaBody:
      "Liên hệ Viện Sau đại học để được tư vấn về chương trình, điều kiện dự tuyển và lộ trình học tập.",
  },
  faq: {
    ...programmeSharedContent.faq,
    faqs: [
      {
        question: "Chương trình Thạc sĩ Tâm lý học có những định hướng đào tạo nào?",
        answer:
          "Chương trình gồm hai định hướng: định hướng nghiên cứu tâm lý, tập trung phát triển năng lực nghiên cứu khoa học và phân tích dữ liệu; định hướng ứng dụng trong tham vấn, tập trung phát triển kỹ năng tham vấn, đánh giá và hỗ trợ tâm lý trong thực tiễn.",
      },
      {
        question: "Thời gian đào tạo của chương trình là bao lâu?",
        answer:
          "Cả hai định hướng đều có thời gian đào tạo 20 tháng, tổ chức theo 5 học kỳ. Định hướng ứng dụng gồm 53 tín chỉ và định hướng nghiên cứu gồm 60 tín chỉ.",
      },
      {
        question: "Tôi không tốt nghiệp ngành Tâm lý học có thể đăng ký dự tuyển không?",
        answer:
          "Có. Người tốt nghiệp ngành gần hoặc ngành khác thuộc danh mục tuyển sinh có thể đăng ký dự tuyển khi đáp ứng các điều kiện về bổ sung kiến thức, kinh nghiệm thực tiễn và các yêu cầu tuyển sinh của chương trình.",
      },
      {
        question: "Tôi cần học bao nhiêu tín chỉ bổ sung kiến thức nếu tốt nghiệp ngành khác?",
        answer:
          "Người tốt nghiệp ngành gần cần hoàn thành 9 tín chỉ bổ sung kiến thức. Người tốt nghiệp ngành khác thuộc danh mục tuyển sinh cần hoàn thành 12 tín chỉ bổ sung kiến thức. Người tốt nghiệp ngành đúng và ngành phù hợp không phải học bổ sung kiến thức.",
      },
      {
        question: "Chương trình có yêu cầu kinh nghiệm làm việc trước khi dự tuyển không?",
        answer:
          "Người tốt nghiệp ngành đúng và ngành phù hợp không yêu cầu thâm niên công tác. Người tốt nghiệp ngành gần hoặc ngành khác cần có tối thiểu 3 tháng thực tập hoặc làm việc tại các cơ sở, tổ chức có hoạt động liên quan đến tâm lý học, tham vấn tâm lý, sức khỏe tâm thần hoặc chăm sóc sức khỏe nói chung.",
      },
      {
        question: "Phương thức tuyển sinh của chương trình là gì?",
        answer:
          "Chương trình tuyển sinh thông qua ba vòng: xét duyệt hồ sơ dự tuyển, bài luận cá nhân theo hình thức thi tập trung và phỏng vấn chuyên môn. Quá trình tuyển chọn đánh giá kiến thức nền tảng, động lực học tập, kinh nghiệm thực tiễn và mức độ phù hợp của ứng viên với chương trình đào tạo.",
      },
      {
        question: "Chương trình yêu cầu trình độ ngoại ngữ như thế nào?",
        answer:
          "Người dự tuyển cần đáp ứng năng lực ngoại ngữ tương đương Bậc 3 trở lên và đạt trình độ tương đương Bậc 4 khi tốt nghiệp hoặc có các văn bằng, chứng chỉ phù hợp theo quy định.",
      },
      {
        question: "Chương trình có chú trọng thực hành tham vấn tâm lý không?",
        answer:
          "Có. Định hướng ứng dụng trong tham vấn tập trung phát triển năng lực vận dụng các lý thuyết, mô hình và kỹ thuật tham vấn tâm lý vào thực tiễn. Chương trình bao gồm 6 tín chỉ thực tập tốt nghiệp và 6 tín chỉ đồ án tốt nghiệp.",
      },
      {
        question: "Sau khi tốt nghiệp, tôi có thể hành nghề tham vấn tâm lý không?",
        answer:
          "Học viên có thể đảm nhận các vị trí chuyên môn và hỗ trợ chuyên môn trong lĩnh vực tham vấn, lượng giá và hỗ trợ tâm lý phù hợp với năng lực được đào tạo. Việc hành nghề chuyên sâu cần đáp ứng các điều kiện về chuyên môn, kinh nghiệm, đào tạo, giám sát chuyên môn và các quy định hiện hành.",
      },
      {
        question: "Sau khi tốt nghiệp, tôi có thể làm việc ở đâu?",
        answer:
          "Học viên có thể làm việc tại các trường đại học, cơ sở giáo dục, viện và trung tâm nghiên cứu, trung tâm tham vấn tâm lý, doanh nghiệp, tổ chức xã hội và các đơn vị có hoạt động liên quan đến tâm lý học, sức khỏe tinh thần và phát triển con người.",
      },
      {
        question: "Sau khi tốt nghiệp, tôi có thể tiếp tục học lên tiến sĩ không?",
        answer:
          "Có. Học viên có thể tiếp tục học tập và nghiên cứu ở trình độ tiến sĩ trong lĩnh vực Tâm lý học hoặc các lĩnh vực liên ngành phù hợp khi đáp ứng điều kiện tuyển sinh.",
      },
      {
        question: "Học phí của chương trình là bao nhiêu?",
        answer:
          "Thông tin học phí và các chính sách hỗ trợ tài chính được cập nhật theo thông báo tuyển sinh chính thức của Trường Đại học Văn Lang.",
      },
    ],
  },
};
export function getTamLyHocCurricula(): CurriculumTrack[] {
  return [
    {
      number: "01",
      title: "Định hướng ứng dụng",
      orientation: "Ứng dụng",
      subtitle: "53 tín chỉ – 20 tháng – 5 học kỳ",
      groups: [
        {
          title: "Kiến thức chung",
          totalCreditsLabel: "4 tín chỉ",
          courses: [
            {
              name: "Triết học",
              credits: 4,
              code: "81PHIL6014",
            },
          ],
        },
        {
          title: "Kiến thức cơ sở ngành",
          totalCreditsLabel: "23 tín chỉ",
          courses: [
            {
              name: "Tâm lý học phát triển theo dòng đời",
              credits: 2,
              code: "81PSYL7022",
            },
            {
              name: "Phương pháp nghiên cứu định lượng & Phân tích dữ liệu",
              credits: 3,
              code: "81PSYQ7033",
            },
            {
              name: "Phương pháp nghiên cứu định tính & Phân tích dữ liệu",
              credits: 3,
              code: "81PSYQ7043",
            },
            {
              name: "Đạo đức và đa dạng văn hóa trong nghiên cứu và thực hành tham vấn",
              credits: 3,
              code: "81PSYE7053",
            },
            {
              name: "Khoa học thần kinh và sức khỏe tâm thần",
              credits: 3,
              code: "81PSYN7063",
            },
            {
              name: "Các lý thuyết và mô hình tham vấn tâm lý",
              credits: 3,
              code: "81PSYT7073",
            },
            {
              name: "Nghiên cứu giới và tính dục",
              credits: 3,
              code: "81PSYG7083",
            },
            {
              name: "Tâm lý học xuyên văn hóa và văn hóa bản địa",
              credits: 3,
              code: "81PSYC7093",
            },
          ],
          description: ["Toàn bộ học phần thuộc nhóm bắt buộc."],
        },
        {
          title: "Kiến thức chuyên ngành",
          totalCreditsLabel: "6 tín chỉ",
          courses: [
            {
              name: "Nền tảng và bản sắc nghề tham vấn",
              credits: 3,
              code: "81PSYI7103",
            },
            {
              name: "Những nhân tố cốt lõi trong tham vấn",
              credits: 3,
              code: "81PSYC7113",
            },
          ],
        },
        {
          title: "Học phần tự chọn",
          totalCreditsLabel: "Tối thiểu 8 tín chỉ",
          courses: [
            {
              name: "Tâm trắc học và phát triển thang đo",
              credits: 3,
              code: "81PSYP7123",
              elective: true,
            },
            {
              name: "Trí tuệ nhân tạo trong sức khỏe tâm thần",
              credits: 3,
              code: "81PSYA7133",
              elective: true,
            },
            {
              name: "Tâm lý học giáo dục nâng cao",
              credits: 3,
              code: "81PSYA7143",
              elective: true,
            },
            {
              name: "Tâm lý học về Nghiện: Nghiên cứu và Các mô hình can thiệp",
              credits: 3,
              code: "81PSYP7153",
              elective: true,
            },
            {
              name: "Lý thuyết hệ thống và Tham vấn Cặp đôi & Gia đình",
              credits: 3,
              code: "81PSYS7163",
              elective: true,
            },
            {
              name: "Chương trình can thiệp và Tham vấn học đường nâng cao",
              credits: 3,
              code: "81PSYA7173",
              elective: true,
            },
            {
              name: "Năng động nhóm và Thực hành tham vấn nhóm",
              credits: 3,
              code: "81PSYG7183",
              elective: true,
            },
            {
              name: "Định hướng nghề nghiệp và tham vấn phát triển sự nghiệp",
              credits: 2,
              code: "81PSYC7192",
              elective: true,
            },
            {
              name: "Lý thuyết nhận thức hành vi và ứng dụng trong tham vấn cá nhân",
              credits: 2,
              code: "81PSYC7202",
              elective: true,
            },
            {
              name: "Tiếp cận Tập trung vào cảm xúc trong nghiên cứu và tham vấn cá nhân",
              credits: 2,
              code: "81PSYE7212",
              elective: true,
            },
            {
              name: "Lượng giá tâm lý trong tham vấn",
              credits: 3,
              code: "81PSYP7223",
              elective: true,
            },
          ],
        },
        {
          title: "Tốt nghiệp",
          totalCreditsLabel: "12 tín chỉ",
          courses: [
            {
              name: "Thực tập tốt nghiệp",
              credits: 6,
              code: "81PSYG7236",
            },
            {
              name: "Đồ án",
              credits: 6,
              code: "81PSYG7246",
            },
          ],
        },
      ],
      graduationProject: "Đồ án",
      generalFacts: [
        {
          label: "Thời gian đào tạo",
          value: "20 tháng",
        },
        {
          label: "Số học kỳ",
          value: "5 học kỳ",
        },
        {
          label: "Hình thức đào tạo",
          value: "Chính quy",
        },
        { label: "Hình thức tốt nghiệp", value: "Đồ án" },
      ],
    },
    {
      number: "02",
      title: "Định hướng nghiên cứu",
      orientation: "Nghiên cứu",
      subtitle: "60 tín chỉ – 20 tháng – 5 học kỳ",
      groups: [
        {
          title: "Kiến thức chung",
          totalCreditsLabel: "4 tín chỉ",
          courses: [
            {
              name: "Triết học",
              credits: 4,
              code: "81PHIL6014",
            },
          ],
        },
        {
          title: "Kiến thức cơ sở ngành",
          totalCreditsLabel: "23 tín chỉ",
          courses: [
            {
              name: "Tâm lý học phát triển theo dòng đời",
              credits: 2,
              code: "81PSYL7022",
            },
            {
              name: "Phương pháp nghiên cứu định lượng & Phân tích dữ liệu",
              credits: 3,
              code: "81PSYQ7033",
            },
            {
              name: "Phương pháp nghiên cứu định tính & Phân tích dữ liệu",
              credits: 3,
              code: "81PSYQ7043",
            },
            {
              name: "Đạo đức và đa dạng văn hóa trong nghiên cứu và thực hành tham vấn",
              credits: 3,
              code: "81PSYE7053",
            },
            {
              name: "Khoa học thần kinh và sức khỏe tâm thần",
              credits: 3,
              code: "81PSYN7063",
            },
            {
              name: "Các lý thuyết và mô hình tham vấn tâm lý",
              credits: 3,
              code: "81PSYT7073",
            },
            {
              name: "Nghiên cứu giới và tính dục",
              credits: 3,
              code: "81PSYG7083",
            },
            {
              name: "Tâm lý học xuyên văn hóa và văn hóa bản địa",
              credits: 3,
              code: "81PSYC7093",
            },
          ],
        },
        {
          title: "Kiến thức chuyên ngành",
          totalCreditsLabel: "6 tín chỉ",
          courses: [
            {
              name: "Nghiên cứu điều tra xã hội",
              credits: 3,
              code: "81PSYS7103",
            },
            {
              name: "Nghiên cứu và ứng dụng tâm lý học trong tổ chức nhân sự",
              credits: 3,
              code: "81PSYO7113",
            },
          ],
        },
        {
          title: "Học phần tự chọn",
          totalCreditsLabel: "Tối thiểu 12 tín chỉ",
          courses: [
            {
              name: "Tâm trắc học và phát triển thang đo",
              credits: 3,
              code: "81PSYP7123",
              elective: true,
            },
            {
              name: "Trí tuệ nhân tạo trong sức khỏe tâm thần",
              credits: 3,
              code: "81PSYA7123",
              elective: true,
            },
            {
              name: "Tâm lý học giáo dục nâng cao",
              credits: 3,
              code: "81PSYA7143",
              elective: true,
            },
            {
              name: "Tâm lý học về Nghiện: Nghiên cứu và Các mô hình can thiệp",
              credits: 3,
              code: "81PSYP7153",
              elective: true,
            },
            {
              name: "Lý thuyết hệ thống và Tham vấn Cặp đôi & Gia đình",
              credits: 3,
              code: "81PSYS7163",
              elective: true,
            },
            {
              name: "Chương trình can thiệp và Tham vấn học đường nâng cao",
              credits: 3,
              code: "81PSYA7173",
              elective: true,
            },
            {
              name: "Năng động nhóm và Thực hành tham vấn nhóm",
              credits: 3,
              code: "81PSYG7183",
              elective: true,
            },
            {
              name: "Định hướng nghề nghiệp và tham vấn phát triển sự nghiệp",
              credits: 2,
              code: "81PSYC7192",
              elective: true,
            },
            {
              name: "Lý thuyết nhận thức hành vi và ứng dụng trong tham vấn cá nhân",
              credits: 2,
              code: "81PSYC7202",
              elective: true,
            },
            {
              name: "Tiếp cận Tập trung vào cảm xúc trong nghiên cứu và tham vấn cá nhân",
              credits: 2,
              code: "81PSYE7212",
              elective: true,
            },
            {
              name: "Lượng giá tâm lý trong tham vấn",
              credits: 3,
              code: "81PSYP7223",
              elective: true,
            },
          ],
        },
        {
          title: "Tốt nghiệp",
          totalCreditsLabel: "15 tín chỉ",
          courses: [
            {
              name: "Luận văn",
              credits: 15,
              code: "81PSYT72315",
            },
          ],
        },
      ],
      graduationProject: "Luận văn",
      generalFacts: [
        {
          label: "Thời gian đào tạo",
          value: "20 tháng",
        },
        {
          label: "Số học kỳ",
          value: "5 học kỳ",
        },
        {
          label: "Hình thức đào tạo",
          value: "Chính quy",
        },
        { label: "Hình thức tốt nghiệp", value: "Luận văn" },
      ],
    },
  ];
}
