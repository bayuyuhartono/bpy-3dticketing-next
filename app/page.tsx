import Image from "next/image";
import Link from "next/link";
import { rupiah } from "@/lib/booking/random";
import { CATEGORIES as DBL_CATEGORIES, MATCH as DBL_MATCH } from "@/lib/venues/dbl/model";
import { CATEGORIES as GBT_CATEGORIES, MATCH as GBT_MATCH } from "@/lib/venues/gbt/model";
import { CATEGORIES as JX_CATEGORIES, EVENT as JX_EVENT } from "@/lib/venues/jx/model";
import { MatchName } from "@/components/booking/match-name";
import { StagyLogo } from "@/components/brand/stagy-logo";
import styles from "./page.module.css";
import dblPhoto from "@/public/venues/dbl.jpg";
import gbtPhoto from "@/public/venues/gbt.jpg";
import jxPhoto from "@/public/venues/jx.jpg";

const VENUES = [
  {
    href: "/gbt",
    sport: "Sepak bola",
    match: GBT_MATCH,
    image: gbtPhoto,
    theme: styles.gbt,
    from: Math.min(...Object.values(GBT_CATEGORIES).flatMap((c) => c.price)),
  },
  {
    href: "/dbl",
    sport: "Basket",
    match: DBL_MATCH,
    image: dblPhoto,
    theme: styles.dbl,
    from: Math.min(...Object.values(DBL_CATEGORIES).map((c) => c.price)),
  },
  {
    href: "/jx",
    sport: "Konser",
    match: JX_EVENT,
    image: jxPhoto,
    theme: styles.jx,
    from: Math.min(...Object.values(JX_CATEGORIES).map((c) => c.price)),
  },
] as const;

export default function VenuePicker() {
  return (
    <main className={styles.page}>
      <header className={styles.masthead}>
        <div className={styles.brand}>
          <StagyLogo className={styles.logo} />
          <h1>Mau nonton di mana?</h1>
        </div>
        <p>Proyek portofolio, bukan situs tiket resmi. Acara, harga, dan kursinya cuma contoh.</p>
      </header>
      <ul className={styles.venues}>
        {VENUES.map(({ href, sport, match, image, theme, from }) => (
          <li key={href} className={theme}>
            <Link href={href}>
              <div className={styles.photo}>
                <Image src={image} alt="" fill sizes="(max-width: 760px) 100vw, 50vw" preload />
              </div>
              <h2>{match.venue}</h2>
              <div className={styles.stub}>
                <p className={styles.date}>
                  <b>{match.day}</b>
                  {match.month.slice(0, 3)}
                </p>
                <p className={styles.teams}>
                  <MatchName match={match} />
                  <span>{sport} · {match.weekday} {match.time} WIB</span>
                </p>
                <p className={styles.go}>
                  <span>mulai {rupiah(from)}</span>
                  <b>Pilih tiket →</b>
                </p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
