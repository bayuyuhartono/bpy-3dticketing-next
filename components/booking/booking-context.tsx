"use client";

import { createContext, use, useState, useSyncExternalStore, type ReactNode } from "react";
import { createBookingStore, type BookingState, type BookingStore } from "@/lib/booking/store";
import type { Venue } from "@/lib/booking/types";

interface BookingContextValue {
  state: BookingState;
  actions: BookingStore["actions"];
  meta: { venue: Venue; attach: BookingStore["attach"]; getState: BookingStore["getState"] };
}

const BookingContext = createContext<BookingContextValue | null>(null);

export function BookingProvider({ venue, children }: { venue: Venue; children: ReactNode }) {
  const [store] = useState(() => createBookingStore(venue));
  const state = useSyncExternalStore(store.subscribe, store.getState, () => store.initialState);
  return (
    <BookingContext value={{ state, actions: store.actions, meta: { venue, attach: store.attach, getState: store.getState } }}>
      {children}
    </BookingContext>
  );
}

export function useBooking() {
  const value = use(BookingContext);
  if (!value) throw new Error("useBooking harus dipakai di dalam <BookingProvider>");
  return value;
}
