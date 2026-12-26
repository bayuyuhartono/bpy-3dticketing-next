import type { Metadata } from "next";
import styles from "@/components/booking/booking.module.css";
import { GbtBooking } from "@/components/venues/gbt-booking";

export const metadata: Metadata = {
  title: "Tiket GBT 3D",
  description:
    "Pemilih kursi stadion 3D untuk Gelora Bung Tomo, Surabaya. Putar stadion, klik sektor tribun, pilih kursi satu per satu, lihat pandangan dari kursi itu, lalu buat e-tiket contoh. Konsep portofolio.",
};

export default function GbtPage() {
  return (
    <main className={styles.root}>
      <GbtBooking />
    </main>
  );
}
