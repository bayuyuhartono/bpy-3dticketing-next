import type { Metadata } from "next";
import styles from "@/components/booking/booking.module.css";
import { GbtBooking } from "@/components/venues/gbt-booking";

export const metadata: Metadata = {
  title: "Tiket GBT 3D",
  description:
    "Pilih kursi di Stadion Gelora Bung Tomo dan lihat dulu pandangan ke lapangan dari kursi itu. Proyek portofolio, bukan situs tiket resmi.",
};

export default function GbtPage() {
  return (
    <main className={styles.root}>
      <GbtBooking />
    </main>
  );
}
