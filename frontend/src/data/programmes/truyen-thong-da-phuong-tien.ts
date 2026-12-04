// Nguồn: Sổ làm việc1.xlsx, Trang_tính1, các ô B2:O2, C3. Mã ngành và thông tin chưa xác nhận được giữ theo nguồn.
import { programmeSharedContent } from "./shared-content";
import type { Programme, ProgrammePageContent } from "../programmes";
import type { CurriculumTrack } from "../curricula";
export const truyenThongDaPhuongTienProgramme: Programme = {
  id: "truyen-thong-da-phuong-tien",
  code: "320104",
  title: "Truyền thông đa phương tiện",
  englishTitle: "Master of Multimedia Communication",
  degree: "Thạc sĩ",
  field: "Luật, Nhân văn & Truyền thông",
  orientation: "Ứng dụng và nghiên cứu",
  orientations: ["Ứng dụng", "Nghiên cứu"],
  credits: 50,
  creditsLabel: "50–60",
  duration: "18–24 tháng",
  studyMode: "Chính quy · Tiếng Việt",
  summary:
    "Phát triển tư duy chiến lược, năng lực nghiên cứu và sáng tạo nội dung đa phương tiện, đa nền tảng; làm chủ dữ liệu, công nghệ số và trí tuệ nhân tạo trong kỷ nguyên truyền thông hiện đại.",
  tuition: "Chưa có thông tin xác nhận",
  intake: "Tuyển sinh Thạc sĩ",
};
export const truyenThongDaPhuongTienPageContent: ProgrammePageContent = {
  hero: {
    ...programmeSharedContent.hero,
    heroLead:
      "Phát triển tư duy chiến lược, năng lực nghiên cứu và sáng tạo nội dung đa phương tiện, đa nền tảng; làm chủ dữ liệu, công nghệ số và trí tuệ nhân tạo trong kỷ nguyên truyền thông hiện đại.",
    heroTitle: "Truyền thông đa phương tiện",
    heroSlogan: "FUTURE",
  },
  facts: {
    ...programmeSharedContent.facts,
    quickFactsDetailed: [
      {
        label: "Mã ngành",
        value: "320104",
        detail: "Trình độ: Thạc sĩ",
      },
      {
        label: "Khối lượng chương trình",
        value: "50–60 tín chỉ",
        detail: "Ứng dụng: 50 tín chỉ · Nghiên cứu: 60 tín chỉ",
      },
      {
        label: "Thời gian đào tạo",
        value: "18–24 tháng",
        detail: "Ứng dụng: 18 tháng · Nghiên cứu: 24 tháng",
      },
      {
        label: "Hình thức đào tạo",
        value: "Chính quy",
        detail: "",
      },
      {
        label: "Ngôn ngữ đào tạo",
        value: "Tiếng Việt",
      },
      {
        label: "Học phí toàn khóa",
        value: "Chưa có thông tin xác nhận",
      },
    ],
  },
  section01: {
    ...programmeSharedContent.overview,
    sectionNumber: "01",
    overviewTitle: "Tổng quan chương trình",
    headline: "Làm chủ phương tiện. Kiến tạo giá trị truyền thông.",
    overview: [
      "Chương trình Thạc sĩ Truyền thông đa phương tiện tại Trường Đại học Văn Lang được thiết kế nhằm phát triển kiến thức chuyên sâu và năng lực nghiên cứu, ứng dụng trong lĩnh vực truyền thông đa phương tiện và đa nền tảng.",
      "Chương trình lấy phương tiện truyền thông làm trung tâm, tập trung vào các dạng thức truyền tải thông điệp như văn bản, âm thanh, hình ảnh, video, đồ họa chuyển động, công nghệ tương tác và thực tế mở rộng; đồng thời nghiên cứu cách thức nội dung vận hành trên các nền tảng số và ảnh hưởng của phương tiện truyền thông đến nhận thức, cảm xúc và hành vi của công chúng.",
      "Thông qua việc kết hợp kiến thức liên ngành, công nghệ số, phân tích dữ liệu và trí tuệ nhân tạo, người học phát triển năng lực nghiên cứu khoa học hoặc năng lực thiết kế, sản xuất, quản trị sản phẩm truyền thông, đáp ứng sự chuyển đổi của ngành công nghiệp sáng tạo.",
      "Văn bằng tốt nghiệp: Thạc sĩ Truyền thông đa phương tiện (Master of Multimedia Communication).",
    ],
    focusAreas: [
      "Truyền thông đa nền tảng",
      "Công nghiệp sáng tạo",
      "Trí tuệ nhân tạo & dữ liệu",
      "Công nghệ truyền thông số",
    ],
    tags: ["Ứng dụng", "Nghiên cứu"],
  },
  section02: {
    ...programmeSharedContent.highlights,
    sectionNumber: "02",
    highlights: [
      {
        title: "Tiếp cận truyền thông đa phương tiện, đa nền tảng",
        text: "Phát triển khả năng lựa chọn, phối hợp các dạng thức truyền thông và thích ứng nội dung với đặc tính kỹ thuật, thuật toán, định dạng và văn hóa sử dụng của từng nền tảng số.",
      },
      {
        title: "Ứng dụng trí tuệ nhân tạo trong truyền thông",
        text: "Khai thác AI tạo sinh, công nghệ tự động hóa và công cụ số trong nghiên cứu, sản xuất nội dung, phân tích dữ liệu và phát triển các sản phẩm truyền thông mới một cách sáng tạo, có trách nhiệm.",
      },
      {
        title: "Phân tích dữ liệu và hành vi công chúng",
        text: "Phát triển khả năng khai thác, phân tích dữ liệu truyền thông, đánh giá hiệu quả nội dung và hành vi người dùng để phục vụ nghiên cứu hoặc ra quyết định quản trị.",
      },
      {
        title: "Quản trị dự án và phát triển công nghiệp sáng tạo",
        text: "Tiếp cận kiến thức về kinh tế truyền thông, chiến lược nội dung, quản trị dự án, quản lý sản xuất, kinh tế sáng tạo và khởi nghiệp trong lĩnh vực truyền thông số.",
      },
      {
        title: "Trải nghiệm thực tế quốc tế",
        text: "Cả hai định hướng đào tạo đều có học phần Trải nghiệm thực tế quốc tế với khối lượng 2 tín chỉ, giúp người học tiếp cận môi trường chuyên môn và thực tiễn truyền thông quốc tế theo kế hoạch đào tạo.",
      },
      {
        title: "Linh hoạt lựa chọn định hướng phát triển",
        text: "Người học có thể lựa chọn định hướng nghiên cứu để phát triển năng lực học thuật hoặc định hướng ứng dụng để nâng cao năng lực chuyên môn, quản lý và lãnh đạo trong lĩnh vực truyền thông.",
      },
    ],
    learningOutcomes: {
      intro: "",
      items: [
        {
          code: "PLO 1",
          title: "Kiến thức chuyên sâu về phương tiện truyền thông",
          text: "Nghiên cứu: Phát triển và tích hợp lý thuyết về đa phương thức, ký hiệu học, hội tụ truyền thông và nền tảng hóa phục vụ nghiên cứu.\nỨng dụng: Vận dụng lý thuyết phương tiện truyền thông, đa phương thức và nền tảng hóa để lựa chọn phương tiện phù hợp với thông điệp và công chúng.",
        },
        {
          code: "PLO 2",
          title: "Tích hợp kiến thức liên ngành",
          text: "Nghiên cứu: Phân tích ảnh hưởng của phương tiện, nền tảng, công nghệ, kinh tế, văn hóa và pháp lý đối với công chúng.\nỨng dụng: Tích hợp kiến thức kinh tế, văn hóa, xã hội, pháp luật và công nghệ để ra quyết định quản trị truyền thông.",
        },
        {
          code: "PLO 3",
          title: "Phương pháp nghiên cứu và phân tích",
          text: "Nghiên cứu: Thiết kế và triển khai nghiên cứu định tính, định lượng, hỗn hợp, đa phương thức và phương pháp số.\nỨng dụng: Vận dụng nghiên cứu người dùng, phân tích thị trường, dữ liệu nền tảng và tư duy thiết kế để phát triển sản phẩm.",
        },
        {
          code: "PLO 4",
          title: "Giải quyết các vấn đề phức tạp:",
          text: "Nghiên cứu: Phân tích dữ liệu đa phương thức, đa nền tảng bằng công cụ phân tích và AI.\nỨng dụng: Xây dựng chiến lược nội dung, tổ chức sản xuất và giám sát chất lượng sản phẩm đa phương tiện.",
        },
        {
          code: "PLO 5",
          title: "Đổi mới sáng tạo và phát triển tri thức",
          text: "Nghiên cứu: Phát triển tri thức mới, truyền đạt và công bố kết quả nghiên cứu bằng nhiều dạng thức.\nỨng dụng: Phân tích dữ liệu, đo lường hiệu quả và tối ưu nội dung, phân phối trên từng nền tảng.",
        },
        {
          code: "PLO 6",
          title: "Năng lực số và trí tuệ nhân tạo",
          text: "Nghiên cứu: Sử dụng công nghệ số và AI sáng tạo, có trách nhiệm trong nghiên cứu và thử nghiệm nội dung.\nỨng dụng: Ứng dụng AI tạo sinh, công nghệ tương tác và thực tế mở rộng để phát triển sản phẩm, quy trình mới.",
        },
        {
          code: "PLO 7",
          title: "Năng lực ngoại ngữ",
          text: "Nghiên cứu: Đạt ngoại ngữ tương đương Bậc 4, đọc hiểu, viết và trình bày tài liệu học thuật.\nỨng dụng: Đạt ngoại ngữ tương đương Bậc 4, thuyết trình, đàm phán và làm việc với đối tác quốc tế.",
        },
        {
          code: "PLO 8",
          title: "Năng lực làm việc độc lập",
          text: "Nghiên cứu: Tự xác định vấn đề, lập kế hoạch nghiên cứu và đưa ra kết luận khoa học.\nỨng dụng: Làm việc độc lập, dẫn dắt đội ngũ sáng tạo, quản trị dự án, nguồn lực và ngân sách.",
        },
        {
          code: "PLO 9",
          title: "Năng lực lãnh đạo và chuyên môn",
          text: "Nghiên cứu: Điều phối nhóm nghiên cứu, hướng dẫn và cải tiến hoạt động chuyên môn.\nỨng dụng: Ra quyết định chuyên gia và xử lý tình huống khủng hoảng truyền thông đa nền tảng.",
        },
        {
          code: "PLO 10",
          title: "Đạo đức và trách nhiệm nghề nghiệp",
          text: "Nghiên cứu: Tuân thủ liêm chính học thuật, pháp luật, đạo đức nghiên cứu và trách nhiệm xã hội.\nỨng dụng: Chịu trách nhiệm về kết quả dự án, tuân thủ pháp luật, đạo đức nghề nghiệp và phát triển bền vững.",
        },
      ],
    },
  },
  section03: {
    sectionNumber: "03",
    audienceHeading: "Chương trình phù hợp với ai?",
    audience: [
      {
        title: "Người làm việc trong lĩnh vực truyền thông và sáng tạo",
        text: "Chuyên viên truyền thông, biên tập viên, nhà sáng tạo nội dung, nhân sự báo chí, quảng cáo và sản xuất đa phương tiện mong muốn nâng cao năng lực nghề nghiệp.",
      },
      {
        title: "Người hướng đến vị trí quản lý và lãnh đạo",
        text: "Người có mục tiêu trở thành chuyên gia, quản lý dự án, trưởng bộ phận nội dung hoặc phát triển doanh nghiệp trong lĩnh vực công nghiệp sáng tạo.",
      },
      {
        title: "Người hướng đến nghiên cứu, giảng dạy và học tiếp",
        text: "Người mong muốn phát triển năng lực nghiên cứu khoa học, giảng dạy về truyền thông hoặc tiếp tục học tập ở trình độ tiến sĩ.",
      },
    ],
    requirements: [
      {
        title: "Ngành tốt nghiệp có phù hợp?",
        paragraphs: [
          "Người dự tuyển tốt nghiệp đại học ngành Truyền thông đa phương tiện hoặc các ngành có chuyên môn phù hợp thuộc nhóm Báo chí và truyền thông, Nghệ thuật nghe nhìn như Báo chí học, Truyền thông đại chúng, Công nghệ truyền thông, Truyền thông quốc tế, Quan hệ công chúng, Nhiếp ảnh, Công nghệ điện ảnh, truyền hình, Nghệ thuật điện ảnh, truyền hình, Quay phim, Biên kịch điện ảnh, truyền hình và Lý luận, lịch sử và phê bình điện ảnh, truyền hình. Người tốt nghiệp các ngành khác cần hoàn thành tối đa 9 tín chỉ bổ sung kiến thức trước khi xét tuyển, tùy theo kết quả đối chiếu bảng điểm đại học.",
        ],
      },
      {
        title: "Phương thức tuyển sinh",
        paragraphs: [
          "Xét tuyển kết hợp phỏng vấn chuyên môn.",
          "Hội đồng tuyển sinh đánh giá hồ sơ năng lực của ứng viên trên cơ sở kết quả học tập đại học, công trình khoa học, sản phẩm truyền thông (portfolio), kinh nghiệm công tác và yêu cầu của định hướng đào tạo.",
          "Ứng viên định hướng nghiên cứu trình bày ý tưởng hoặc đề cương nghiên cứu sơ bộ.",
        ],
      },
      {
        title: "Yêu cầu ngoại ngữ",
        paragraphs: [
          "Chương trình giảng dạy bằng tiếng Việt. Ứng viên cần có năng lực ngoại ngữ tương đương Bậc 3 trở lên theo quy định.",
        ],
      },
      {
        title: "Các hình thức minh chứng ngoại ngữ đầu vào",
        points: [
          "Các hình thức minh chứng gồm văn bằng, chứng chỉ ngoại ngữ được công nhận; kết quả đánh giá năng lực ngoại ngữ do Trường tổ chức; hoặc hoàn thành chương trình bồi dưỡng ngoại ngữ tương đương Bậc 3 do Trường tổ chức, công nhận.",
          "Chứng chỉ · Đầu vào – Bậc 3 · Đầu ra – Bậc 4",
          "VSTEP · Bậc 3 · Bậc 4",
          "IELTS · 4.0–5.0 · 5.5–6.5",
          "TOEFL iBT (trừ Home Edition) · 30–45 · 46–93",
          "PTE Academic · 43–58 · 59–75",
          "Aptis ESOL · B1 · B2",
          "Tiếng Trung – HSK · Bậc 3 · Bậc 4",
          "Tiếng Nhật – JLPT · N4 · N3",
          "Đối tượng được miễn yêu cầu minh chứng ngoại ngữ đầu vào:",
          "- Có bằng tốt nghiệp đại học trở lên ngành ngôn ngữ nước ngoài.",
          "- Có bằng tốt nghiệp đại học trở lên với chương trình đào tạo được thực hiện chủ yếu bằng ngôn ngữ nước ngoài.",
          "- Có bằng tốt nghiệp đại học trở lên do Trường Đại học Văn Lang cấp trong thời hạn không quá 2 năm, với chuẩn đầu ra ngoại ngữ từ Bậc 3 trở lên.",
          "Việc miễn yêu cầu ngoại ngữ đầu vào không thay thế yêu cầu chuẩn đầu ra ngoại ngữ Bậc 4. Ngoại ngữ đầu vào và đầu ra của mỗi học viên phải là cùng một ngôn ngữ.",
        ],
      },
      {
        title: "Bổ sung kiến thức đầu vào",
        collapsible: true,
        points: [
          "Nhóm 01. Ngành đúng và ngành có chuyên môn phù hợp",
          "Ứng viên tốt nghiệp các ngành sau không phải học bổ sung kiến thức nhưng vẫn cần đáp ứng đầy đủ điều kiện dự tuyển.",
          "Mã ngành · Tên ngành",
          "320104 · Truyền thông đa phương tiện",
          "320101 · Báo chí học",
          "320105 · Truyền thông đại chúng",
          "320106 · Công nghệ truyền thông",
          "320107 · Truyền thông quốc tế",
          "320108 · Quan hệ công chúng",
          "210301 · Nhiếp ảnh",
          "210302 · Công nghệ điện ảnh, truyền hình",
          "210331 · Lý luận, lịch sử và phê bình điện ảnh, truyền hình",
          "210332 · Nghệ thuật điện ảnh, truyền hình",
          "210340 · Quay phim",
          "210225 · Biên kịch (đối với ngành Biên kịch điện ảnh, truyền hình theo mã cũ 7210233)",
          "Người tốt nghiệp theo mã ngành cũ được xác định ngành tương ứng theo bảng đối chiếu mã ngành quy định trong tài liệu.",
          "Nhóm 02. Các ngành khác – Bổ sung tối đa 9 tín chỉ",
          "Viện Sau đại học và Khoa Quan hệ Công chúng – Truyền thông đối chiếu văn bằng, bảng điểm và nội dung đã học để xác định các học phần cần bổ sung.",
          "STT · Học phần bổ sung kiến thức · Tín chỉ",
          "1 · Nhập môn truyền thông đa phương tiện · 3",
          "2 · Chiến lược và kế hoạch truyền thông · 3",
          "3 · Lý thuyết truyền thông · 3",
          " · Tổng cộng tối đa · 9",
          "Ứng viên phải hoàn thành các học phần được yêu cầu trước khi xét tuyển. Kết quả bổ sung kiến thức có giá trị 2 năm kể từ ngày được công nhận.",
          "Ứng viên có thể được miễn học phần bổ sung đã tích lũy ở chương trình đại học hoặc có kết quả học tập được công nhận theo quy định.",
        ],
      },
    ],
    headline: "Từ năng lực sáng tạo đến tư duy chiến lược.",
    intro: [
      "Chương trình dành cho người đã tốt nghiệp hoặc đủ điều kiện được công nhận tốt nghiệp từ trình độ đại học trở lên, mong muốn nâng cao kiến thức, năng lực nghiên cứu, sáng tạo và quản trị trong lĩnh vực truyền thông đa phương tiện.",
    ],
  },
  section04: {
    sectionNumber: "04",
    careerHeading: "Cơ hội nghề nghiệp và phát triển",
    headline: "Mở rộng năng lực. Dẫn dắt tương lai truyền thông.",
    intro:
      "Nền tảng kiến thức chuyên sâu, năng lực sáng tạo, quản trị và nghiên cứu mở ra nhiều hướng phát triển nghề nghiệp trong lĩnh vực truyền thông đa phương tiện, báo chí, công nghệ số và công nghiệp sáng tạo.",
    careersDisplay: "table",
    careers: [
      {
        title: "Giám đốc, trưởng bộ phận truyền thông",
        sub: "Hoạch định chiến lược, quản lý hoạt động truyền thông số và sản xuất đa phương tiện",
        group: "Định hướng ứng dụng",
      },
      {
        title: "Quản lý sản xuất, biên tập viên",
        sub: "Tổ chức sản xuất nội dung tại cơ quan báo chí, đài phát thanh – truyền hình và tòa soạn hội tụ",
        group: "Định hướng ứng dụng",
      },
      {
        title: "Chiến lược gia nội dung",
        sub: "Phát triển chiến lược và kế hoạch nội dung đa nền tảng",
        group: "Định hướng ứng dụng",
      },
      {
        title: "Quản lý dự án, sản phẩm truyền thông số",
        sub: "Điều phối nguồn lực, quản trị dự án và phát triển sản phẩm truyền thông",
        group: "Định hướng ứng dụng",
      },
      {
        title: "Chuyên gia phân tích dữ liệu truyền thông",
        sub: "Đánh giá hiệu quả nội dung, hành vi người dùng và tối ưu hoạt động truyền thông",
        group: "Định hướng ứng dụng",
      },
      {
        title: "Chuyên gia quản trị thương hiệu số",
        sub: "Quản trị thương hiệu, hợp tác nhà sáng tạo nội dung và thương mại xã hội",
        group: "Định hướng ứng dụng",
      },
      {
        title: "Nhà sáng tạo nội dung, nhà khởi nghiệp",
        sub: "Phát triển sản phẩm, dịch vụ và doanh nghiệp trong lĩnh vực công nghiệp sáng tạo",
        group: "Định hướng ứng dụng",
      },
      {
        title: "Giảng viên thực hành",
        sub: "Giảng dạy các học phần thực hành truyền thông đa phương tiện khi đáp ứng yêu cầu của vị trí",
        group: "Định hướng ứng dụng",
      },
      {
        title: "Giảng viên, nghiên cứu viên",
        sub: "Nghiên cứu và giảng dạy về truyền thông đa phương tiện, truyền thông số và báo chí",
        group: "Định hướng nghiên cứu",
      },
      {
        title: "Chuyên gia tư vấn chính sách",
        sub: "Nghiên cứu, tư vấn và hoạch định chính sách về phương tiện, nền tảng truyền thông",
        group: "Định hướng nghiên cứu",
      },
      {
        title: "Chuyên gia nghiên cứu công chúng",
        sub: "Phân tích hành vi công chúng và người dùng nền tảng",
        group: "Định hướng nghiên cứu",
      },
      {
        title: "Chuyên gia nghiên cứu thị trường",
        sub: "Nghiên cứu thị trường, phân tích dữ liệu truyền thông",
        group: "Định hướng nghiên cứu",
      },
      {
        title: "Quản lý nội dung và dự án",
        sub: "Quản trị nội dung, dự án truyền thông đa phương tiện tại các tổ chức và doanh nghiệp",
        group: "Định hướng nghiên cứu",
      },
      {
        title: "Nghiên cứu sinh tiến sĩ",
        sub: "Tiếp tục học tập ở trình độ tiến sĩ các ngành phù hợp theo quy định",
        group: "Định hướng nghiên cứu",
      },
    ],
  },
  section05: {
    ...programmeSharedContent.curriculum,
    sectionNumber: "05",
    curriculumIntro: [
      "Chương trình tập trung phát triển năng lực thực hành nghề nghiệp, chiến lược nội dung, quản lý sản xuất, quản trị dự án và ứng dụng trí tuệ nhân tạo. Khối thực tập, trải nghiệm thực tế và đề án tốt nghiệp chiếm 30% tổng khối lượng chương trình.",
      "Chương trình tập trung phát triển năng lực nghiên cứu độc lập, phân tích dữ liệu đa phương thức, phương pháp nghiên cứu truyền thông số và công bố khoa học. Khối nghiên cứu khoa học và luận văn chiếm khoảng 36,7% tổng khối lượng chương trình.",
    ],
    trackCredits: ["50 tín chỉ", "60 tín chỉ"],
    trackDurations: ["18 tháng", "24 tháng"],
    completion: {
      heading: "Hoàn thành chương trình",
      items: [
        "Học viên được công nhận tốt nghiệp khi hoàn thành đầy đủ khối lượng tín chỉ, đáp ứng các chuẩn đầu ra về kiến thức, kỹ năng, năng lực tự chủ, trách nhiệm, năng lực ngoại ngữ, năng lực số và trí tuệ nhân tạo.",
        "Đối với định hướng ứng dụng, học viên hoàn thành thực tập chuyên môn, trải nghiệm thực tế quốc tế hoặc phương án thay thế được chấp thuận và đề án tốt nghiệp đạt yêu cầu.",
        "Đối với định hướng nghiên cứu, học viên hoàn thành trải nghiệm thực tế quốc tế hoặc phương án thay thế được chấp thuận, luận văn đạt yêu cầu và có ít nhất một bài báo hoặc báo cáo khoa học liên quan đến luận văn được công bố hoặc chấp nhận đăng trên tạp chí khoa học có ISSN hoặc kỷ yếu hội thảo có phản biện và có ISSN.",
        "Học viên cần đạt chuẩn ngoại ngữ tương đương Bậc 4 trước thời điểm xét tốt nghiệp và hoàn thành các nghĩa vụ theo quy định của Trường.",
      ],
    },
  },
  consultation: {
    ...programmeSharedContent.consultation,
    ctaHeading: ["Trao đổi về chương trình Truyền thông đa phương tiện"],
    ctaBody:
      "Liên hệ Viện Sau đại học để được tư vấn về chương trình, điều kiện dự tuyển và lộ trình học tập.",
  },
  faq: {
    ...programmeSharedContent.faq,
    faqs: [
      {
        question:
          "Chương trình Thạc sĩ Truyền thông đa phương tiện có những định hướng đào tạo nào?",
        answer:
          "Chương trình gồm hai định hướng: định hướng ứng dụng, tập trung phát triển năng lực sáng tạo nội dung, quản trị dự án và sản phẩm truyền thông đa nền tảng; định hướng nghiên cứu, tập trung phát triển năng lực nghiên cứu khoa học, phân tích dữ liệu và nghiên cứu về phương tiện, nền tảng truyền thông.",
      },
      {
        question: "Thời gian đào tạo của chương trình là bao lâu?",
        answer:
          "Định hướng ứng dụng có thời gian đào tạo 18 tháng với 50 tín chỉ. Định hướng nghiên cứu có thời gian đào tạo 24 tháng với 60 tín chỉ.",
      },
      {
        question: "Tôi tốt nghiệp đại học ngành khác có thể đăng ký dự tuyển không?",
        answer:
          "Có. Người tốt nghiệp ngành khác cần hoàn thành các học phần bổ sung kiến thức với khối lượng tối đa 9 tín chỉ, được xác định dựa trên bảng điểm đại học của người dự tuyển.",
      },
      {
        question: "Phương thức tuyển sinh của chương trình là gì?",
        answer:
          "Chương trình tuyển sinh theo phương thức xét tuyển kết hợp phỏng vấn chuyên môn. Hội đồng tuyển sinh đánh giá kết quả học tập, kinh nghiệm công tác, công trình khoa học, sản phẩm truyền thông và mức độ phù hợp của ứng viên với định hướng đào tạo.",
      },
      {
        question: "Tôi chưa có chứng chỉ ngoại ngữ có thể đăng ký dự tuyển không?",
        answer:
          "Ứng viên chưa có chứng chỉ ngoại ngữ có thể tham gia kỳ thi đánh giá năng lực tiếng Anh đầu vào do Trường tổ chức. Người dự tuyển cần đáp ứng năng lực ngoại ngữ tương đương Bậc 3 trở lên theo quy định.",
      },
      {
        question: "Chương trình có đào tạo về trí tuệ nhân tạo (AI) không?",
        answer:
          "Có. Chương trình tích hợp trí tuệ nhân tạo, công nghệ số và phân tích dữ liệu trong nghiên cứu, sáng tạo nội dung, sản xuất và quản trị sản phẩm truyền thông đa phương tiện.",
      },
      {
        question: "Chương trình có hoạt động trải nghiệm thực tế quốc tế không?",
        answer:
          "Cả hai định hướng đều có học phần Trải nghiệm thực tế quốc tế với khối lượng 2 tín chỉ, giúp học viên tiếp cận môi trường chuyên môn và thực tiễn truyền thông quốc tế theo kế hoạch đào tạo của Nhà trường.",
      },
      {
        question: "Sau khi tốt nghiệp, tôi có thể làm việc ở những vị trí nào?",
        answer:
          "Học viên có thể phát triển nghề nghiệp ở các vị trí như chuyên gia truyền thông số, chiến lược gia nội dung, quản lý sản xuất đa phương tiện, quản lý dự án truyền thông, chuyên gia phân tích dữ liệu, nghiên cứu viên hoặc giảng viên khi đáp ứng yêu cầu chuyên môn tương ứng.",
      },
      {
        question: "Sau khi tốt nghiệp, tôi có thể tiếp tục học lên tiến sĩ không?",
        answer:
          "Có. Học viên có thể tiếp tục học tập ở trình độ tiến sĩ trong lĩnh vực Truyền thông đa phương tiện và các ngành phù hợp khi đáp ứng điều kiện tuyển sinh. Học viên định hướng ứng dụng có thể cần bổ sung kiến thức theo yêu cầu.",
      },
      {
        question: "Học phí của chương trình là bao nhiêu?",
        answer:
          "Thông tin học phí và các chính sách hỗ trợ tài chính được cập nhật theo thông báo tuyển sinh chính thức của Trường Đại học Văn Lang.",
      },
    ],
  },
};
export function getTruyenThongDaPhuongTienCurricula(): CurriculumTrack[] {
  return [
    {
      number: "01",
      title: "Định hướng ứng dụng",
      orientation: "Ứng dụng",
      subtitle: "50 tín chỉ · 18 tháng · 3 học kỳ",
      groups: [
        {
          title: "Kiến thức chung",
          totalCreditsLabel: "8 tín chỉ",
          courses: [
            {
              name: "Triết học",
              credits: 4,
              englishName: "Philosophy",
            },
            {
              name: "Phương pháp nghiên cứu khoa học",
              credits: 4,
              englishName: "Research Methodology",
            },
          ],
        },
        {
          title: "Kiến thức cơ sở ngành",
          totalCreditsLabel: "12 tín chỉ",
          courses: [],
          subgroups: [
            {
              title: "Học phần bắt buộc",
              totalCreditsLabel: "9 tín chỉ",
              courses: [
                {
                  name: "Lý thuyết truyền thông đa phương tiện",
                  credits: 3,
                  englishName: "Multimedia Communication Theory",
                },
                {
                  name: "Kinh tế và quản trị truyền thông",
                  credits: 3,
                  englishName: "Media Economics and Management",
                },
                {
                  name: "Pháp luật và đạo đức truyền thông số",
                  credits: 3,
                  englishName: "Digital Media Law and Ethics",
                },
              ],
            },
            {
              title: "Học phần tự chọn",
              totalCreditsLabel: "3 tín chỉ",
              courses: [
                {
                  name: "Công chúng truyền thông",
                  credits: 3,
                  englishName: "Media Audiences",
                  elective: true,
                },
                {
                  name: "Truyền thông toàn cầu",
                  credits: 3,
                  englishName: "Global Communication Theories and Application",
                  elective: true,
                },
                {
                  name: "Thẩm định tin tức",
                  credits: 3,
                  englishName: "Media Literacy",
                  elective: true,
                },
                {
                  name: "Truyền thông và lãnh đạo",
                  credits: 3,
                  englishName: "Communication and Leadership",
                  elective: true,
                },
              ],
              description: ["Chọn 1 trong 4 học phần sau:"],
            },
          ],
        },
        {
          title: "Kiến thức chuyên ngành",
          totalCreditsLabel: "15 tín chỉ",
          courses: [],
          subgroups: [
            {
              title: "Học phần bắt buộc",
              totalCreditsLabel: "12 tín chỉ",
              courses: [
                {
                  name: "Chiến lược nội dung đa nền tảng",
                  credits: 3,
                  englishName: "Multi-platform Content Strategy",
                },
                {
                  name: "Quản lý sản xuất đa phương tiện",
                  credits: 3,
                  englishName: "Multimedia Production Management",
                },
                {
                  name: "Quản trị dự án và khởi nghiệp truyền thông",
                  credits: 3,
                  englishName: "Media Project Management and Entrepreneurship",
                },
                {
                  name: "Trí tuệ nhân tạo và tự động hóa truyền thông",
                  credits: 3,
                  englishName: "AI and Communication Automation",
                },
              ],
            },
            {
              title: "Học phần tự chọn",
              totalCreditsLabel: "3 tín chỉ",
              courses: [
                {
                  name: "Phân tích dữ liệu truyền thông",
                  credits: 3,
                  englishName: "Media Analytics",
                  elective: true,
                },
                {
                  name: "Quản lý tòa soạn đa phương tiện",
                  credits: 3,
                  englishName: "Multimedia Newsroom Management",
                  elective: true,
                },
                {
                  name: "Truyền thông tương tác và thực tế ảo",
                  credits: 3,
                  englishName: "Interactive and Immersive Media",
                  elective: true,
                },
                {
                  name: "Quản trị thương hiệu số",
                  credits: 3,
                  englishName: "Digital Brand Management",
                  elective: true,
                },
                {
                  name: "Kinh tế sáng tạo",
                  credits: 3,
                  englishName: "Creative Economy",
                  elective: true,
                },
                {
                  name: "Quản trị danh tiếng và khủng hoảng",
                  credits: 3,
                  englishName: "Crisis and Reputation Management",
                  elective: true,
                },
                {
                  name: "Truyền thông vì phát triển bền vững",
                  credits: 3,
                  englishName: "Communication for Sustainable Development",
                  elective: true,
                },
              ],
              description: ["Chọn 1 trong 7 học phần sau:"],
            },
          ],
        },
        {
          title: "Thực tập, trải nghiệm thực tế và đề án tốt nghiệp",
          totalCreditsLabel: "15 tín chỉ",
          courses: [
            {
              name: "Thực tập chuyên môn",
              credits: 4,
              englishName: "Professional Internship",
            },
            {
              name: "Trải nghiệm thực tế quốc tế",
              credits: 2,
              englishName: "International Field Experience",
            },
            {
              name: "Đề án tốt nghiệp",
              credits: 9,
              englishName: "Applied Graduation Project",
            },
          ],
        },
      ],
      graduationProject: "Đề án tốt nghiệp",
      generalFacts: [
        {
          label: "Thời gian đào tạo",
          value: "18 tháng",
        },
        {
          label: "Số học kỳ",
          value: "3 học kỳ",
        },
        {
          label: "Hình thức đào tạo",
          value: "Chính quy",
        },
        { label: "Hình thức tốt nghiệp", value: "Đề án tốt nghiệp" },
      ],
      intro:
        "Chương trình tập trung phát triển năng lực thực hành nghề nghiệp, chiến lược nội dung, quản lý sản xuất, quản trị dự án và ứng dụng trí tuệ nhân tạo. Khối thực tập, trải nghiệm thực tế và đề án tốt nghiệp chiếm 30% tổng khối lượng chương trình.",
      semesters: {
        heading: "Kế hoạch học tập theo từng học kỳ",
        intro: "",
        items: [
          {
            title: "Học kỳ 1",
            subtitle: "17 tín chỉ",
            groups: [
              {
                title: "Học phần",
                courses: [
                  {
                    name: "Triết học",
                    credits: 4,
                  },
                  {
                    name: "Phương pháp nghiên cứu khoa học",
                    credits: 4,
                  },
                  {
                    name: "Lý thuyết truyền thông đa phương tiện",
                    credits: 3,
                  },
                  {
                    name: "Kinh tế và quản trị truyền thông",
                    credits: 3,
                  },
                  {
                    name: "Pháp luật và đạo đức truyền thông số",
                    credits: 3,
                  },
                ],
              },
            ],
          },
          {
            title: "Học kỳ 2",
            subtitle: "18 tín chỉ",
            groups: [
              {
                title: "Học phần",
                courses: [
                  {
                    name: "Chiến lược nội dung đa nền tảng",
                    credits: 3,
                  },
                  {
                    name: "Quản lý sản xuất đa phương tiện",
                    credits: 3,
                  },
                  {
                    name: "Quản trị dự án và khởi nghiệp truyền thông",
                    credits: 3,
                  },
                  {
                    name: "Trí tuệ nhân tạo và tự động hóa truyền thông",
                    credits: 3,
                  },
                  {
                    name: "Tự chọn cơ sở ngành – 1 học phần",
                    credits: 3,
                  },
                  {
                    name: "Tự chọn chuyên ngành – 1 học phần",
                    credits: 3,
                  },
                ],
              },
            ],
          },
          {
            title: "Học kỳ 3",
            subtitle: "15 tín chỉ",
            groups: [
              {
                title: "Học phần",
                courses: [
                  {
                    name: "Thực tập chuyên môn",
                    credits: 4,
                  },
                  {
                    name: "Trải nghiệm thực tế quốc tế",
                    credits: 2,
                  },
                  {
                    name: "Đề án tốt nghiệp",
                    credits: 9,
                  },
                ],
              },
            ],
          },
        ],
      },
    },
    {
      number: "02",
      title: "Định hướng nghiên cứu",
      orientation: "Nghiên cứu",
      subtitle: "60 tín chỉ · 24 tháng · 4 học kỳ",
      groups: [
        {
          title: "Kiến thức chung",
          totalCreditsLabel: "8 tín chỉ",
          courses: [
            {
              name: "Triết học",
              credits: 4,
              englishName: "Philosophy",
            },
            {
              name: "Phương pháp nghiên cứu khoa học",
              credits: 4,
              englishName: "Research Methodology",
            },
          ],
        },
        {
          title: "Kiến thức cơ sở ngành",
          totalCreditsLabel: "15 tín chỉ",
          courses: [],
          subgroups: [
            {
              title: "Học phần bắt buộc",
              totalCreditsLabel: "9 tín chỉ",
              courses: [
                {
                  name: "Lý thuyết truyền thông đa phương tiện",
                  credits: 3,
                  englishName: "Multimedia Communication Theory",
                },
                {
                  name: "Kinh tế và quản trị truyền thông",
                  credits: 3,
                  englishName: "Media Economics and Management",
                },
                {
                  name: "Pháp luật và đạo đức truyền thông số",
                  credits: 3,
                  englishName: "Digital Media Law and Ethics",
                },
              ],
            },
            {
              title: "Học phần tự chọn",
              totalCreditsLabel: "6 tín chỉ",
              courses: [
                {
                  name: "Công chúng truyền thông",
                  credits: 3,
                  englishName: "Media Audiences",
                  elective: true,
                },
                {
                  name: "Truyền thông toàn cầu",
                  credits: 3,
                  englishName: "Global Communication Theories and Application",
                  elective: true,
                },
                {
                  name: "Thẩm định tin tức",
                  credits: 3,
                  englishName: "Media Literacy",
                  elective: true,
                },
                {
                  name: "Truyền thông và lãnh đạo",
                  credits: 3,
                  englishName: "Communication and Leadership",
                  elective: true,
                },
              ],
              description: ["Chọn 2 trong 4 học phần sau:"],
            },
          ],
        },
        {
          title: "Kiến thức chuyên ngành",
          totalCreditsLabel: "15 tín chỉ",
          courses: [],
          subgroups: [
            {
              title: "Học phần bắt buộc",
              totalCreditsLabel: "6 tín chỉ",
              courses: [
                {
                  name: "Truyền thông số và văn hóa mạng",
                  credits: 3,
                  englishName: "Digital Media and Online Culture",
                },
                {
                  name: "Phân tích dữ liệu truyền thông",
                  credits: 3,
                  englishName: "Media Analytics",
                },
              ],
            },
            {
              title: "Học phần tự chọn",
              totalCreditsLabel: "9 tín chỉ",
              courses: [
                {
                  name: "Chiến lược nội dung đa nền tảng",
                  credits: 3,
                  englishName: "Multi-platform Content Strategy",
                  elective: true,
                },
                {
                  name: "Quản trị dự án và khởi nghiệp truyền thông",
                  credits: 3,
                  englishName: "Media Project Management and Entrepreneurship",
                  elective: true,
                },
                {
                  name: "Trí tuệ nhân tạo và tự động hóa truyền thông",
                  credits: 3,
                  englishName: "AI and Communication Automation",
                  elective: true,
                },
                {
                  name: "Quản lý tòa soạn đa phương tiện",
                  credits: 3,
                  englishName: "Multimedia Newsroom Management",
                  elective: true,
                },
                {
                  name: "Truyền thông tương tác và thực tế ảo",
                  credits: 3,
                  englishName: "Interactive and Immersive Media",
                  elective: true,
                },
                {
                  name: "Kinh tế sáng tạo",
                  credits: 3,
                  englishName: "Creative Economy",
                  elective: true,
                },
                {
                  name: "Truyền thông vì phát triển bền vững",
                  credits: 3,
                  englishName: "Communication for Sustainable Development",
                  elective: true,
                },
              ],
              description: ["Chọn 3 trong 7 học phần sau:"],
            },
          ],
        },
        {
          title: "Nghiên cứu khoa học và luận văn",
          totalCreditsLabel: "22 tín chỉ",
          courses: [
            {
              name: "Phương pháp nghiên cứu truyền thông số",
              credits: 3,
              englishName: "Digital Research Methods",
            },
            {
              name: "Chuyên đề nghiên cứu",
              credits: 2,
              englishName: "Research Seminar",
            },
            {
              name: "Trải nghiệm thực tế quốc tế",
              credits: 2,
              englishName: "International Field Experience",
            },
            {
              name: "Luận văn thạc sĩ",
              credits: 15,
              englishName: "Master's Thesis",
            },
          ],
        },
      ],
      graduationProject: "Luận văn thạc sĩ",
      generalFacts: [
        {
          label: "Thời gian đào tạo",
          value: "24 tháng",
        },
        {
          label: "Số học kỳ",
          value: "4 học kỳ",
        },
        {
          label: "Hình thức đào tạo",
          value: "Chính quy",
        },
        { label: "Hình thức tốt nghiệp", value: "Luận văn" },
      ],
      intro:
        "Chương trình tập trung phát triển năng lực nghiên cứu độc lập, phân tích dữ liệu đa phương thức, phương pháp nghiên cứu truyền thông số và công bố khoa học. Khối nghiên cứu khoa học và luận văn chiếm khoảng 36,7% tổng khối lượng chương trình.",
      semesters: {
        heading: "Kế hoạch học tập theo từng học kỳ",
        intro: "",
        items: [
          {
            title: "Học kỳ 1",
            subtitle: "17 tín chỉ",
            groups: [
              {
                title: "Học phần",
                courses: [
                  {
                    name: "Triết học",
                    credits: 4,
                  },
                  {
                    name: "Phương pháp nghiên cứu khoa học",
                    credits: 4,
                  },
                  {
                    name: "Lý thuyết truyền thông đa phương tiện",
                    credits: 3,
                  },
                  {
                    name: "Kinh tế và quản trị truyền thông",
                    credits: 3,
                  },
                  {
                    name: "Pháp luật và đạo đức truyền thông số",
                    credits: 3,
                  },
                ],
              },
            ],
          },
          {
            title: "Học kỳ 2",
            subtitle: "15 tín chỉ",
            groups: [
              {
                title: "Học phần",
                courses: [
                  {
                    name: "Truyền thông số và văn hóa mạng",
                    credits: 3,
                  },
                  {
                    name: "Phân tích dữ liệu truyền thông",
                    credits: 3,
                  },
                  {
                    name: "Phương pháp nghiên cứu truyền thông số",
                    credits: 3,
                  },
                  {
                    name: "Tự chọn cơ sở ngành – 2 học phần",
                    credits: 6,
                  },
                ],
              },
            ],
          },
          {
            title: "Học kỳ 3",
            subtitle: "13 tín chỉ",
            groups: [
              {
                title: "Học phần",
                courses: [
                  {
                    name: "Chuyên đề nghiên cứu",
                    credits: 2,
                  },
                  {
                    name: "Trải nghiệm thực tế quốc tế",
                    credits: 2,
                  },
                  {
                    name: "Tự chọn chuyên ngành – 3 học phần",
                    credits: 9,
                  },
                ],
              },
            ],
          },
          {
            title: "Học kỳ 4",
            subtitle: "15 tín chỉ",
            groups: [
              {
                title: "Học phần",
                courses: [
                  {
                    name: "Luận văn thạc sĩ",
                    credits: 15,
                  },
                ],
              },
            ],
          },
        ],
      },
    },
  ];
}
