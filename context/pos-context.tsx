"use client";

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
} from "react";
import {
  POSView,
  Product,
  CartItem,
  Order,
  PaymentMethod,
  CashierShift,
  ProductCategory,
} from "@/types/pos";
import { INITIAL_CASHIER_SHIFT } from "@/lib/mock-data";
import { ProductProvider, useProducts } from "@/context/product-context";
import { salesRepository } from "@/db/repositories/salesRepository";

interface POSContextType {
  // Navigation State
  currentView: POSView;
  setCurrentView: (view: POSView) => void;
  isSidebarCollapsed: boolean;
  setIsSidebarCollapsed: (collapsed: boolean | ((prev: boolean) => boolean)) => void;
  isMobileSidebarOpen: boolean;
  setIsMobileSidebarOpen: (open: boolean) => void;

  // Catalog & Filter State
  products: Product[];
  categories: ProductCategory[];
  selectedCategory: string;
  setSelectedCategory: (categoryId: string) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  filteredProducts: Product[];
  setProducts: React.Dispatch<React.SetStateAction<Product[]>>;
  updateStock: (productId: string, newStock: number) => Promise<void>;
  refreshProducts: () => Promise<void>;
  isDbReady: boolean;

  // Cart State & Actions
  cart: CartItem[];
  addToCart: (product: Product, quantity?: number) => void;
  removeFromCart: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  updateDiscount: (productId: string, discountPercent: number) => void;
  clearCart: () => void;
  cartItemCount: number;
  subtotal: number;
  taxRate: number;
  taxAmount: number;
  discountAmount: number;
  cartTotal: number;

  // Hold / Recall Order
  heldOrders: Order[];
  holdCurrentOrder: (customerName?: string) => void;
  recallOrder: (orderId: string) => void;
  deleteHeldOrder: (orderId: string) => void;

  // Checkout & Orders History
  completedOrders: Order[];
  processCheckout: (paymentMethod: PaymentMethod, customerName?: string) => Order;
  processCheckoutAsync: (
    paymentMethod: PaymentMethod,
    customerName?: string,
    tenderAmount?: number
  ) => Promise<Order>;

  // Cashier & System State
  shift: CashierShift;
  isOnline: boolean;
  isScannerOpen: boolean;
  setIsScannerOpen: (open: boolean) => void;
  barcodeScanProduct: (barcode: string) => Product | null;
  toggleTheme: () => void;
  isDarkMode: boolean;
}

const POSContext = createContext<POSContextType | undefined>(undefined);

const TAX_RATE = 0.08; // 8% sales tax

/**
 * Inner POS State Provider consuming ProductContext.
 */
function POSInnerProvider({ children }: { children: React.ReactNode }) {
  const {
    products,
    categories,
    selectedCategory,
    setSelectedCategory,
    searchQuery,
    setSearchQuery,
    filteredProducts,
    setProducts,
    updateStock,
    refreshProducts,
    isDbReady,
  } = useProducts();

  // Navigation state
  const [currentView, setCurrentView] = useState<POSView>("pos");
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState<boolean>(false);

  // Cart & Orders state
  const [cart, setCart] = useState<CartItem[]>([]);
  const [heldOrders, setHeldOrders] = useState<Order[]>([]);
  const [completedOrders, setCompletedOrders] = useState<Order[]>([]);
  const [shift, setShift] = useState<CashierShift>(INITIAL_CASHIER_SHIFT);

  // Modals & PWA Network state
  const [isScannerOpen, setIsScannerOpen] = useState<boolean>(false);
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [isDarkMode, setIsDarkMode] = useState<boolean>(false);

  // Network detection for PWA
  useEffect(() => {
    if (typeof window !== "undefined") {
      setIsOnline(navigator.onLine);
      const handleOnline = () => setIsOnline(true);
      const handleOffline = () => setIsOnline(false);

      window.addEventListener("online", handleOnline);
      window.addEventListener("offline", handleOffline);

      return () => {
        window.removeEventListener("online", handleOnline);
        window.removeEventListener("offline", handleOffline);
      };
    }
  }, []);

  // Cart actions
  const addToCart = useCallback((product: Product, quantity = 1) => {
    setCart((prevCart) => {
      const existingIndex = prevCart.findIndex(
        (item) => item.product.id === product.id
      );
      if (existingIndex > -1) {
        const updated = [...prevCart];
        const newQty = updated[existingIndex].quantity + quantity;
        updated[existingIndex] = {
          ...updated[existingIndex],
          quantity: newQty > 0 ? newQty : 1,
        };
        return updated;
      }
      return [
        ...prevCart,
        {
          id: `item-${Date.now()}-${product.id}`,
          product,
          quantity,
          unitPrice: product.price,
          discountPercent: 0,
        },
      ];
    });
  }, []);

  const removeFromCart = useCallback((productId: string) => {
    setCart((prevCart) =>
      prevCart.filter((item) => item.product.id !== productId)
    );
  }, []);

  const updateQuantity = useCallback((productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    setCart((prevCart) =>
      prevCart.map((item) =>
        item.product.id === productId ? { ...item, quantity } : item
      )
    );
  }, [removeFromCart]);

  const updateDiscount = useCallback(
    (productId: string, discountPercent: number) => {
      setCart((prevCart) =>
        prevCart.map((item) =>
          item.product.id === productId
            ? { ...item, discountPercent: Math.max(0, Math.min(100, discountPercent)) }
            : item
        )
      );
    },
    []
  );

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  // Cart Calculations
  const cartItemCount = useMemo(
    () => cart.reduce((total, item) => total + item.quantity, 0),
    [cart]
  );

  const subtotal = useMemo(() => {
    return cart.reduce((acc, item) => {
      const base = item.unitPrice * item.quantity;
      const discount = item.discountPercent
        ? (base * item.discountPercent) / 100
        : 0;
      return acc + (base - discount);
    }, 0);
  }, [cart]);

  const discountAmount = useMemo(() => {
    return cart.reduce((acc, item) => {
      if (!item.discountPercent) return acc;
      const base = item.unitPrice * item.quantity;
      return acc + (base * item.discountPercent) / 100;
    }, 0);
  }, [cart]);

  const taxAmount = useMemo(() => {
    return subtotal * TAX_RATE;
  }, [subtotal]);

  const cartTotal = useMemo(() => {
    return subtotal + taxAmount;
  }, [subtotal, taxAmount]);

  // Hold current order
  const holdCurrentOrder = useCallback(
    (customerName = "Guest Customer") => {
      if (cart.length === 0) return;
      const heldOrder: Order = {
        id: `held-${Date.now()}`,
        orderNumber: `HLD-${Math.floor(1000 + Math.random() * 9000)}`,
        items: [...cart],
        subtotal,
        taxAmount,
        discountAmount,
        total: cartTotal,
        paymentMethod: "cash",
        status: "held",
        cashierName: shift.cashierName,
        createdAt: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
        customerName,
      };
      setHeldOrders((prev) => [heldOrder, ...prev]);
      setCart([]);
    },
    [cart, subtotal, taxAmount, discountAmount, cartTotal, shift.cashierName]
  );

  // Recall held order
  const recallOrder = useCallback(
    (orderId: string) => {
      const order = heldOrders.find((o) => o.id === orderId);
      if (!order) return;
      setCart(order.items);
      setHeldOrders((prev) => prev.filter((o) => o.id !== orderId));
    },
    [heldOrders]
  );

  const deleteHeldOrder = useCallback((orderId: string) => {
    setHeldOrders((prev) => prev.filter((o) => o.id !== orderId));
  }, []);

  // Async checkout executing atomic SQL Transaction via salesRepository
  const processCheckoutAsync = useCallback(
    async (
      paymentMethod: PaymentMethod,
      customerName = "Walk-in Customer",
      tenderAmount?: number
    ): Promise<Order> => {
      const amountPaid = tenderAmount !== undefined ? tenderAmount : cartTotal;
      const changeGiven = Math.max(0, amountPaid - cartTotal);

      // Execute SQL Transaction: BEGIN -> sales -> sale_items -> stock deduction -> sync_queue -> COMMIT
      const saleResult = await salesRepository.createSale({
        subtotal,
        discount: discountAmount,
        total: cartTotal,
        paymentMethod,
        amountPaid,
        changeGiven,
        items: cart.map((item) => ({
          productId: item.product.id,
          productName: item.product.name,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          subtotal: item.unitPrice * item.quantity,
        })),
      });

      // Refresh product stock list from DB
      await refreshProducts();

      const newOrder: Order = {
        id: saleResult.sale.id,
        orderNumber: `ORD-${saleResult.sale.id.slice(0, 6).toUpperCase()}`,
        items: [...cart],
        subtotal,
        taxAmount,
        discountAmount,
        total: cartTotal,
        paymentMethod,
        status: "completed",
        cashierName: shift.cashierName,
        createdAt: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
        customerName,
      };

      // Update shift totals
      setShift((prevShift) => ({
        ...prevShift,
        totalSales: prevShift.totalSales + cartTotal,
        orderCount: prevShift.orderCount + 1,
      }));

      // Record completed order & clear cart
      setCompletedOrders((prev) => [newOrder, ...prev]);
      setCart([]);

      return newOrder;
    },
    [cart, subtotal, taxAmount, discountAmount, cartTotal, shift.cashierName, refreshProducts]
  );

  // Sync wrapper for backward compatibility
  const processCheckout = useCallback(
    (paymentMethod: PaymentMethod, customerName = "Walk-in Customer") => {
      const order: Order = {
        id: `ord-${Date.now()}`,
        orderNumber: `ORD-${Math.floor(10000 + Math.random() * 90000)}`,
        items: [...cart],
        subtotal,
        taxAmount,
        discountAmount,
        total: cartTotal,
        paymentMethod,
        status: "completed",
        cashierName: shift.cashierName,
        createdAt: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
        customerName,
      };

      processCheckoutAsync(paymentMethod, customerName).catch((err) => {
        console.error("Checkout transaction error:", err);
      });

      return order;
    },
    [cart, subtotal, taxAmount, discountAmount, cartTotal, shift.cashierName, processCheckoutAsync]
  );

  // Barcode scanner lookup
  const barcodeScanProduct = useCallback(
    (barcode: string): Product | null => {
      const found = products.find(
        (p) => p.barcode === barcode.trim() || p.sku.toLowerCase() === barcode.toLowerCase().trim()
      );
      if (found) {
        addToCart(found, 1);
        return found;
      }
      return null;
    },
    [products, addToCart]
  );

  // Toggle light/dark theme
  const toggleTheme = useCallback(() => {
    setIsDarkMode((prev) => {
      const next = !prev;
      if (typeof document !== "undefined") {
        if (next) {
          document.documentElement.classList.add("dark");
        } else {
          document.documentElement.classList.remove("dark");
        }
      }
      return next;
    });
  }, []);

  const value = {
    currentView,
    setCurrentView,
    isSidebarCollapsed,
    setIsSidebarCollapsed,
    isMobileSidebarOpen,
    setIsMobileSidebarOpen,
    products,
    categories,
    selectedCategory,
    setSelectedCategory,
    searchQuery,
    setSearchQuery,
    filteredProducts,
    setProducts,
    updateStock,
    refreshProducts,
    isDbReady,
    cart,
    addToCart,
    removeFromCart,
    updateQuantity,
    updateDiscount,
    clearCart,
    cartItemCount,
    subtotal,
    taxRate: TAX_RATE,
    taxAmount,
    discountAmount,
    cartTotal,
    heldOrders,
    holdCurrentOrder,
    recallOrder,
    deleteHeldOrder,
    completedOrders,
    processCheckout,
    processCheckoutAsync,
    shift,
    isOnline,
    isScannerOpen,
    setIsScannerOpen,
    barcodeScanProduct,
    toggleTheme,
    isDarkMode,
  };

  return <POSContext.Provider value={value}>{children}</POSContext.Provider>;
}

/**
 * Global POS Provider wrapping ProductProvider.
 */
export function POSProvider({ children }: { children: React.ReactNode }) {
  return (
    <ProductProvider>
      <POSInnerProvider>{children}</POSInnerProvider>
    </ProductProvider>
  );
}

/**
 * Hook to consume POS state and methods.
 */
export function usePOS() {
  const context = useContext(POSContext);
  if (!context) {
    throw new Error("usePOS must be used within a POSProvider");
  }
  return context;
}
