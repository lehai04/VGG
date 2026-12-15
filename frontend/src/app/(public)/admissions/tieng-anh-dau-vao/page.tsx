import type { Metadata } from "next";
import { SiteHeader } from "@/shared/components/layout/SiteHeader";
import { SiteFooter } from "@/shared/components/layout/SiteFooter";
import { EnglishRegistrationForm } from "@/features/admissions/english/EnglishRegistrationForm";

export const metadata: Metadata = {
  title: "Đăng ký ôn & thi tiếng Anh đầu vào",
  description:
    "Đăng ký ôn tập, thi tiếng Anh đầu vào và nộp minh chứng thanh toán tại Viện Sau đại học Văn Lang.",
  robots: { index: false, follow: true },
};

export default function EnglishRegistrationPage() {
  return (
    <>
      <SiteHeader compact />
      <EnglishRegistrationForm />
      <SiteFooter />
    </>
  );
}
