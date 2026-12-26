"use client";

import { createContext, use, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { syncHistory } from "@/lib/booking/history";
import { persistCart } from "@/lib/booking/persist";
import { createBookingStore, type BookingState, type BookingStore } from "@/lib/booking/store";
import type { Venue } from "@/lib/booking/types";

interface BookingContextValue {
  state: BookingState;
  actions: BookingStore["actions"];
  meta: { venue: Venue; attach: BookingStore["attach"]; getState: BookingStore["getState"]; getCover: BookingStore["getCover"]; setCover: BookingStore["setCover"] };
}

const BookingContext = createContext<BookingContextValue | null>(null);

export function BookingProvider({ venue, children }: { venue: Venue; children: ReactNode }) {
  const [store] = useState(() => createBookingStore(venue));
  const state = useSyncExternalStore(store.subscribe, store.getState, () => store.initialState);
  useEffect(() => {
    /* keranjang dulu: riwayat bisa menunjuk ke kursi di dalamnya */
    const stopPersist = persistCart(store), stopHistory = syncHistory(store);
    return () => {
      stopHistory();
      stopPersist();
    };
  }, [store]);
  return (
    <BookingContext value={{ state, actions: store.actions, meta: { venue, attach: store.attach, getState: store.getState, getCover: store.getCover, setCover: store.setCover } }}>
      {children}
    </BookingContext>
  );
}

export function useBooking() {
  const value = use(BookingContext);
  if (!value) throw new Error("useBooking harus dipakai di dalam <BookingProvider>");
  return value;
}
