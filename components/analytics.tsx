"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

const ID = process.env.NEXT_PUBLIC_GA_ID;

declare global {
  interface Window { dataLayer?: unknown[] }
}

/* gtag.js hanya mengenali objek `arguments`, bukan array */
const gtag: (...args: unknown[]) => void = function () {
  // eslint-disable-next-line prefer-rest-params
  (window.dataLayer ??= []).push(arguments);
};

let started = false;

/** Google Analytics: satu kunjungan per halaman. Mati kalau NEXT_PUBLIC_GA_ID kosong. */
export function Analytics() {
  const pathname = usePathname();

  useEffect(() => {
    if (!ID) return;
    if (!started) {
      started = true;
      gtag("js", new Date());
      /* dikirim manual di bawah, supaya langkah pemesanan (URL sama) tidak ikut terhitung */
      gtag("config", ID, { send_page_view: false });
    }
    gtag("event", "page_view", { page_path: pathname, page_location: location.href });
  }, [pathname]);

  return ID ? <Script src={`https://www.googletagmanager.com/gtag/js?id=${ID}`} strategy="afterInteractive" /> : null;
}
