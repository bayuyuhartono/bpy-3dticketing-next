import type { Metadata } from "next";
import styles from "@/components/booking/booking.module.css";
import { JxBooking } from "@/components/venues/jx-booking";
import { archivo } from "../fonts";

export const metadata: Metadata = {
  title: "Tiket konser JX International 3D",
  description:
    "Pemilih kursi konser 3D di JX International (Jatim Expo), Surabaya. Pilih festival berdiri (CAT A, B) atau tribun duduk (CAT C, D), cek pandangan ke panggung dari sana, lalu buat e-tiket contoh. Konsep portofolio.",
};

export default function JxPage() {
  return (
    <main className={`${styles.root} ${styles.jx} ${archivo.className}`}>
      <JxBooking />
    </main>
  );
}
