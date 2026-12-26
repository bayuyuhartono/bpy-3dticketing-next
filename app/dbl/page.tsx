import type { Metadata } from "next";
import styles from "@/components/booking/booking.module.css";
import { DblBooking } from "@/components/venues/dbl-booking";
import { saira } from "../fonts";

export const metadata: Metadata = {
  title: "Tiket DBL Arena 3D",
  description:
    "Pilih kursi di DBL Arena Surabaya dan lihat dulu pandangan ke lapangan dari kursi itu. Proyek portofolio, bukan situs tiket resmi.",
};

export default function DblPage() {
  return (
    <main className={`${styles.root} ${styles.dbl} ${saira.className}`}>
      <DblBooking />
    </main>
  );
}
