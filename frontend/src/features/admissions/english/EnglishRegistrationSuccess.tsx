"use client";

import { Check } from "lucide-react";
import { useEffect, useRef } from "react";
import LocalizedLink from "@/i18n/components/LocalizedLink";
import styles from "./english.module.css";

export function EnglishRegistrationSuccess() {
  const title = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    title.current?.focus();
  }, []);

  return (
    <section className={styles.successCard} aria-labelledby="english-success">
      <span className={styles.successIcon}>
        <Check size={32} strokeWidth={2.5} aria-hidden="true" />
      </span>
      <h1 id="english-success" ref={title} tabIndex={-1}>
        Đăng ký thành công
      </h1>
      <LocalizedLink href="/" className={styles.primary}>
        Trở về trang chủ
      </LocalizedLink>
    </section>
  );
}
