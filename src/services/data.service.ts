import { Injectable, signal, computed, effect } from '@angular/core';
import { v4 as uuidv4 } from 'uuid';
// FIX: Import missing Client and Coupon models.
import { Product, Category, Modifier, ModifierCategory, Order, CartItem, OrderStatus, AppSettings, DeliveryZone, Expense, AccountPayable, User, Payment, PaymentStatus, Table, Tenant, Plan, CashRegister, Permission, Client, Coupon } from '../models/product.model';
import { NotificationService } from './notification.service';

const DEFAULT_TENANT_ID = 'tenant-1';

// Initial data for the application
const MOCK_DATA = {
  tenants: [
    { id: DEFAULT_TENANT_ID, name: 'Açaí da Rafinha', planId: 'plan-2', adminUserId: 'user-1' }
  ],
  plans: [
    // FIX: Add 'access_clients' to the full plan.
    { id: 'plan-1', name: 'Cardápio Digital', price: 49.90, permissions: ['access_orders'] as Permission[] },
    { id: 'plan-2', name: 'PDV Completo', price: 99.90, permissions: ['access_pos', 'access_orders', 'access_cash_register', 'access_finance', 'access_products', 'access_modifiers', 'access_categories', 'access_delivery', 'access_settings', 'access_kitchen', 'access_tables', 'access_clients', 'access_backup'] as Permission[] },
  ],
  users: [
    { id: 'user-1', name: 'Admin', password: 'admin@123', isAdmin: true, isMasterAdmin: false, permissions: [] as Permission[], tenantId: DEFAULT_TENANT_ID },
    { id: 'user-2', name: 'Caixa', password: 'caixa@123', isAdmin: false, permissions: ['access_pos', 'access_tables'] as Permission[], tenantId: DEFAULT_TENANT_ID },
    { id: 'user-3', name: 'Cozinha', password: 'cozinha@123', isAdmin: false, permissions: ['access_kitchen'] as Permission[], tenantId: DEFAULT_TENANT_ID },
    { id: 'user-master', name: 'Master', password: 'master@123', isAdmin: false, isMasterAdmin: true, permissions: [] as Permission[] }
  ],
  settings: [
    {
      id: 'settings-1',
      storeName: "Açaí da Rafinha",
      logoUrl: "https://d1csarkz8obe9u.cloudfront.net/posterpreviews/ice-cream-logo-design-template-a548de30520404a37910604595e70942_screen.jpg?ts=1661339999",
      bannerUrl: "https://img.ws.mms.sh/2a01237a-42c8-4770-b6f7-11110037f5d4.jpg",
      promoBanners: [
        "https://marketplace.canva.com/EAFCl3o-rMU/1/0/1600w/canva-banner-para-loja-de-a%C3%A7a%C3%AD-roxo-e-rosa-moderno-iGZCbHh6_Fc.jpg",
        "https://www.blog.saipos.com/wp-content/uploads/2023/06/imagem-destacada-propaganda-de-acai.jpg"
      ],
      greetingMessage: "O melhor açaí da região, feito com carinho para você!",
      address: "Rua Principal, 123, Centro",
      document: "12.345.678/0001-90",
      phone: "(99) 1234-5678",
      whatsappNumber: "5599987654321",
      instagramUrl: "https://instagram.com",
      facebookUrl: "https://facebook.com",
      minOrderValue: 15.00,
      freeDeliveryThreshold: 50.00,
      minDeliveryTime: 30,
      maxDeliveryTime: 50,
      fiadoSurchargePercentage: 5,
      isTemporarilyClosed: false,
      temporaryClosureMessage: "Voltamos em breve!",
      openingHours: [
        { day: 'Domingo', open: '14:00', close: '22:00', isOpen: true },
        { day: 'Segunda', open: '10:00', close: '18:00', isOpen: false },
        { day: 'Terça', open: '14:00', close: '22:00', isOpen: true },
        { day: 'Quarta', open: '14:00', close: '22:00', isOpen: true },
        { day: 'Quinta', open: '14:00', close: '22:00', isOpen: true },
        { day: 'Sexta', open: '14:00', close: '23:00', isOpen: true },
        { day: 'Sábado', open: '14:00', close: '23:00', isOpen: true },
      ],
      primaryColor: "#4f46e5",
      primaryColorHover: "#4338ca",
      primaryColorLightTint: "#e0e7ff",
      accentColor: "#ec4899",
      textColorOnPrimary: "#ffffff",
      backgroundColorPage: "#f3f4f6",
      backgroundColorCard: "#ffffff",
      textColorPrimary: "#1f2937",
      textColorSecondary: "#6b7280",
      borderColor: "#e5e7eb",
      tenantId: DEFAULT_TENANT_ID,
    }
  ],
  products: [
    { id: 'prod-1', name: 'Açaí Tradicional', description: 'Açaí puro com banana e granola.', basePrice: 10.00, cost: 3.50, imageUrl: 'https://cdn.pixabay.com/photo/2017/04/19/19/33/acai-2243639_1280.jpg', categoryId: 'cat-1', modifierCategoryIds: ['mod-cat-1', 'mod-cat-2'], productSpecificSizes: [], tenantId: DEFAULT_TENANT_ID },
    { id: 'prod-2', name: 'Sorvete de Creme', basePrice: 8.00, cost: 2.50, imageUrl: 'https://www.receiteria.com.br/wp-content/uploads/receitas-de-sorvete-de-creme-caseiro-0.jpg', categoryId: 'cat-2', modifierCategoryIds: ['mod-cat-2'], productSpecificSizes: [], tenantId: DEFAULT_TENANT_ID },
    { id: 'prod-3', name: 'Coca-Cola Lata', basePrice: 5.00, cost: 2.00, imageUrl: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQjA4x-ad-0jFCpB-n2L822M5rBXY52a-tE0g&s', categoryId: 'cat-3', modifierCategoryIds: [], productSpecificSizes: [], sendToKitchen: false, tenantId: DEFAULT_TENANT_ID },
    { id: 'prod-4', name: 'Água sem Gás', basePrice: 3.00, cost: 1.00, imageUrl: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcS9d_y_uWF7J1a3e-aW4k3vY-wFJGnV4E7oEg&s', categoryId: 'cat-3', modifierCategoryIds: [], productSpecificSizes: [], sendToKitchen: false, tenantId: DEFAULT_TENANT_ID },
  ],
  categories: [
    { id: 'cat-1', name: 'Açaí', tenantId: DEFAULT_TENANT_ID },
    { id: 'cat-2', name: 'Sorvetes', tenantId: DEFAULT_TENANT_ID },
    { id: 'cat-3', name: 'Bebidas', tenantId: DEFAULT_TENANT_ID },
  ],
  modifierCategories: [
    { id: 'mod-cat-1', name: 'Frutas', isRequired: false, maxSelection: 3, tenantId: DEFAULT_TENANT_ID },
    { id: 'mod-cat-2', name: 'Caldas', isRequired: true, maxSelection: 1, tenantId: DEFAULT_TENANT_ID },
  ],
  modifiers: [
    { id: 'mod-1', name: 'Morango', price: 2.50, cost: 0.80, modifierCategoryId: 'mod-cat-1', tenantId: DEFAULT_TENANT_ID },
    { id: 'mod-2', name: 'Banana', price: 1.50, cost: 0.50, modifierCategoryId: 'mod-cat-1', tenantId: DEFAULT_TENANT_ID },
    { id: 'mod-3', name: 'Leite Condensado', price: 2.00, cost: 0.70, modifierCategoryId: 'mod-cat-2', tenantId: DEFAULT_TENANT_ID },
    { id: 'mod-4', name: 'Calda de Chocolate', price: 2.00, cost: 0.60, modifierCategoryId: 'mod-cat-2', tenantId: DEFAULT_TENANT_ID },
    { id: 'size-1', name: '300ml', price: 0, cost: 0, tenantId: DEFAULT_TENANT_ID },
    { id: 'size-2', name: '500ml', price: 4, cost: 1.5, tenantId: DEFAULT_TENANT_ID },
    { id: 'size-3', name: '700ml', price: 8, cost: 3.0, tenantId: DEFAULT_TENANT_ID },
  ],
  deliveryZones: [
    { id: 'zone-1', neighborhood: 'Centro', fee: 5.00, tenantId: DEFAULT_TENANT_ID },
    { id: 'zone-2', neighborhood: 'Bairro Norte', fee: 7.00, tenantId: DEFAULT_TENANT_ID },
  ],
  tables: [
    { id: 'table-1', name: 'Mesa 01', status: 'available' as const, currentOrderId: null, tenantId: DEFAULT_TENANT_ID },
    { id: 'table-2', name: 'Mesa 02', status: 'available' as const, currentOrderId: null, tenantId: DEFAULT_TENANT_ID },
  ],
  // FIX: Add clients and coupons to mock data.
  orders: [], expenses: [], accountsPayable: [], cashRegisters: [], clients: [], coupons: []
};

const DATA_KEY = 'acai-da-rafinha-data';

@Injectable({ providedIn: 'root' })
export class DataService {
  private notificationService = new NotificationService();

  // --- PRIVATE STATE SIGNALS (SOURCE OF TRUTH) ---
  private _allTenants = signal<Tenant[]>([]);
  private _allPlans = signal<Plan[]>([]);
  private _allUsers = signal<User[]>([]);
  private _allSettings = signal<AppSettings[]>([]);
  private _allProducts = signal<Product[]>([]);
  private _allCategories = signal<Category[]>([]);
  private _allModifierCategories = signal<ModifierCategory[]>([]);
  private _allModifiers = signal<Modifier[]>([]);
  private _allOrders = signal<Order[]>([]);
  private _allDeliveryZones = signal<DeliveryZone[]>([]);
  private _allTables = signal<Table[]>([]);
  private _allExpenses = signal<Expense[]>([]);
  private _allAccountsPayable = signal<AccountPayable[]>([]);
  private _allCashRegisters = signal<CashRegister[]>([]);
  private _allClients = signal<Client[]>([]);
  private _allCoupons = signal<Coupon[]>([]);

  // --- SESSION STATE ---
  currentUser = signal<User | null>(null);
  cart = signal<CartItem[]>([]);
  newOrderTableId = signal<string | null>(null);
  editingOrder = signal<Order | null>(null);
  
  // --- COMPUTED PUBLIC SIGNALS (DERIVED STATE) ---
  isUserLoggedIn = computed(() => !!this.currentUser());

  // Master Admin data
  tenants = computed(() => this.currentUser()?.isMasterAdmin ? this._allTenants() : []);
  plans = computed(() => this.currentUser()?.isMasterAdmin ? this._allPlans() : []);
  
  // Tenant-specific data
  private currentTenantId = computed(() => this.currentUser()?.tenantId ?? DEFAULT_TENANT_ID);
  
  settings = computed(() => {
    const tenantId = this.currentTenantId();
    return this._allSettings().find(s => s.tenantId === tenantId) ?? this._allSettings()[0];
  });
  
  private tenantFilteredData = <T extends { tenantId?: string }>(allDataSignal: () => T[]): () => T[] => {
    return computed(() => {
      const user = this.currentUser();
      if (user?.isMasterAdmin) return [];
      const tenantId = user?.tenantId ?? DEFAULT_TENANT_ID;
      return allDataSignal().filter(item => item.tenantId === tenantId);
    });
  }

  products = this.tenantFilteredData<Product>(this._allProducts);
  categories = this.tenantFilteredData<Category>(this._allCategories);
  modifierCategories = this.tenantFilteredData<ModifierCategory>(this._allModifierCategories);
  toppings = computed(() => this.modifiers().filter(m => m.modifierCategoryId));
  sizes = computed(() => this.modifiers().filter(m => !m.modifierCategoryId));
  modifiers = this.tenantFilteredData<Modifier>(this._allModifiers);
  orders = this.tenantFilteredData<Order>(this._allOrders);
  deliveryZones = this.tenantFilteredData<DeliveryZone>(this._allDeliveryZones);
  tables = this.tenantFilteredData<Table>(this._allTables);
  expenses = this.tenantFilteredData<Expense>(this._allExpenses);
  accountsPayable = this.tenantFilteredData<AccountPayable>(this._allAccountsPayable);
  cashRegisters = this.tenantFilteredData<CashRegister>(this._allCashRegisters);
  clients = this.tenantFilteredData<Client>(this._allClients);
  coupons = this.tenantFilteredData<Coupon>(this._allCoupons);

  users = computed(() => {
    const user = this.currentUser();
    if (user?.isMasterAdmin) {
      return this._allUsers().filter(u => !u.isMasterAdmin);
    }
    if (user?.tenantId) {
      return this._allUsers().filter(u => u.tenantId === user.tenantId && !u.isMasterAdmin);
    }
    return [];
  });
  
  masterAdminUsers = computed(() => {
    const user = this.currentUser();
    if (user?.isMasterAdmin) {
      return this._allUsers().filter(u => u.isMasterAdmin);
    }
    return [];
  });

  activeCashRegister = computed(() => {
    return this.cashRegisters().find(cr => cr.closingTime === null);
  });
  
  cartTotal = computed(() => this.cart().reduce((total, item) => total + (item.totalPrice * item.quantity), 0));

  constructor() {
    this.loadFromLocalStorage();
    effect(() => {
      // Auto-save whenever a source-of-truth signal changes
      this._allTenants(); this._allPlans(); this._allUsers(); this._allSettings();
      this._allProducts(); this._allCategories(); this._allModifierCategories();
      this._allModifiers(); this._allOrders(); this._allDeliveryZones();
      this._allTables(); this._allExpenses(); this._allAccountsPayable();
      this._allCashRegisters(); this._allClients(); this._allCoupons();
      this.saveToLocalStorage();
    });
  }

  private loadFromLocalStorage() {
    try {
      const data = localStorage.getItem(DATA_KEY);
      if (data) {
        // Data exists, use it as the source of truth.
        const localData = JSON.parse(data);
        this._allTenants.set(localData.tenants ?? []);
        this._allPlans.set(localData.plans ?? []);
        this._allUsers.set(localData.users ?? []);
        this._allSettings.set(localData.settings ?? []);
        this._allProducts.set(localData.products ?? []);
        this._allCategories.set(localData.categories ?? []);
        this._allModifierCategories.set(localData.modifierCategories ?? []);
        this._allModifiers.set(localData.modifiers ?? []);
        this._allOrders.set(localData.orders ?? []);
        this._allDeliveryZones.set(localData.deliveryZones ?? []);
        this._allTables.set(localData.tables ?? []);
        this._allExpenses.set(localData.expenses ?? []);
        this._allAccountsPayable.set(localData.accountsPayable ?? []);
        this._allCashRegisters.set(localData.cashRegisters ?? []);
        this._allClients.set(localData.clients ?? []);
        this._allCoupons.set(localData.coupons ?? []);
      } else {
        // No data in localStorage, this is the first run. Initialize with MOCK_DATA.
        this._allTenants.set(MOCK_DATA.tenants);
        this._allPlans.set(MOCK_DATA.plans);
        this._allUsers.set(MOCK_DATA.users);
        this._allSettings.set(MOCK_DATA.settings);
        this._allProducts.set(MOCK_DATA.products);
        this._allCategories.set(MOCK_DATA.categories);
        this._allModifierCategories.set(MOCK_DATA.modifierCategories);
        this._allModifiers.set(MOCK_DATA.modifiers);
        this._allOrders.set(MOCK_DATA.orders);
        this._allDeliveryZones.set(MOCK_DATA.deliveryZones);
        this._allTables.set(MOCK_DATA.tables);
        this._allExpenses.set(MOCK_DATA.expenses);
        this._allAccountsPayable.set(MOCK_DATA.accountsPayable);
        this._allCashRegisters.set(MOCK_DATA.cashRegisters);
        this._allClients.set(MOCK_DATA.clients);
        this._allCoupons.set(MOCK_DATA.coupons);
      }
    } catch (e) {
      console.error("Failed to load or parse from local storage, falling back to mock data.", e);
      // If parsing fails, it's safer to just reset to the default mock data.
      this._allTenants.set(MOCK_DATA.tenants);
      this._allPlans.set(MOCK_DATA.plans);
      this._allUsers.set(MOCK_DATA.users);
      this._allSettings.set(MOCK_DATA.settings);
      this._allProducts.set(MOCK_DATA.products);
      this._allCategories.set(MOCK_DATA.categories);
      this._allModifierCategories.set(MOCK_DATA.modifierCategories);
      this._allModifiers.set(MOCK_DATA.modifiers);
      this._allOrders.set(MOCK_DATA.orders);
      this._allDeliveryZones.set(MOCK_DATA.deliveryZones);
      this._allTables.set(MOCK_DATA.tables);
      this._allExpenses.set(MOCK_DATA.expenses);
      this._allAccountsPayable.set(MOCK_DATA.accountsPayable);
      this._allCashRegisters.set(MOCK_DATA.cashRegisters);
      this._allClients.set(MOCK_DATA.clients);
      this._allCoupons.set(MOCK_DATA.coupons);
    }
  }
  
  private saveToLocalStorage() {
    try {
      const data = {
        tenants: this._allTenants(), plans: this._allPlans(), users: this._allUsers(),
        settings: this._allSettings(), products: this._allProducts(), categories: this._allCategories(),
        modifierCategories: this._allModifierCategories(), modifiers: this._allModifiers(),
        orders: this._allOrders(), deliveryZones: this._allDeliveryZones(),
        tables: this._allTables(), expenses: this._allExpenses(), accountsPayable: this._allAccountsPayable(),
        cashRegisters: this._allCashRegisters(), clients: this._allClients(), coupons: this._allCoupons()
      };
      localStorage.setItem(DATA_KEY, JSON.stringify(data));
    } catch (e) {
      console.error("Failed to save to local storage", e);
    }
  }

  // --- DATA IMPORT/EXPORT ---
  exportData(): string {
    const data = {
      tenants: this._allTenants(), plans: this._allPlans(), users: this._allUsers(),
      settings: this._allSettings(), products: this._allProducts(), categories: this._allCategories(),
      modifierCategories: this._allModifierCategories(), modifiers: this._allModifiers(),
      orders: this._allOrders(), deliveryZones: this._allDeliveryZones(),
      tables: this._allTables(), expenses: this._allExpenses(), accountsPayable: this._allAccountsPayable(),
      cashRegisters: this._allCashRegisters(), clients: this._allClients(), coupons: this._allCoupons()
    };
    return JSON.stringify(data, null, 2); // Pretty print JSON
  }

  importData(json: string) {
    const data = JSON.parse(json);
    // Overwrite all data signals. This will trigger the effect to save to localStorage.
    this._allTenants.set(data.tenants ?? []);
    this._allPlans.set(data.plans ?? []);
    this._allUsers.set(data.users ?? []);
    this._allSettings.set(data.settings ?? []);
    this._allProducts.set(data.products ?? []);
    this._allCategories.set(data.categories ?? []);
    this._allModifierCategories.set(data.modifierCategories ?? []);
    this._allModifiers.set(data.modifiers ?? []);
    this._allOrders.set(data.orders ?? []);
    this._allDeliveryZones.set(data.deliveryZones ?? []);
    this._allTables.set(data.tables ?? []);
    this._allExpenses.set(data.expenses ?? []);
    this._allAccountsPayable.set(data.accountsPayable ?? []);
    this._allCashRegisters.set(data.cashRegisters ?? []);
    this._allClients.set(data.clients ?? []);
    this._allCoupons.set(data.coupons ?? []);
    // Explicitly save to localStorage immediately to prevent a race condition with page reload.
    this.saveToLocalStorage();
  }

  // --- AUTH ---
  login(password: string): boolean {
    const user = this._allUsers().find(u => u.password === password);
    if (user) {
      this.currentUser.set(user);
      return true;
    }
    return false;
  }

  logout() {
    this.currentUser.set(null);
  }

  // --- CART ---
  addToCart(item: Omit<CartItem, 'id'>) {
    this.cart.update(currentCart => [...currentCart, { ...item, id: uuidv4() }]);
  }

  removeFromCart(itemId: string) {
    this.cart.update(currentCart => currentCart.filter(item => item.id !== itemId));
  }
  
  increaseCartItemQuantity(itemId: string) {
    this.cart.update(currentCart => 
        currentCart.map(item => 
            item.id === itemId ? { ...item, quantity: item.quantity + 1 } : item
        )
    );
  }
  
  decreaseCartItemQuantity(itemId: string) {
    this.cart.update(currentCart => {
        const item = currentCart.find(i => i.id === itemId);
        if (item && item.quantity > 1) {
            return currentCart.map(i => 
                i.id === itemId ? { ...i, quantity: i.quantity - 1 } : i
            );
        } else {
            // Remove if quantity is 1 or less
            return currentCart.filter(i => i.id !== itemId);
        }
    });
  }

  clearCart() {
    this.cart.set([]);
  }

  // --- ORDERS ---
  private addOrder(order: Order) {
    this._allOrders.update(orders => [...orders, order]);
  }
  
  // FIX: Update placeOnlineOrder to handle client creation and coupon usage.
  placeOnlineOrder(details: { 
    customerName: string; 
    customerPhone: string; 
    customerAddress: string; 
    paymentMethod: string; 
    neighborhood: string; 
    deliveryFee: number; 
    shouldSaveClient: boolean;
    couponCode?: string;
    discount?: number;
  }): Order {
    let clientId: string | undefined;
    if (details.shouldSaveClient) {
      let existingClient = this._allClients().find(c => c.phone === details.customerPhone && c.tenantId === DEFAULT_TENANT_ID);
      if (existingClient) {
        // Update existing client's info
        existingClient.name = details.customerName;
        existingClient.address = details.customerAddress;
        existingClient.neighborhood = details.neighborhood;
        this.saveClient(existingClient);
        clientId = existingClient.id;
      } else {
        // Create new client
        const newClient: Client = {
          id: uuidv4(),
          name: details.customerName,
          phone: details.customerPhone,
          address: details.customerAddress,
          neighborhood: details.neighborhood,
          tenantId: DEFAULT_TENANT_ID
        };
        this.saveClient(newClient);
        clientId = newClient.id;
      }
    }

    if (details.couponCode) {
      const coupon = this._allCoupons().find(c => c.code === details.couponCode);
      if (coupon) {
        coupon.isUsed = true;
        this.saveCoupon(coupon);
      }
    }
    
    const { shouldSaveClient, ...restOfDetails } = details;
    const finalTotal = (this.cartTotal() + details.deliveryFee) - (details.discount ?? 0);

    const newOrder: Order = {
      id: uuidv4(),
      items: this.cart(),
      total: finalTotal > 0 ? finalTotal : 0,
      timestamp: Date.now(),
      status: 'pending',
      isOnlineOrder: true,
      paymentStatus: 'pending',
      payments: [],
      ...restOfDetails,
      clientId,
      tenantId: DEFAULT_TENANT_ID,
    };
    this.addOrder(newOrder);
    this.notificationService.notifyNewOrder();
    this.clearCart();
    return newOrder;
  }
  
  placePosOrder(orderPayload: Omit<Order, 'id' | 'timestamp'>, sendToKitchen: boolean): Order {
    const user = this.currentUser();
    if (!user?.tenantId) throw new Error("User has no tenant ID");

    const newOrder: Order = {
      ...orderPayload,
      id: uuidv4(),
      timestamp: Date.now(),
      tenantId: user.tenantId
    };
    
    this.addOrder(newOrder);
    
    if (orderPayload.tableId) {
        this._allTables.update(tables => {
            const tableIndex = tables.findIndex(t => t.id === orderPayload.tableId);
            if (tableIndex > -1) {
                tables[tableIndex].status = 'occupied';
                tables[tableIndex].currentOrderId = newOrder.id;
            }
            return [...tables];
        });
    }

    if(sendToKitchen) {
       this.notificationService.notifyNewOrder();
    }
    
    return newOrder;
  }
  
  updateOrderStatus(orderId: string, status: OrderStatus) {
    this._allOrders.update(orders => {
      const index = orders.findIndex(o => o.id === orderId);
      if (index > -1) {
        orders[index].status = status;
      }
      return [...orders];
    });
  }

  updateOrderPaymentStatus(orderId: string, status: PaymentStatus) {
    this._allOrders.update(orders => {
      const index = orders.findIndex(o => o.id === orderId);
      if (index > -1) {
        orders[index].paymentStatus = status;
      }
      return [...orders];
    });
  }
  
  updateOrderItems(orderId: string, items: CartItem[], newTotal: number) {
     this._allOrders.update(orders => {
      const index = orders.findIndex(o => o.id === orderId);
      if (index > -1) {
        orders[index].items = items;
        orders[index].total = newTotal;
      }
      return [...orders];
    });
  }
  
  finalizeOrderPayment(orderId: string, paymentData: { payments: Payment[], changeGiven: number }) {
    this._allOrders.update(orders => {
      const index = orders.findIndex(o => o.id === orderId);
      if (index > -1) {
        orders[index].payments = paymentData.payments;
        orders[index].changeGiven = paymentData.changeGiven;
        orders[index].paymentStatus = 'paid';
        orders[index].finalizedTimestamp = Date.now();
        
        // Free up the table
        const tableId = orders[index].tableId;
        if (tableId) {
            this._allTables.update(tables => {
                const tableIndex = tables.findIndex(t => t.id === tableId);
                if (tableIndex > -1) {
                    tables[tableIndex].status = 'available';
                    tables[tableIndex].currentOrderId = null;
                }
                return [...tables];
            });
        }
      }
      return [...orders];
    });
  }
  
  // --- GENERIC CRUD ---
  private saveData<T extends { id: string, tenantId?: string }>(stateSignal: ReturnType<typeof signal<T[]>>, item: T) {
    const tenantId = this.currentUser()?.tenantId ?? DEFAULT_TENANT_ID; // Allow saving for default tenant (clients)
    if (!tenantId) {
      console.error("Cannot save item, no tenant context.");
      return;
    }
    item.tenantId = tenantId;
    
    const index = stateSignal().findIndex(i => i.id === item.id);
    if (index > -1) {
      stateSignal.update(items => {
        items[index] = item;
        return [...items];
      });
    } else {
      stateSignal.update(items => [...items, item]);
    }
  }

  private deleteData<T extends { id: string }>(stateSignal: ReturnType<typeof signal<T[]>>, id: string) {
    stateSignal.update(items => items.filter(i => i.id !== id));
  }
  
  saveProduct(product: Product) { this.saveData(this._allProducts, product); }
  deleteProduct(id: string) { this.deleteData(this._allProducts, id); }
  
  saveCategory(category: Category) { this.saveData(this._allCategories, category); }
  deleteCategory(id: string) { this.deleteData(this._allCategories, id); }
  
  saveModifierCategory(modCat: ModifierCategory) { this.saveData(this._allModifierCategories, modCat); }
  deleteModifierCategory(id: string) { this.deleteData(this._allModifierCategories, id); }
  
  saveModifier(modifier: Modifier) { this.saveData(this._allModifiers, modifier); }
  deleteModifier(id: string) { this.deleteData(this._allModifiers, id); }

  saveDeliveryZone(zone: DeliveryZone) { this.saveData(this._allDeliveryZones, zone); }
  deleteDeliveryZone(id: string) { this.deleteData(this._allDeliveryZones, id); }

  saveTable(table: Table) { this.saveData(this._allTables, table); }
  deleteTable(id: string) { this.deleteData(this._allTables, id); }

  saveExpense(expense: Expense) { this.saveData(this._allExpenses, expense); }
  deleteExpense(id: string) { this.deleteData(this._allExpenses, id); }

  saveAccountPayable(payable: AccountPayable) { this.saveData(this._allAccountsPayable, payable); }
  deleteAccountPayable(id: string) { this.deleteData(this._allAccountsPayable, id); }
  
  // FIX: Add CRUD for clients and coupons.
  saveClient(client: Client) { this.saveData(this._allClients, client); }
  deleteClient(id: string) { this.deleteData(this._allClients, id); }

  saveCoupon(coupon: Coupon) { this.saveData(this._allCoupons, coupon); }
  deleteCoupon(id: string) { this.deleteData(this._allCoupons, id); }
  
  findClientByPhone(phone: string): Client | undefined {
    const tenantId = this.currentUser()?.tenantId ?? DEFAULT_TENANT_ID;
    return this._allClients().find(c => c.phone === phone && c.tenantId === tenantId);
  }

  validateAndApplyCoupon(code: string): { discount: number, message: string } {
    const coupon = this.coupons().find(c => c.code.toLowerCase() === code.toLowerCase());
    if (!coupon) {
      return { discount: 0, message: 'Cupom inválido.' };
    }
    if (coupon.isUsed) {
      return { discount: 0, message: 'Este cupom já foi utilizado.' };
    }

    const subtotal = this.cartTotal();
    let discount = 0;
    if (coupon.discountType === 'fixed') {
      discount = coupon.value;
    } else if (coupon.discountType === 'percentage') {
      discount = subtotal * (coupon.value / 100);
    }

    // Ensure discount doesn't exceed subtotal
    discount = Math.min(discount, subtotal);
    
    return { discount, message: `Desconto de R$ ${discount.toFixed(2)} aplicado!` };
  }

  // --- SETTINGS ---
  updateSettings(newSettings: AppSettings) {
    this._allSettings.update(settingsList => {
      const index = settingsList.findIndex(s => s.id === newSettings.id);
      if (index > -1) {
        settingsList[index] = newSettings;
      }
      return [...settingsList];
    });
  }
  
  // --- CASH REGISTER ---
  openCashRegister(startingBalance: number) {
    const tenantId = this.currentUser()?.tenantId;
    if (!tenantId) return;
    const newRegister: CashRegister = {
      id: uuidv4(),
      openingTime: Date.now(),
      closingTime: null,
      startingBalance: startingBalance,
      closingBalance: null,
      totalRevenue: 0,
      totalExpenses: 0,
      notes: '',
      tenantId: tenantId,
    };
    this._allCashRegisters.update(registers => [...registers, newRegister]);
  }

  closeCashRegister() {
    this._allCashRegisters.update(registers => {
      const activeRegister = registers.find(r => r.closingTime === null && r.tenantId === this.currentUser()?.tenantId);
      if (activeRegister) {
        activeRegister.closingTime = Date.now();
        // TODO: Calculate final balances
      }
      return [...registers];
    });
  }
  
  // --- FINANCE ---
  toggleAccountPaidStatus(id: string, type: 'payable' | 'receivable') {
    if (type === 'payable') {
      this._allAccountsPayable.update(payables => {
        const item = payables.find(p => p.id === id);
        if (item) item.isPaid = !item.isPaid;
        return [...payables];
      });
    }
  }

  // --- MASTER ADMIN ---
  saveUser(user: User) {
    const index = this._allUsers().findIndex(u => u.id === user.id);
    if (index > -1) {
      this._allUsers.update(users => {
        users[index] = user;
        return [...users];
      });
    } else {
      if (!user.isMasterAdmin) {
        user.tenantId = this.currentUser()?.tenantId;
      }
      this._allUsers.update(users => [...users, user]);
    }
  }
  deleteUser(id: string) { this.deleteData(this._allUsers, id); }

  saveTenant(tenant: Tenant, adminUser: User) {
    const isNewTenant = !this._allTenants().some(t => t.id === tenant.id);

    // Save Tenant
    const tenantIndex = this._allTenants().findIndex(t => t.id === tenant.id);
    if (tenantIndex > -1) {
      this._allTenants.update(tenants => {
        tenants[tenantIndex] = tenant;
        return [...tenants];
      });
    } else {
      this._allTenants.update(tenants => [...tenants, tenant]);
    }
    
    // Save Admin User
    adminUser.tenantId = tenant.id;
    const userIndex = this._allUsers().findIndex(u => u.id === adminUser.id);
     if (userIndex > -1) {
      this._allUsers.update(users => {
        users[userIndex] = adminUser;
        return [...users];
      });
    } else {
      this._allUsers.update(users => [...users, adminUser]);
    }
    
    // Seed settings for new tenant
    if (isNewTenant) {
        const defaultSettings = JSON.parse(JSON.stringify(MOCK_DATA.settings[0]));
        defaultSettings.id = uuidv4();
        defaultSettings.tenantId = tenant.id;
        defaultSettings.storeName = tenant.name;
        defaultSettings.logoUrl = `https://picsum.photos/seed/${tenant.id}_logo/200`;
        defaultSettings.bannerUrl = `https://picsum.photos/seed/${tenant.id}_banner/800/200`;
        defaultSettings.promoBanners = [];
        this._allSettings.update(s => [...s, defaultSettings]);
    }
  }

  deleteTenant(id: string) {
    const tenantToDelete = this._allTenants().find(t => t.id === id);
    if (!tenantToDelete) return;
    
    // Cascade delete: remove all data associated with this tenant
    this._allProducts.update(d => d.filter(i => i.tenantId !== id));
    this._allCategories.update(d => d.filter(i => i.tenantId !== id));
    this._allModifierCategories.update(d => d.filter(i => i.tenantId !== id));
    this._allModifiers.update(d => d.filter(i => i.tenantId !== id));
    this._allOrders.update(d => d.filter(i => i.tenantId !== id));
    this._allDeliveryZones.update(d => d.filter(i => i.tenantId !== id));
    this._allTables.update(d => d.filter(i => i.tenantId !== id));
    this._allExpenses.update(d => d.filter(i => i.tenantId !== id));
    this._allAccountsPayable.update(d => d.filter(i => i.tenantId !== id));
    this._allCashRegisters.update(d => d.filter(i => i.tenantId !== id));
    this._allSettings.update(d => d.filter(i => i.tenantId !== id));
    this._allUsers.update(d => d.filter(i => i.tenantId !== id));
    this._allClients.update(d => d.filter(i => i.tenantId !== id));
    this._allCoupons.update(d => d.filter(i => i.tenantId !== id));
    this._allTenants.update(d => d.filter(i => i.id !== id));
  }
  
  savePlan(plan: Plan) {
     const index = this._allPlans().findIndex(p => p.id === plan.id);
    if (index > -1) {
      this._allPlans.update(plans => {
        plans[index] = plan;
        return [...plans];
      });
    } else {
      this._allPlans.update(plans => [...plans, plan]);
    }
  }

  deletePlan(id: string) {
    // Check if any tenant uses this plan
    const isPlanInUse = this._allTenants().some(t => t.planId === id);
    if (isPlanInUse) {
      alert('Não é possível excluir este plano, pois ele está sendo usado por uma ou mais lojas.');
      return;
    }
    this.deleteData(this._allPlans, id);
  }
}