import { create } from 'zustand';

import { newOrderRequestId } from '@/lib/api/orders';
import type { AssistantResponse } from '@/lib/api/assistant';

export type AssistantContext = { eventId?: string; orderId?: string };
export type AssistantTurn = {
  id: number;
  message: string;
  context: AssistantContext;
  response?: AssistantResponse;
};

type CheckoutState = {
  requestIds: Record<string, string>;
  pending: boolean;
  orderId?: string;
  quantities?: Record<string, number>;
};

type AssistantSession = {
  userId: string | null;
  turns: AssistantTurn[];
  draft: string;
  setDraft: (draft: string) => void;
  checkouts: Record<string, CheckoutState>;
  setCheckoutQuantities: (
    userId: string,
    key: string,
    quantities: Record<string, number>,
  ) => void;
  beginCheckout: (
    userId: string,
    key: string,
    cart: string,
  ) => string | undefined;
  settleCheckout: (userId: string, key: string, orderId?: string) => void;
  reset: (userId: string | null) => void;
  begin: (
    userId: string,
    message: string,
    context: AssistantContext,
    retryId?: number,
  ) => { turn: AssistantTurn; previous: AssistantTurn[] } | undefined;
  settle: (userId: string, turnId: number, response: AssistantResponse) => void;
};

/** Holds a bounded conversation in memory for the authenticated attendee. */
export const useAssistantSession = create<AssistantSession>((set, get) => {
  let nextId = 0;
  return {
    userId: null,
    turns: [],
    draft: '',
    setDraft: (draft) => set({ draft }),
    checkouts: {},
    reset: (userId) => set({ userId, turns: [], draft: '', checkouts: {} }),
    setCheckoutQuantities: (userId, key, quantities) => {
      const current = get();
      if (current.userId !== userId) return;
      const previous = current.checkouts[key] ?? { requestIds: {}, pending: false };
      set({ checkouts: { ...current.checkouts, [key]: { ...previous, quantities } } });
    },
    beginCheckout: (userId, key, cart) => {
      const current = get();
      if (current.userId !== userId) return;
      const previous = current.checkouts[key];
      if (previous?.pending || previous?.orderId) return;
      const requestId = previous?.requestIds[cart] ?? newOrderRequestId();
      const checkout = {
        ...previous,
        requestIds: { ...previous?.requestIds, [cart]: requestId },
        pending: true,
      };
      set({ checkouts: { ...current.checkouts, [key]: checkout } });
      return requestId;
    },
    settleCheckout: (userId, key, orderId) => {
      const current = get();
      const checkout = current.checkouts[key];
      if (current.userId !== userId || !checkout) return;
      set({
        checkouts: {
          ...current.checkouts,
          [key]: { ...checkout, pending: false, orderId },
        },
      });
    },
    begin: (userId, message, context, retryId) => {
      const current = get();
      const turns = current.userId === userId ? current.turns : [];
      const last = turns.at(-1);
      if (
        (last && !last.response) ||
        (retryId !== undefined && last?.id !== retryId)
      )
        return;
      const previous = retryId === undefined ? turns : turns.slice(0, -1);
      const turn = { id: ++nextId, message, context };
      const recent = [...previous.slice(-23), turn];
      const ids = new Set(recent.map(({ id }) => String(id)));
      const checkouts = Object.fromEntries(
        Object.entries(current.checkouts).filter(([key]) =>
          ids.has(key.split(':')[0]),
        ),
      );
      set({ userId, turns: recent, checkouts });
      return { turn, previous };
    },
    settle: (userId, turnId, response) => {
      const current = get();
      if (current.userId !== userId || current.turns.at(-1)?.id !== turnId)
        return;
      set({
        turns: current.turns.map((turn) =>
          turn.id === turnId ? { ...turn, response } : turn,
        ),
      });
    },
  };
});
