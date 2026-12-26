/* Keranjang bertahan saat halaman dimuat ulang, selama tab-nya masih terbuka. Nama pemesan tidak disimpan. */
import type { BookingStore } from "./store";

export function persistCart({ getState, subscribe, actions }: BookingStore) {
  const key = `stagy:cart:${location.pathname}`;
  let saved = getState().cart;
  /* penyimpanan bisa diblokir browser; keranjang tetap jalan tanpa itu */
  try {
    if (!saved.length) actions.restoreCart(JSON.parse(sessionStorage.getItem(key) ?? "[]"));
  } catch {}
  saved = getState().cart;
  return subscribe(() => {
    const { cart } = getState();
    if (cart === saved) return;
    saved = cart;
    try {
      sessionStorage.setItem(key, JSON.stringify(cart));
    } catch {}
  });
}
