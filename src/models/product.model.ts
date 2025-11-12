import { v4 as uuidv4 } from 'uuid';

// FIX: Add missing Client and Coupon models.
// FIX: Update Order model with clientId and couponCode.
// FIX: Add 'access_clients' permission.
export interface Tenant {
  id: string;
  name: string;
  planId: string;
  adminUserId: string;
}

export interface Plan {
  id: string;
  name: string;
  price: number;
  permissions: Permission[];
}

export interface Product {
  id: string;
  name: string;
  description?: string;
  basePrice: number;
  cost: number;
  imageUrl?: string;
  categoryId: string;
  modifierCategoryIds: string[];
  productSpecificSizes: Modifier[];
  sendToKitchen?: boolean; // Default to true
  tenantId?: string;
}

export interface Category {
  id: string;
  name: string;
  tenantId?: string;
}

export interface ModifierCategory {
  id: string;
  name: string;
  isRequired: boolean;
  maxSelection: number;
  tenantId?: string;
}

export interface Modifier {
  id: string;
  name: string;
  price: number;
  cost: number;
  modifierCategoryId?: string; // For toppings/additional items
  tenantId?: string;
}

// A Size is just a Modifier that doesn't belong to a category
export type Size = Modifier;

export interface CartItem {
  id: string; // Unique ID for this specific cart instance
  product: Product;
  size: Modifier;
  toppings: CartTopping[];
  notes: string;
  quantity: number;
  totalPrice: number;
  totalCost: number;
}

export interface CartTopping {
  topping: Modifier;
  quantity: number;
}

export type OrderStatus = 'pending' | 'accepted' | 'preparing' | 'awaiting_delivery' | 'out_for_delivery' | 'delivered' | 'cancelled' | 'ready_for_pickup';

export type PaymentStatus = 'pending' | 'paid' | 'unpaid';

export interface Order {
  id: string;
  items: CartItem[];
  total: number;
  timestamp: number; // For sorting
  finalizedTimestamp?: number;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  neighborhood: string;
  deliveryFee: number;
  paymentMethod?: string;
  payments: Payment[];
  changeGiven?: number;
  status: OrderStatus;
  isOnlineOrder: boolean;
  paymentStatus: PaymentStatus;
  tableId?: string;
  customerCpf?: string;
  paymentDueDate?: string;
  surcharge?: number;
  tenantId?: string;
  clientId?: string;
  couponCode?: string;
  discount?: number;
}

export interface Payment {
    method: 'dinheiro' | 'pix' | 'credito' | 'debito' | 'fiado';
    amount: number;
}


export interface AppSettings {
  id: string;
  storeName: string;
  logoUrl: string;
  bannerUrl: string;
  promoBanners: string[];
  greetingMessage: string;
  address: string;
  document: string; // CNPJ/CPF
  phone: string;
  whatsappNumber: string; // Just numbers
  instagramUrl: string;
  facebookUrl: string;
  minOrderValue: number;
  freeDeliveryThreshold: number;
  minDeliveryTime: number; // in minutes
  maxDeliveryTime: number; // in minutes
  fiadoSurchargePercentage: number;
  isTemporarilyClosed: boolean;
  temporaryClosureMessage: string;
  openingHours: { day: string; open: string; close: string; isOpen: boolean }[];
  primaryColor: string;
  primaryColorHover: string;
  primaryColorLightTint: string;
  accentColor: string;
  textColorOnPrimary: string;
  backgroundColorPage: string;
  backgroundColorCard: string;
  textColorPrimary: string;
  textColorSecondary: string;
  borderColor: string;
  tenantId?: string;
}

export interface DeliveryZone {
  id: string;
  neighborhood: string;
  fee: number;
  tenantId?: string;
}

export interface Table {
  id: string;
  name: string;
  status: 'available' | 'occupied';
  currentOrderId: string | null;
  tenantId?: string;
}

export type Permission = 
  | 'access_pos'
  | 'access_orders'
  | 'access_cash_register'
  | 'access_finance'
  | 'access_products'
  | 'access_modifiers'
  | 'access_categories'
  | 'access_delivery'
  | 'access_settings'
  | 'access_kitchen'
  | 'access_tables'
  | 'access_clients'
  | 'access_backup';


export interface User {
  id: string;
  name: string;
  password?: string;
  isAdmin: boolean;
  isMasterAdmin?: boolean;
  permissions: Permission[];
  tenantId?: string;
}

export interface Expense {
    id: string;
    description: string;
    amount: number;
    date: string; // YYYY-MM-DD
    tenantId?: string;
}

export interface AccountPayable {
    id: string;
    description: string;
    amount: number;
    dueDate: string; // YYYY-MM-DD
    isPaid: boolean;
    tenantId?: string;
}

export interface CashRegister {
    id: string;
    openingTime: number;
    closingTime: number | null;
    startingBalance: number;
    closingBalance: number | null;
    totalRevenue: number;
    totalExpenses: number;
    notes: string;
    tenantId?: string;
}

export interface Client {
  id: string;
  name: string;
  phone: string;
  address: string;
  neighborhood: string;
  tenantId?: string;
}

export interface Coupon {
  id: string;
  code: string;
  discountType: 'percentage' | 'fixed';
  value: number;
  isUsed: boolean;
  clientId?: string; // Optional: link to a specific client
  tenantId?: string;
}