import type { Metadata } from "next";
import styles from "@/components/booking/booking.module.css";
import { DblBooking } from "@/components/venues/dbl-booking";
import { saira } from "../fonts";

export const metadata: Metadata = {
  title: "Tiket DBL Arena 3D",
  description:
    "Pemilih kursi arena basket 3D untuk DBL Arena, Surabaya. Lihat gedung dari luar, masuk ke dalam, pilih blok dan kursi, cek pandangan dari kursi itu, lalu buat e-tiket contoh. Konsep portofolio.",
};

export default function DblPage() {
  return (
    <main className={`${styles.root} ${styles.dbl} ${saira.className}`}>
      <DblBooking />
    </main>
  );
}
