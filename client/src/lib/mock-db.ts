import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { v4 as uuidv4 } from 'uuid';

// Types
export type OrderStatus = 'OPEN' | 'READY_TO_PAY' | 'PIX_PENDING' | 'PAID' | 'CANCELLED';
export type UnitType = 'KG' | 'UN';

export interface Product {
  id: string;
  code: string;
  name: string;
  price: number;
  unit: UnitType;
  category: 'BUFFET' | 'DRINK' | 'DESSERT';
}

export interface OrderItem {
  id: string;
  productId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

export interface Order {
  id: string;
  customerName?: string;
  customerPhone?: string;
  items: OrderItem[];
  status: OrderStatus;
  total: number;
  createdAt: number;
  updatedAt: number;
  stationId: string; // 'cashier' | 'scale1' | 'scale2'
}

export interface SyncEvent {
  id: string;
  type: 'ORDER_CREATED' | 'ITEM_ADDED' | 'PAYMENT_RECEIVED' | 'ORDER_UPDATED';
  payload: any;
  status: 'PENDING' | 'SYNCED';
  createdAt: number;
}

interface PosState {
  // Data
  orders: Order[];
  products: Product[];
  syncQueue: SyncEvent[];
  
  // App State
  stationId: 'cashier' | 'scale1' | 'scale2';
  isOnline: boolean;
  
  // Actions
  setStationId: (id: 'cashier' | 'scale1' | 'scale2') => void;
  toggleOnline: () => void;
  
  addOrder: (customerName: string, customerPhone?: string) => string;
  addItemToOrder: (orderId: string, product: Product, quantity: number) => void;
  updateOrderStatus: (orderId: string, status: OrderStatus) => void;
  processPayment: (orderId: string, method: 'CASH' | 'CREDIT' | 'PIX') => void;
  
  // Sync Simulation
  processSyncQueue: () => void;
}

// Initial Mock Data
const INITIAL_PRODUCTS: Product[] = [
  { id: '1', code: '101', name: 'Buffet (Weekday)', price: 69.90, unit: 'KG', category: 'BUFFET' },
  { id: '2', code: '102', name: 'Buffet (Weekend)', price: 89.90, unit: 'KG', category: 'BUFFET' },
  { id: '3', code: '201', name: 'Coca-Cola 350ml', price: 6.00, unit: 'UN', category: 'DRINK' },
  { id: '4', code: '202', name: 'Orange Juice', price: 8.50, unit: 'UN', category: 'DRINK' },
  { id: '5', code: '301', name: 'Pudding Slice', price: 12.00, unit: 'UN', category: 'DESSERT' },
];

export const usePosStore = create<PosState>()(
  persist(
    (set, get) => ({
      orders: [],
      products: INITIAL_PRODUCTS,
      syncQueue: [],
      stationId: 'cashier',
      isOnline: true, // defaulting to online
      
      setStationId: (id) => set({ stationId: id }),
      
      toggleOnline: () => set((state) => ({ isOnline: !state.isOnline })),
      
      addOrder: (customerName, customerPhone) => {
        const id = uuidv4();
        const newOrder: Order = {
          id,
          customerName,
          customerPhone,
          items: [],
          status: 'OPEN',
          total: 0,
          createdAt: Date.now(),
          updatedAt: Date.now(),
          stationId: get().stationId,
        };
        
        const event: SyncEvent = {
          id: uuidv4(),
          type: 'ORDER_CREATED',
          payload: newOrder,
          status: 'PENDING',
          createdAt: Date.now(),
        };

        set((state) => ({
          orders: [newOrder, ...state.orders],
          syncQueue: [...state.syncQueue, event]
        }));
        
        return id;
      },
      
      addItemToOrder: (orderId, product, quantity) => {
        set((state) => {
          const orderIndex = state.orders.findIndex(o => o.id === orderId);
          if (orderIndex === -1) return state;
          
          const order = { ...state.orders[orderIndex] };
          const subtotal = product.price * quantity;
          
          const newItem: OrderItem = {
            id: uuidv4(),
            productId: product.id,
            name: product.name,
            quantity,
            unitPrice: product.price,
            subtotal
          };
          
          order.items = [...order.items, newItem];
          order.total = order.items.reduce((sum, item) => sum + item.subtotal, 0);
          order.updatedAt = Date.now();
          // Auto-advance status if it was just open
          if (order.status === 'OPEN' && order.items.length > 0) {
             order.status = 'READY_TO_PAY';
          }
          
          const newOrders = [...state.orders];
          newOrders[orderIndex] = order;
          
          const event: SyncEvent = {
            id: uuidv4(),
            type: 'ITEM_ADDED',
            payload: { orderId, item: newItem },
            status: 'PENDING',
            createdAt: Date.now(),
          };

          return {
            orders: newOrders,
            syncQueue: [...state.syncQueue, event]
          };
        });
      },
      
      updateOrderStatus: (orderId, status) => {
        set((state) => {
          const newOrders = state.orders.map(o => 
            o.id === orderId ? { ...o, status, updatedAt: Date.now() } : o
          );
          
          const event: SyncEvent = {
            id: uuidv4(),
            type: 'ORDER_UPDATED',
            payload: { orderId, status },
            status: 'PENDING',
            createdAt: Date.now(),
          };
          
          return {
            orders: newOrders,
            syncQueue: [...state.syncQueue, event]
          };
        });
      },

      processPayment: (orderId, method) => {
        get().updateOrderStatus(orderId, method === 'PIX' ? 'PIX_PENDING' : 'PAID');
        // Logic for "Payment Created" event handled by updateOrderStatus for now, 
        // but in real app would have its own event.
      },
      
      processSyncQueue: () => {
        if (!get().isOnline) return;
        
        set((state) => ({
          syncQueue: state.syncQueue.map(e => ({ ...e, status: 'SYNCED' }))
        }));
      }
    }),
    {
      name: 'pos-storage',
    }
  )
);
