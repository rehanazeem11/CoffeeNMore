import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { MENU_ITEMS } from '../data/menu';
import {
  VALID_TABLES,
  type CartItem,
  type CustomerIdentity,
  type KOTOrder,
  type KOTStatus,
  type MenuItem,
  type TableId,
  type TableSession,
} from '../types/cafe';

export const STORAGE_KEY = 'soo_cafe_session_storage';
const SYNC_CHANNEL_NAME = 'soo_cafe_kds_sync';

const createEmptySession = (): TableSession => ({
  identity: null,
  cart: [],
  orders: [],
});

const createInitialSessions = (): Record<TableId, TableSession> => {
  const initial = {} as Record<TableId, TableSession>;
  for (const table of VALID_TABLES) {
    initial[table] = createEmptySession();
  }
  return initial;
};

let syncChannel: BroadcastChannel | null = null;
if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
  syncChannel = new BroadcastChannel(SYNC_CHANNEL_NAME);
}

const broadcastSync = (type: 'NEW_ORDER' | 'STATE_UPDATE') => {
  try {
    syncChannel?.postMessage({ type, timestamp: Date.now() });
  } catch {
    // Ignore broadcast errors in restricted contexts
  }
};

interface CafeState {
  sessions: Record<TableId, TableSession>;
  nextKotNumber: number;
  addToCart: (tableId: TableId, item: MenuItem) => void;
  updateCartQty: (tableId: TableId, itemId: string, delta: number) => void;
  clearCart: (tableId: TableId) => void;
  setIdentityAndPlaceOrder: (
    tableId: TableId,
    name: string,
    phone: string,
  ) => KOTOrder | null;
  placeOrder: (tableId: TableId) => KOTOrder | null;
  reorderKot: (
    tableId: TableId,
    kotId: string,
  ) => { addedCount: number; skippedNames: string[] };
  advanceKotStatus: (tableId: TableId, kotId: string) => void;
  resetTableSession: (tableId: TableId) => void;
  resetAllSessions: () => void;
}

const NEXT_STATUS: Record<KOTStatus, KOTStatus> = {
  Placed: 'Preparing',
  Preparing: 'Ready',
  Ready: 'Served',
  Served: 'Served',
};

export const useCafeStore = create<CafeState>()(
  persist(
    (set, get) => ({
      sessions: createInitialSessions(),
      nextKotNumber: 1,

      addToCart: (tableId, item) => {
        if (!item.inStock) return;
        set((state) => {
          const session = state.sessions[tableId] ?? createEmptySession();
          const existing = session.cart.find((c) => c.itemId === item.id);
          const nextCart: CartItem[] = existing
            ? session.cart.map((c) =>
                c.itemId === item.id ? { ...c, quantity: c.quantity + 1 } : c,
              )
            : [
                ...session.cart,
                {
                  itemId: item.id,
                  name: item.name,
                  price: item.price,
                  dietary: item.dietary,
                  quantity: 1,
                },
              ];

          return {
            sessions: {
              ...state.sessions,
              [tableId]: { ...session, cart: nextCart },
            },
          };
        });
      },

      updateCartQty: (tableId, itemId, delta) => {
        set((state) => {
          const session = state.sessions[tableId] ?? createEmptySession();
          const nextCart = session.cart
            .map((c) =>
              c.itemId === itemId ? { ...c, quantity: c.quantity + delta } : c,
            )
            .filter((c) => c.quantity > 0);

          return {
            sessions: {
              ...state.sessions,
              [tableId]: { ...session, cart: nextCart },
            },
          };
        });
      },

      clearCart: (tableId) => {
        set((state) => {
          const session = state.sessions[tableId] ?? createEmptySession();
          return {
            sessions: {
              ...state.sessions,
              [tableId]: { ...session, cart: [] },
            },
          };
        });
      },

      setIdentityAndPlaceOrder: (tableId, name, phone) => {
        const cleanName = name.trim();
        const cleanPhone = phone.replace(/\D/g, '').slice(-10);
        if (!cleanName || cleanPhone.length < 10) return null;

        const identity: CustomerIdentity = {
          name: cleanName,
          phone: cleanPhone,
          verifiedAt: Date.now(),
        };

        set((state) => {
          const session = state.sessions[tableId] ?? createEmptySession();
          return {
            sessions: {
              ...state.sessions,
              [tableId]: { ...session, identity },
            },
          };
        });

        return get().placeOrder(tableId);
      },

      placeOrder: (tableId) => {
        const state = get();
        const session = state.sessions[tableId] ?? createEmptySession();
        if (session.cart.length === 0 || !session.identity) return null;

        const now = Date.now();
        const kotNumber = state.nextKotNumber;
        const newOrder: KOTOrder = {
          id: `kot-${tableId}-${now}`,
          kotNumber,
          tableId,
          customerName: session.identity.name,
          customerPhone: session.identity.phone,
          items: session.cart.map((c) => ({ ...c })),
          status: 'Placed',
          createdAt: now,
          updatedAt: now,
        };

        set((prev) => {
          const prevSession = prev.sessions[tableId] ?? createEmptySession();
          return {
            nextKotNumber: prev.nextKotNumber + 1,
            sessions: {
              ...prev.sessions,
              [tableId]: {
                ...prevSession,
                cart: [],
                orders: [newOrder, ...prevSession.orders],
              },
            },
          };
        });

        broadcastSync('NEW_ORDER');
        return newOrder;
      },

      reorderKot: (tableId, kotId) => {
        const session = get().sessions[tableId];
        const target = session?.orders.find((o) => o.id === kotId);
        if (!target) return { addedCount: 0, skippedNames: [] };

        let addedCount = 0;
        const skippedNames: string[] = [];

        for (const orderItem of target.items) {
          const liveMenuItem = MENU_ITEMS.find((m) => m.id === orderItem.itemId);
          if (!liveMenuItem || !liveMenuItem.inStock) {
            skippedNames.push(orderItem.name);
            continue;
          }
          for (let i = 0; i < orderItem.quantity; i += 1) {
            get().addToCart(tableId, liveMenuItem);
          }
          addedCount += orderItem.quantity;
        }

        return { addedCount, skippedNames };
      },

      advanceKotStatus: (tableId, kotId) => {
        set((state) => {
          const session = state.sessions[tableId];
          if (!session) return state;

          const updatedOrders = session.orders.map((order) =>
            order.id === kotId
              ? {
                  ...order,
                  status: NEXT_STATUS[order.status],
                  updatedAt: Date.now(),
                }
              : order,
          );

          return {
            sessions: {
              ...state.sessions,
              [tableId]: {
                ...session,
                orders: updatedOrders,
              },
            },
          };
        });
        broadcastSync('STATE_UPDATE');
      },

      resetTableSession: (tableId) => {
        set((state) => ({
          sessions: {
            ...state.sessions,
            [tableId]: createEmptySession(),
          },
        }));
        broadcastSync('STATE_UPDATE');
      },

      resetAllSessions: () => {
        set({
          sessions: createInitialSessions(),
          nextKotNumber: 1,
        });
        broadcastSync('STATE_UPDATE');
      },
    }),
    {
      name: STORAGE_KEY,
    },
  ),
);

export function subscribeToCrossTabSync(
  onNewOrder?: () => void,
): () => void {
  const rehydrateFromStorage = () => {
    void useCafeStore.persist.rehydrate();
  };

  const handleStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) {
      rehydrateFromStorage();
    }
  };

  const handleMessage = (event: MessageEvent<{ type?: string }>) => {
    rehydrateFromStorage();
    if (event.data?.type === 'NEW_ORDER') {
      onNewOrder?.();
    }
  };

  window.addEventListener('storage', handleStorage);
  syncChannel?.addEventListener('message', handleMessage);

  return () => {
    window.removeEventListener('storage', handleStorage);
    syncChannel?.removeEventListener('message', handleMessage);
  };
}
