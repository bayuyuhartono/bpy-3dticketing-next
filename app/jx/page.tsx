import type { Metadata } from "next";
import styles from "@/components/booking/booking.module.css";
import { JxBooking } from "@/components/venues/jx-booking";
import { archivo } from "../fonts";

export const metadata: Metadata = {
  title: "Tiket konser JX International 3D",
  description:
    "Konser di JX International Surabaya. Pilih festival atau tribun, dan lihat dulu pandangan ke panggung dari sana. Proyek portofolio, bukan situs tiket resmi.",
};

export default function JxPage() {
  return (
    <main className={`${styles.root} ${styles.jx} ${archivo.className}`}>
      <JxBooking />
    </main>
  );
}
