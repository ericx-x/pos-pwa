/**
 * i18n Translations — Nocte POS
 * Supports: English (en) | Español (es)
 */

export type Locale = "en" | "es";

export const translations = {
  en: {
    // ── Sidebar ────────────────────────────────────────────────
    nav: {
      pos: "POS Register",
      pos_desc: "Checkout & Catalog",
      inventory: "Inventory",
      inventory_desc: "Stock & Products",
      orders: "Orders & Sales",
      orders_desc: "History & Held Receipts",
      customers: "Customers",
      customers_desc: "Loyalty & Directory",
      analytics: "Reports",
      analytics_desc: "Z-Report & Metrics",
      settings: "Settings",
      settings_desc: "Hardware & Offline Sync",
    },
    sidebar: {
      register: "Register #01 · Retail",
      new_sale: "NEW SALE (F2)",
      active_shift: "Active Shift",
    },

    // ── Navbar ─────────────────────────────────────────────────
    navbar: {
      search_placeholder: "Search product, SKU, or barcode (e.g. 75010001)...",
      scan_barcode: "Scan Barcode (F4)",
      barcode_scanner: "Barcode Scanner",
      held_orders: "Held Orders",
      light_mode: "Light Mode",
      dark_mode: "Dark Mode",
      exit_fullscreen: "Exit Fullscreen",
      pos_fullscreen: "POS Fullscreen Mode",
      online: "Online",
      offline: "Offline Mode",
      shift_sales: "Shift Sales:",
    },

    // ── POS Terminal ───────────────────────────────────────────
    pos: {
      no_items_found: "No items found",
      no_items_desc: 'No products match "{query}" in the selected category. Try searching for a different keyword or SKU.',
    },

    // ── Cart ───────────────────────────────────────────────────
    cart: {
      current_ticket: "Current Ticket",
      items: "items",
      hold_order: "Hold Order",
      clear_ticket: "Clear Ticket",
      no_items: "No items in ticket",
      no_items_desc: "Click on any product in the catalog or scan a barcode to add it here.",
      each: "each",
      reg: "Reg",
      subtotal: "Subtotal",
      discount_applied: "Discount Applied",
      sales_tax: "Sales Tax (8%)",
      total_due: "Total Due",
      charge_pay: "CHARGE / PAY",
    },

    // ── Checkout Modal ─────────────────────────────────────────
    checkout: {
      title: "Payment Checkout",
      description: "Select tender method and confirm payment of",
      cash: "Cash",
      card: "Card / POS",
      qr: "QR / Contactless",
      quick_cash: "Quick Cash Tender",
      exact: "Exact",
      tendered: "Tendered Amount",
      change_due: "Change Due",
      card_ready: "Ready for EMV Chip / Contactless Tap",
      card_desc: "Instruct customer to tap or insert card on connected terminal.",
      qr_ready: "Customer Dynamic QR Ready",
      qr_desc: "Accepting Apple Pay, Google Pay, and Pix/MercadoPago transfers.",
      cancel: "Cancel",
      processing: "PROCESSING SQL...",
      complete_sale: "COMPLETE SALE",
      success_title: "Payment Successful!",
      items_sold: "Items Sold",
      tax: "Tax",
      total_paid: "Total Paid",
      print_receipt: "Print Receipt",
      new_ticket: "New Ticket",
    },

    // ── Barcode Modal ──────────────────────────────────────────
    barcode: {
      title: "Barcode / SKU Scanner",
      description: "Scan with a USB/Bluetooth barcode reader or simulate below.",
      placeholder: "Scan or type barcode (e.g. 75010001)...",
      scan: "SCAN",
      quick_barcodes: "Quick Test Barcodes",
      done: "Done Scanning",
      added: "Added",
      not_found: 'No item found matching barcode/SKU "{code}"',
    },

    // ── Inventory ──────────────────────────────────────────────
    inventory: {
      title: "Product Inventory",
      subtitle: "Monitor real-time stock levels from local PGLite DB with quick inventory adjustments.",
      filter_placeholder: "Filter by name, SKU, or barcode...",
      col_product: "Product",
      col_category: "Category",
      col_sku: "SKU / Barcode",
      col_price: "Price",
      col_stock: "Stock Level",
      col_adjust: "Quick Adjust",
      units: "units",
    },

    // ── Orders ─────────────────────────────────────────────────
    orders: {
      title: "Orders & Transactions",
      subtitle: "Recall held tickets and review completed register transactions.",
      completed_tab: "Completed Sales",
      held_tab: "Held Tickets",
      no_completed: "No transactions yet this session",
      no_completed_desc: "Completed sales will appear here with printable receipts.",
      no_held: "No tickets currently held",
      no_held_desc: "You can hold an active ticket on the POS screen anytime to serve another customer.",
      held_label: "HELD",
      held_at: "Held at",
      recall: "Recall Ticket",
      walk_in: "Walk-in Customer",
    },

    // ── Customers ──────────────────────────────────────────────
    customers: {
      title: "Customer & Loyalty Club",
      subtitle: "Quick lookup for loyalty points, store credit, and customer discounts.",
      search_placeholder: "Search customer by name or phone...",
      new: "New",
      member: "Member",
      spent: "spent",
    },

    // ── Analytics ──────────────────────────────────────────────
    analytics: {
      title: "Sales Analytics & Shift Z-Report",
      subtitle: "Real-time KPIs, cashier shift revenue, and payment method breakdowns.",
      gross_sales: "Today's Gross Sales",
      vs_yesterday: "+14.2% vs yesterday",
      total_orders: "Total Orders Processed",
      register_shift: "Register #01 Active Shift",
      avg_basket: "Average Basket Size",
      across_categories: "Across all categories",
      starting_float: "Starting Float in Drawer",
      opened_at: "Opened at",
      tender_breakdown: "Shift Tender Breakdown",
      cash_collected: "Cash Collected",
      card: "Credit/Debit Card",
      qr: "QR / Contactless",
    },

    // ── Settings ───────────────────────────────────────────────
    settings: {
      title: "POS Terminal Settings & Hardware",
      subtitle: "Configure offline PWA synchronization, thermal printer, cash drawer, and shift preferences.",
      pwa_title: "PWA Offline Storage & Sync",
      pwa_subtitle: "IndexedDB local catalog & order queue",
      cloud_online: "Cloud Online",
      offline_active: "Offline Storage Active",
      status: "Status:",
      cached_products: "Local Cached Products:",
      service_worker: "PWA Service Worker:",
      service_worker_status: "Active & Standalone Ready",
      up_to_date: "Up to date",
      syncing: "Synchronizing with cloud...",
      synced: "All transactions synchronized (Offline Cache Valid)",
      sync_btn: "Sync Catalog & Orders Now",
      syncing_btn: "Syncing...",
      outbox_events: "Outbox Events:",
      refresh_sync: "Refresh Outbox Status",
      refreshing: "Refreshing...",
      pending_events: "Pending sync",
      hardware_title: "Hardware & POS Peripherals",
      hardware_subtitle: "Receipt printer, barcode reader, and cash drawer",
      printer: "ESC/POS Thermal Printer",
      printer_desc: "80mm USB / Network Printer",
      connected: "Connected",
      drawer: "Automatic Cash Drawer (RJ11)",
      drawer_desc: "Trigger on Cash checkout",
      armed: "Armed",
      scanner: "Barcode / 2D Scanner",
      scanner_desc: "HID Keyboard Emulation",
      scanner_status: "Ready (F4)",
      shift_title: "Active Shift Info",
      shift_subtitle: "Cashier session and register identification",
      cashier: "Active Cashier:",
      role: "Role:",
      opened: "Opened Time:",
      shift_id: "Shift ID:",
      display_title: "Display & Theme",
      display_subtitle: "Dark mode and high-contrast terminal styling",
      theme_mode: "Theme Mode",
      current_theme: "Current:",
      dark_theme: "Dark Theme",
      light_theme: "Light Theme",
      switch_light: "Switch to Light",
      switch_dark: "Switch to Dark",
      language_title: "Language / Idioma",
      language_subtitle: "Select the interface language",
      lang_en: "English",
      lang_es: "Español",
    },

    // ── Product Card ───────────────────────────────────────────
    product: {
      hot: "HOT",
      in_stock: "in stock",
      left: "left",
    },
  },

  es: {
    // ── Sidebar ────────────────────────────────────────────────
    nav: {
      pos: "Caja / POS",
      pos_desc: "Cobro & Catálogo",
      inventory: "Inventario",
      inventory_desc: "Stock & Productos",
      orders: "Pedidos & Ventas",
      orders_desc: "Historial & Tickets en pausa",
      customers: "Clientes",
      customers_desc: "Fidelización & Directorio",
      analytics: "Reportes",
      analytics_desc: "Cierre Z & Métricas",
      settings: "Configuración",
      settings_desc: "Hardware & Sincronización",
    },
    sidebar: {
      register: "Caja #01 · Tienda",
      new_sale: "NUEVA VENTA (F2)",
      active_shift: "Turno activo",
    },

    // ── Navbar ─────────────────────────────────────────────────
    navbar: {
      search_placeholder: "Buscar producto, SKU o código de barras (ej. 75010001)...",
      scan_barcode: "Escanear código (F4)",
      barcode_scanner: "Escáner de código",
      held_orders: "Pedidos en pausa",
      light_mode: "Modo claro",
      dark_mode: "Modo oscuro",
      exit_fullscreen: "Salir de pantalla completa",
      pos_fullscreen: "Pantalla completa (POS)",
      online: "En línea",
      offline: "Modo sin conexión",
      shift_sales: "Ventas del turno:",
    },

    // ── POS Terminal ───────────────────────────────────────────
    pos: {
      no_items_found: "Sin resultados",
      no_items_desc: 'Ningún producto coincide con "{query}" en la categoría seleccionada. Intenta otro término o SKU.',
    },

    // ── Cart ───────────────────────────────────────────────────
    cart: {
      current_ticket: "Ticket actual",
      items: "artículos",
      hold_order: "Pausar pedido",
      clear_ticket: "Vaciar ticket",
      no_items: "Sin artículos en el ticket",
      no_items_desc: "Haz clic en un producto del catálogo o escanea un código para añadirlo aquí.",
      each: "c/u",
      reg: "Normal",
      subtotal: "Subtotal",
      discount_applied: "Descuento aplicado",
      sales_tax: "IVA (8%)",
      total_due: "Total a pagar",
      charge_pay: "COBRAR",
    },

    // ── Checkout Modal ─────────────────────────────────────────
    checkout: {
      title: "Pago y cobro",
      description: "Selecciona el método de pago y confirma el cobro de",
      cash: "Efectivo",
      card: "Tarjeta / TPV",
      qr: "QR / Contactless",
      quick_cash: "Efectivo rápido",
      exact: "Exacto",
      tendered: "Monto entregado",
      change_due: "Cambio",
      card_ready: "Listo para Chip EMV / Contactless",
      card_desc: "Pide al cliente que acerque o inserte la tarjeta en el terminal.",
      qr_ready: "QR dinámico listo",
      qr_desc: "Acepta Apple Pay, Google Pay y transferencias Pix/MercadoPago.",
      cancel: "Cancelar",
      processing: "PROCESANDO...",
      complete_sale: "COMPLETAR VENTA",
      success_title: "¡Pago exitoso!",
      items_sold: "Artículos vendidos",
      tax: "IVA",
      total_paid: "Total cobrado",
      print_receipt: "Imprimir recibo",
      new_ticket: "Nuevo ticket",
    },

    // ── Barcode Modal ──────────────────────────────────────────
    barcode: {
      title: "Escáner de código / SKU",
      description: "Escanea con un lector USB/Bluetooth o ingresa el código manualmente.",
      placeholder: "Escanea o escribe el código (ej. 75010001)...",
      scan: "BUSCAR",
      quick_barcodes: "Códigos de prueba rápida",
      done: "Cerrar escáner",
      added: "Agregado",
      not_found: 'No se encontró ningún artículo con el código "{code}"',
    },

    // ── Inventory ──────────────────────────────────────────────
    inventory: {
      title: "Inventario de productos",
      subtitle: "Consulta el stock en tiempo real desde la base de datos local con ajustes rápidos.",
      filter_placeholder: "Filtrar por nombre, SKU o código de barras...",
      col_product: "Producto",
      col_category: "Categoría",
      col_sku: "SKU / Código",
      col_price: "Precio",
      col_stock: "Existencias",
      col_adjust: "Ajuste rápido",
      units: "uds.",
    },

    // ── Orders ─────────────────────────────────────────────────
    orders: {
      title: "Pedidos y Transacciones",
      subtitle: "Recupera tickets en pausa y revisa las transacciones completadas.",
      completed_tab: "Ventas completadas",
      held_tab: "Tickets en pausa",
      no_completed: "Sin transacciones en esta sesión",
      no_completed_desc: "Las ventas completadas aparecerán aquí con recibos para imprimir.",
      no_held: "Sin tickets en pausa",
      no_held_desc: "Puedes pausar un ticket activo en cualquier momento para atender a otro cliente.",
      held_label: "PAUSADO",
      held_at: "Pausado a las",
      recall: "Recuperar ticket",
      walk_in: "Cliente general",
    },

    // ── Customers ──────────────────────────────────────────────
    customers: {
      title: "Clientes y Club de fidelización",
      subtitle: "Consulta puntos, crédito y descuentos de clientes rápidamente.",
      search_placeholder: "Buscar cliente por nombre o teléfono...",
      new: "Nuevo",
      member: "Miembro",
      spent: "gastado",
    },

    // ── Analytics ──────────────────────────────────────────────
    analytics: {
      title: "Analíticas de ventas y Cierre Z",
      subtitle: "KPIs en tiempo real, ingresos del turno y desglose por método de pago.",
      gross_sales: "Ventas brutas del día",
      vs_yesterday: "+14.2% vs ayer",
      total_orders: "Total de pedidos procesados",
      register_shift: "Caja #01 · Turno activo",
      avg_basket: "Ticket promedio",
      across_categories: "En todas las categorías",
      starting_float: "Fondo de caja inicial",
      opened_at: "Abierto a las",
      tender_breakdown: "Desglose por método de pago",
      cash_collected: "Efectivo cobrado",
      card: "Tarjeta débito/crédito",
      qr: "QR / Contactless",
    },

    // ── Settings ───────────────────────────────────────────────
    settings: {
      title: "Configuración del terminal POS",
      subtitle: "Configura la sincronización PWA offline, impresora térmica, cajón y preferencias del turno.",
      pwa_title: "Almacenamiento offline & Sincronización",
      pwa_subtitle: "Catálogo local IndexedDB y cola de pedidos",
      cloud_online: "Nube en línea",
      offline_active: "Almacenamiento offline activo",
      status: "Estado:",
      cached_products: "Productos en caché local:",
      service_worker: "Service Worker PWA:",
      service_worker_status: "Activo & Listo en modo standalone",
      up_to_date: "Al día",
      syncing: "Sincronizando con la nube...",
      synced: "Todas las transacciones sincronizadas (Caché offline válida)",
      sync_btn: "Sincronizar catálogo y pedidos",
      syncing_btn: "Sincronizando...",
      outbox_events: "Eventos en cola:",
      refresh_sync: "Actualizar estado de la cola",
      refreshing: "Actualizando...",
      pending_events: "Pendientes por sincronizar",
      hardware_title: "Hardware y periféricos POS",
      hardware_subtitle: "Impresora de recibos, lector de barras y cajón",
      printer: "Impresora térmica ESC/POS",
      printer_desc: "Impresora USB/Red 80mm",
      connected: "Conectada",
      drawer: "Cajón automático (RJ11)",
      drawer_desc: "Se abre al cobrar en efectivo",
      armed: "Armado",
      scanner: "Escáner de código / 2D",
      scanner_desc: "Emulación de teclado HID",
      scanner_status: "Listo (F4)",
      shift_title: "Info del turno activo",
      shift_subtitle: "Sesión del cajero e identificación de caja",
      cashier: "Cajero activo:",
      role: "Rol:",
      opened: "Hora de apertura:",
      shift_id: "ID de turno:",
      display_title: "Pantalla y tema",
      display_subtitle: "Modo oscuro y estilo de alto contraste para terminal",
      theme_mode: "Modo de tema",
      current_theme: "Actual:",
      dark_theme: "Tema oscuro",
      light_theme: "Tema claro",
      switch_light: "Cambiar a claro",
      switch_dark: "Cambiar a oscuro",
      language_title: "Language / Idioma",
      language_subtitle: "Selecciona el idioma de la interfaz",
      lang_en: "English",
      lang_es: "Español",
    },

    // ── Product Card ───────────────────────────────────────────
    product: {
      hot: "TOP",
      in_stock: "en stock",
      left: "quedan",
    },
  },
} as const;

type WidenStrings<T> = {
  readonly [K in keyof T]: T[K] extends string ? string : WidenStrings<T[K]>;
};

export type TranslationKeys = WidenStrings<typeof translations["en"]>;
