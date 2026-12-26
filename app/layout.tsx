import type { Metadata } from "next";
import { archivo } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Stagy Tickets · Tiket 3D Surabaya", template: "%s · Stagy" },
  description: "Pilih kursi di GBT, DBL Arena, dan JX International Surabaya, dan lihat dulu pandangannya dalam 3D. Proyek portofolio, bukan situs tiket resmi.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={archivo.className}>
      <body>{children}</body>
    </html>
  );
}
