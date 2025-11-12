import { ChangeDetectionStrategy, Component, computed, inject, output, signal, effect, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DataService } from '../../services/data.service';
import { Product, CartItem, Order, Client, PaymentStatus, Modifier } from '../../models/product.model';
import { OrderPaymentData, PaymentSuccessData } from '../payment-modal/payment-modal.component';

type View = 'menu' | 'pos' | 'admin' | 'kitchen' | 'tables' | 'track';

@Component({
  selector: 'Pos',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
@if(isCashRegisterOpen()) {
  <div class="flex h-full bg-gray-100">
    <!-- Product Selection (Left Side) -->
    <div class="flex-grow flex flex-col p-4 overflow-y-auto">
      <!-- Header -->
      <div class="flex-shrink-0 mb-4">
        <h1 class="text-2xl font-bold">PDV - Ponto de Venda</h1>
        <p class="text-gray-500">Selecione os produtos para adicionar ao pedido.</p>
      </div>

      <!-- Search and Categories -->
      <div class="flex-shrink-0 sticky top-0 bg-gray-100 pt-2 pb-4 z-10">
        <input type="text" placeholder="Buscar produto..." [ngModel]="productSearchTerm()" (ngModelChange)="productSearchTerm.set($event)"
          class="w-full p-2 border rounded-md mb-2">
        <div class="flex flex-wrap gap-2">
          <button (click)="selectedCategoryId.set(null)"
            [class.bg-primaryColor]="!selectedCategoryId()"
            [class.text-textColorOnPrimary]="!selectedCategoryId()"
            [class.bg-white]="selectedCategoryId()"
            [class.hover:bg-gray-200]="selectedCategoryId()"
            [class.text-gray-700]="selectedCategoryId()"
            class="px-4 py-2 rounded-full text-sm font-semibold transition-colors shadow-sm">
            Todos
          </button>
          @for (category of dataService.categories(); track category.id) {
            <button (click)="selectedCategoryId.set(category.id)"
              [class.bg-primaryColor]="selectedCategoryId() === category.id"
              [class.text-textColorOnPrimary]="selectedCategoryId() === category.id"
              [class.bg-white]="selectedCategoryId() !== category.id"
              [class.hover:bg-gray-200]="selectedCategoryId() !== category.id"
              [class.text-gray-700]="selectedCategoryId() !== category.id"
              class="px-4 py-2 rounded-full text-sm font-semibold transition-colors shadow-sm">
              {{ category.name }}
            </button>
          }
        </div>
      </div>

      <!-- Product Grid -->
      <div class="flex-grow grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
        @for (product of filteredProducts(); track product.id) {
          <button (click)="handleProductClick(product)"
            class="flex flex-col items-center p-2 text-center bg-white rounded-lg shadow hover:shadow-md transition-shadow transform hover:-translate-y-1">
            <img [src]="product.imageUrl || 'https://picsum.photos/200'" alt="{{ product.name }}"
              class="w-full h-24 object-cover rounded-md mb-2">
            <div>
              <h3 class="font-semibold text-sm">{{ product.name }}</h3>
              <p class="text-xs text-primaryColor font-bold">
                @if (productHasOptions(product)) {
                  A partir de {{ product.basePrice | currency:'BRL' }}
                } @else {
                  {{ product.basePrice | currency:'BRL' }}
                }
              </p>
            </div>
          </button>
        } @empty {
          <p class="col-span-full text-center text-gray-500 mt-8">Nenhum produto encontrado.</p>
        }
      </div>
    </div>

    <!-- Cart / Order Summary (Right Side) -->
    <div class="w-96 flex-shrink-0 bg-white shadow-lg flex flex-col h-full">
      <!-- Order Header -->
      <div class="p-4 border-b">
          @if (editingOrder()) {
              <h2 class="text-xl font-bold">Editando Pedido #{{ editingOrder()!.id.substring(0,6) }}</h2>
              <p class="text-sm text-gray-500">Mesa: {{ getTableName(editingOrder()!.tableId) }}</p>
          } @else {
              <h2 class="text-xl font-bold">Novo Pedido</h2>
              <p class="text-sm text-gray-500">Destino: {{ getTableName(tableIdForNewOrder()) }}</p>
          }
      </div>
      
      <!-- Client Info -->
      <div class="p-4 border-b">
          @if (selectedClient()) {
              <div class="flex justify-between items-center">
                  <div>
                      <p class="font-semibold">{{ selectedClient()!.name }}</p>
                      <p class="text-sm text-gray-500">{{ selectedClient()!.phone }}</p>
                  </div>
                  <button (click)="clearClient()" class="text-red-500 hover:text-red-700 text-xs">Remover</button>
              </div>
          } @else {
              <button (click)="isClientSearchModalOpen.set(true)" class="w-full text-center py-2 px-4 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300">
                  Associar Cliente
              </button>
          }
      </div>

      <!-- Cart Items -->
      <div class="flex-grow overflow-y-auto p-4 space-y-3">
          @for (item of dataService.cart(); track item.id) {
              <div class="flex items-start justify-between">
                  <div class="flex-grow">
                      <p class="font-semibold">{{ item.product.name }}</p>
                      <p class="text-xs text-gray-500">{{ item.size.name }}</p>
                  </div>
                  <div class="flex items-center">
                      <p class="font-semibold w-20 text-right">{{ item.totalPrice | currency:'BRL' }}</p>
                      <button (click)="removeFromCart(item.id)" class="ml-2 text-red-500 hover:text-red-700">&times;</button>
                  </div>
              </div>
          } @empty {
              <div class="flex flex-col items-center justify-center h-full text-gray-400">
                  <svg xmlns="http://www.w3.org/2000/svg" class="h-16 w-16" fill="none" viewBox="0 0 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="1" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" /></svg>
                  <p class="mt-2">Carrinho vazio</p>
              </div>
          }
      </div>

      <!-- Order Total & Actions -->
      <div class="flex-shrink-0 p-4 bg-gray-50 border-t space-y-4">
        <div class="flex justify-between items-center text-xl font-bold">
          <span>TOTAL</span>
          <span>{{ cartTotal() | currency:'BRL' }}</span>
        </div>
        <div class="grid grid-cols-2 gap-3">
          @if (tableIdForNewOrder() || editingOrder()?.tableId) {
              <button (click)="saveAndSendToKitchen()" [disabled]="dataService.cart().length === 0"
                  class="w-full py-3 px-4 bg-yellow-500 text-white rounded-md hover:bg-yellow-600 disabled:bg-yellow-300">
                  Enviar p/ Cozinha
              </button>
          }
          <button (click)="handlePayment()" [disabled]="dataService.cart().length === 0"
              [class.col-span-2]="!tableIdForNewOrder() && !editingOrder()?.tableId"
              class="w-full py-3 px-4 bg-green-500 text-white rounded-md hover:bg-green-600 disabled:bg-green-300">
              Pagamento
          </button>
        </div>
      </div>
    </div>
  </div>
} @else {
  <div class="flex flex-col items-center justify-center h-full bg-gray-100 p-8 text-center">
    <h2 class="text-2xl font-bold text-red-600 mb-4">Caixa Fechado</h2>
    <p class="text-gray-600 mb-6">É necessário abrir o caixa diário no painel de administração para iniciar as vendas.</p>
    <button (click)="goToAdmin()" class="bg-[var(--color-primary)] text-[var(--color-text-on-primary)] font-bold py-3 px-6 rounded-lg hover:bg-[var(--color-primary-hover)]">
      Ir para Admin
    </button>
  </div>
}


<!-- Client Search Modal -->
@if (isClientSearchModalOpen()) {
    <div class="fixed inset-0 bg-black bg-opacity-50 z-40 flex items-center justify-center" (click)="isClientSearchModalOpen.set(false)">
        <div class="bg-white rounded-lg shadow-xl w-full max-w-md p-6" (click)="$event.stopPropagation()">
            <h3 class="text-lg font-bold mb-4">Buscar Cliente</h3>
            <input type="text" placeholder="Nome ou telefone..." [(ngModel)]="clientSearchTerm" class="w-full p-2 border rounded-md">
            <div class="mt-4 max-h-64 overflow-y-auto">
                @for (client of searchedClients(); track client.id) {
                    <div (click)="selectClient(client)" class="p-2 hover:bg-gray-100 cursor-pointer rounded-md">
                        <p class="font-semibold">{{ client.name }}</p>
                        <p class="text-sm text-gray-500">{{ client.phone }}</p>
                    </div>
                }
            </div>
        </div>
    </div>
}
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PosComponent implements OnInit, OnDestroy {
  dataService = inject(DataService);
  requestPayment = output<{ orderData: OrderPaymentData, onConfirm: (paymentData: PaymentSuccessData) => Order | void }>();
  viewChange = output<View>();
  productSelect = output<Product>();

  selectedCategoryId = signal<string | null>(null);
  productSearchTerm = signal('');
  isClientSearchModalOpen = signal(false);
  clientSearchTerm = signal('');
  selectedClient = signal<Client | null>(null);
  
  editingOrder = signal<Order | null>(null);
  tableIdForNewOrder = signal<string | null>(null);

  isCashRegisterOpen = computed(() => !!this.dataService.activeCashRegister());

  constructor() {
    effect(() => {
      if (!this.selectedCategoryId() && this.dataService.categories().length > 0) {
        this.selectedCategoryId.set(this.dataService.categories()[0].id);
      }
    });
  }

  ngOnInit() {
    const editing = this.dataService.editingOrder();
    const tableId = this.dataService.newOrderTableId();

    if (editing) {
      this.editingOrder.set(editing);
      this.dataService.cart.set(editing.items);
      this.dataService.editingOrder.set(null); 
    } else if (tableId) {
      this.tableIdForNewOrder.set(tableId);
      this.dataService.newOrderTableId.set(null); 
    }
  }

  ngOnDestroy() {
    this.dataService.clearCart();
    this.editingOrder.set(null);
    this.tableIdForNewOrder.set(null);
    this.selectedClient.set(null);
  }
  
  filteredProducts = computed(() => {
    const categoryId = this.selectedCategoryId();
    const searchTerm = this.productSearchTerm().toLowerCase();
    
    let products = this.dataService.products();

    if (categoryId) {
      products = products.filter(p => p.categoryId === categoryId);
    }
    
    if (searchTerm) {
        products = products.filter(p => p.name.toLowerCase().includes(searchTerm));
    }
    
    return products;
  });

  searchedClients = computed(() => {
    const term = this.clientSearchTerm().toLowerCase();
    if (term.length < 2) return [];
    return this.dataService.clients().filter(c => 
      c.name.toLowerCase().includes(term) || c.phone.includes(term)
    );
  });

  cartTotal = computed(() => this.dataService.cartTotal());

  getTableName(tableId: string | null | undefined): string {
    if (!tableId) return 'Balcão';
    return this.dataService.tables().find(t => t.id === tableId)?.name ?? 'Balcão';
  }

  productHasOptions(product: Product): boolean {
    const hasModifiers = product.modifierCategoryIds && product.modifierCategoryIds.length > 0;
    const hasSpecificSizes = product.productSpecificSizes && product.productSpecificSizes.length > 0;
    const hasGlobalSizes = product.categoryId === 'cat-1' && this.dataService.sizes().length > 0;
    return hasModifiers || hasSpecificSizes || hasGlobalSizes;
  }
  
  handleProductClick(product: Product) {
    if (this.productHasOptions(product)) {
      // Product needs configuration, so open the modal via AppComponent
      this.productSelect.emit(product);
    } else {
      // Simple product, add directly to the cart
      const sizeForCart: Modifier = { id: product.id + '-default', name: 'Único', price: 0, cost: 0 };
      const cartItem: Omit<CartItem, 'id'> = {
        product: product,
        size: sizeForCart,
        toppings: [],
        notes: '',
        // FIX: Added missing quantity property
        quantity: 1,
        totalPrice: product.basePrice,
        totalCost: product.cost,
      };
      this.dataService.addToCart(cartItem);
    }
  }

  removeFromCart(itemId: string) {
    this.dataService.removeFromCart(itemId);
  }
  
  selectClient(client: Client) {
      this.selectedClient.set(client);
      this.isClientSearchModalOpen.set(false);
  }
  
  clearClient() {
      this.selectedClient.set(null);
  }

  handlePayment() {
    const cart = this.dataService.cart();
    if (cart.length === 0) return;
    
    const onConfirm = (paymentData: PaymentSuccessData): Order | void => {
      if (this.editingOrder()) {
          this.dataService.updateOrderItems(this.editingOrder()!.id, cart, this.cartTotal());
          if (paymentData.payments.length > 0) {
             this.dataService.finalizeOrderPayment(this.editingOrder()!.id, paymentData);
          }
          this.dataService.clearCart();
          return this.dataService.orders().find(o => o.id === this.editingOrder()!.id);
      } else {
          const orderPayload = {
            items: cart,
            total: this.cartTotal(),
            customerName: this.selectedClient()?.name ?? this.getTableName(this.tableIdForNewOrder()),
            customerPhone: this.selectedClient()?.phone ?? '',
            customerAddress: this.selectedClient()?.address ?? '',
            neighborhood: this.selectedClient()?.neighborhood ?? '',
            deliveryFee: 0,
            paymentMethod: paymentData.payments.map(p => p.method).join(', '),
            payments: paymentData.payments,
            changeGiven: paymentData.changeGiven,
            status: 'delivered' as const,
            isOnlineOrder: false,
            paymentStatus: paymentData.isFiado ? 'unpaid' as const : 'paid' as const,
            tableId: this.tableIdForNewOrder() ?? undefined,
            clientId: this.selectedClient()?.id ?? undefined,
            customerCpf: paymentData.fiadoDetails?.cpf,
            paymentDueDate: paymentData.fiadoDetails?.dueDate,
          };
          
          const newOrder = this.dataService.placePosOrder(orderPayload, false);
          this.dataService.clearCart();
          return newOrder;
      }
    };

    this.requestPayment.emit({
      orderData: {
        total: this.cartTotal(),
        customerName: this.selectedClient()?.name ?? this.getTableName(this.tableIdForNewOrder()),
        allowFiado: true
      },
      onConfirm
    });
  }

  saveAndSendToKitchen() {
    const cart = this.dataService.cart();
    if (cart.length === 0) return;

    if (this.editingOrder()) {
      this.dataService.updateOrderItems(this.editingOrder()!.id, cart, this.cartTotal());
    } else {
      const orderPayload = {
        items: cart,
        total: this.cartTotal(),
        customerName: this.getTableName(this.tableIdForNewOrder()),
        customerPhone: '',
        customerAddress: '',
        neighborhood: '',
        deliveryFee: 0,
        payments: [],
        status: 'pending' as const,
        isOnlineOrder: false,
        paymentStatus: 'pending' as const,
        tableId: this.tableIdForNewOrder() ?? undefined,
      };
      this.dataService.placePosOrder(orderPayload, true);
    }
    this.dataService.clearCart();
  }

  goToAdmin() {
    this.viewChange.emit('admin');
  }
}