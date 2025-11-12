import { ChangeDetectionStrategy, Component, computed, inject, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DataService } from '../../services/data.service';
import { Order, Table, CartTopping, CartItem, Payment } from '../../models/product.model';
import { OrderPaymentData, PaymentSuccessData } from '../payment-modal/payment-modal.component';

type View = 'menu' | 'pos' | 'admin' | 'tables';

@Component({
  selector: 'Tables',
  standalone: true,
  template: `<div class="h-full bg-[var(--bg-page)] p-4 print:hidden">
  <div class="flex justify-between items-center mb-6 px-2">
     <h1 class="text-3xl font-bold text-[var(--text-primary)]">Gerenciamento de Mesas</h1>
     <button (click)="viewChange.emit('pos')" class="bg-green-500 text-white font-bold py-2 px-4 rounded-lg hover:bg-green-600">
        + Novo Pedido na Mesa
     </button>
  </div>
 
  <div class="grid grid-cols-1 xl:grid-cols-3 gap-6 h-[calc(100%-80px)]">
    <!-- Pending & Ready Columns -->
    <div class="xl:col-span-1 flex flex-col gap-6">
       <!-- Pending -->
      <div class="bg-[var(--bg-card)] rounded-lg shadow flex-1 flex flex-col">
        <h3 class="font-bold p-3 border-b border-[var(--border-color)] text-lg">A Fazer ({{pendingOrders().length}})</h3>
        <div class="space-y-3 p-3 overflow-y-auto">
          @for(order of pendingOrders(); track order.id) {
            <div class="bg-yellow-100/60 p-3 rounded-md border border-yellow-300 text-yellow-900">
              <p class="font-bold">{{getTableName(order.tableId!)}}</p>
              <p class="text-sm font-mono">#{{order.id.slice(-6)}}</p>
              <p class="font-semibold my-1">R$ {{order.total.toFixed(2)}}</p>
              <div class="flex gap-2 mt-2">
                <button (click)="acceptAndReadyOrder(order)" class="bg-blue-500 text-white px-2 py-1 text-xs rounded hover:bg-blue-600">Aceitar Pedido</button>
                <button (click)="sendToKitchen(order)" class="bg-orange-500 text-white px-2 py-1 text-xs rounded hover:bg-orange-600">Enviar Cozinha</button>
              </div>
            </div>
          } @empty {
             <p class="text-center text-sm text-[var(--text-secondary)] py-4">Nenhum pedido pendente.</p>
          }
        </div>
      </div>
       <!-- Ready for Pickup -->
       <div class="bg-[var(--bg-card)] rounded-lg shadow flex-1 flex flex-col">
        <h3 class="font-bold p-3 border-b border-[var(--border-color)] text-lg">Pronto para Entrega ({{readyForPickupOrders().length}})</h3>
        <div class="space-y-3 p-3 overflow-y-auto">
          @for(order of readyForPickupOrders(); track order.id) {
            <div class="bg-cyan-100/60 p-3 rounded-md border border-cyan-300 text-cyan-900">
              <p class="font-bold">{{getTableName(order.tableId!)}}</p>
              <p class="text-sm font-mono">#{{order.id.slice(-6)}}</p>
              <button (click)="serveOrder(order)" class="bg-cyan-500 w-full text-white mt-2 px-2 py-1 text-sm rounded hover:bg-cyan-600">Entregar Pedido</button>
            </div>
          } @empty {
            <p class="text-center text-sm text-[var(--text-secondary)] py-4">Nenhum pedido pronto.</p>
          }
        </div>
      </div>
    </div>

    <!-- Tables Grid -->
    <div class="bg-[var(--bg-card)] rounded-lg shadow xl:col-span-2">
       <h3 class="font-bold p-3 border-b border-[var(--border-color)] text-lg">Todas as Mesas</h3>
       <div class="p-4 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 overflow-y-auto h-[calc(100%-53px)]">
        @for(table of tables(); track table.id) {
          <button (click)="openTable(table)" class="aspect-square rounded-lg flex flex-col items-center justify-center text-white font-bold text-lg shadow-md transition-transform hover:scale-105"
            [class.bg-green-500]="table.status === 'available'"
            [class.hover:bg-green-600]="table.status === 'available'"
            [class.bg-red-500]="table.status === 'occupied'"
            [class.hover:bg-red-600]="table.status === 'occupied'">
            {{ table.name }}
            <span class="text-xs font-normal capitalize">{{ table.status === 'available' ? 'Disponível' : 'Ocupada' }}</span>
          </button>
        }
       </div>
    </div>
  </div>
</div>


<!-- View Table Order Modal -->
@if(isOrderModalOpen() && viewingOrder(); as order) {
  <div class="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4" (click)="closeOrderModal()">
    <div class="bg-[var(--bg-card)] rounded-lg shadow-xl w-full max-w-md max-h-[85vh] flex flex-col" (click)="$event.stopPropagation()">
      <div class="p-4 border-b border-[var(--border-color)]">
        <h3 class="text-xl font-bold">Conta - {{ viewingTable()?.name }}</h3>
        <p class="text-sm text-[var(--text-secondary)]">Pedido #{{order.id.slice(-6)}}</p>
      </div>
      
      <div class="p-4 overflow-y-auto flex-grow">
        <div class="space-y-2">
            @for(item of order.items; track item.id) {
              <div class="text-sm p-2 rounded bg-[var(--bg-page)]">
                <div class="flex justify-between font-semibold">
                    <p>{{ item.product.name }} ({{ item.size.name }})</p>
                    <p>R$ {{ item.totalPrice.toFixed(2) }}</p>
                </div>
                @if(item.toppings.length > 0) { <p class="text-xs text-[var(--text-secondary)] pl-1">{{ getToppingNames(item.toppings) }}</p> }
                @if(item.notes) { <p class="text-xs text-amber-800 bg-amber-100 p-1 rounded mt-1">Obs: {{ item.notes }}</p>}
              </div>
            }
        </div>
      </div>

      <div class="p-4 border-t border-[var(--border-color)] bg-[var(--bg-page)] rounded-b-lg">
          <div class="flex justify-between items-center text-xl font-bold mb-4">
              <span>TOTAL</span>
              <span>R$ {{ order.total.toFixed(2) }}</span>
          </div>

          @if(order.paymentStatus !== 'paid') {
            <div class="space-y-3">
              <button (click)="addItemToTable()" class="w-full text-center bg-blue-500 text-white font-bold py-3 rounded-lg hover:bg-blue-600">
                + Adicionar Itens
              </button>
              <button (click)="payBill(order)" class="w-full text-center bg-green-500 text-white font-bold py-3 rounded-lg hover:bg-green-600">
                Pagar Conta
              </button>
            </div>
          } @else {
             <div class="text-center p-4 bg-green-100 text-green-800 rounded-lg">
                <p class="font-bold">Conta Paga!</p>
             </div>
          }
      </div>
    </div>
  </div>
}`,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule],
})
export class TablesComponent {
  dataService = inject(DataService);
  viewChange = output<View>();
  requestPayment = output<{ orderData: OrderPaymentData, onConfirm: (paymentData: PaymentSuccessData) => Order | void }>();

  viewingTable = signal<Table | null>(null);
  isOrderModalOpen = signal(false);

  pendingOrders = computed(() => 
    this.dataService.orders()
      .filter(o => o.tableId && o.status === 'pending')
      .sort((a,b) => a.timestamp - b.timestamp)
  );
  
  readyForPickupOrders = computed(() => 
    this.dataService.orders()
      .filter(o => o.tableId && o.status === 'ready_for_pickup')
      .sort((a,b) => a.timestamp - b.timestamp)
  );
  
  tables = computed(() => this.dataService.tables());

  viewingOrder = computed(() => {
    const table = this.viewingTable();
    if (!table || !table.currentOrderId) return null;
    return this.dataService.orders().find(o => o.id === table.currentOrderId);
  });

  sendToKitchen(order: Order) {
    this.dataService.updateOrderStatus(order.id, 'accepted');
  }

  acceptAndReadyOrder(order: Order) {
    this.dataService.updateOrderStatus(order.id, 'ready_for_pickup');
  }

  serveOrder(order: Order) {
    this.dataService.updateOrderStatus(order.id, 'delivered');
  }

  openTable(table: Table) {
    if (table.status === 'available') {
      this.dataService.newOrderTableId.set(table.id);
      this.viewChange.emit('pos');
    } else {
      this.viewingTable.set(table);
      this.isOrderModalOpen.set(true);
    }
  }

  closeOrderModal() {
    this.isOrderModalOpen.set(false);
    this.viewingTable.set(null);
  }

  addItemToTable() {
    const order = this.viewingOrder();
    if (order) {
        this.dataService.editingOrder.set(order);
        this.viewChange.emit('pos');
        this.closeOrderModal();
    }
  }

  payBill(order: Order) {
    this.requestPayment.emit({
      orderData: {
        orderId: order.id,
        total: order.total,
        customerName: this.getTableName(order.tableId)
      },
      onConfirm: (paymentData: PaymentSuccessData): Order | void => {
        this.dataService.finalizeOrderPayment(order.id, paymentData);
        // After payment, find the updated order and return it to the app component
        const updatedOrder = this.dataService.orders().find(o => o.id === order.id);
        return updatedOrder;
      }
    });
    this.closeOrderModal();
  }

  getTableName(tableId: string | undefined): string {
    if (!tableId) return '';
    return this.dataService.tables().find(t => t.id === tableId)?.name ?? '';
  }

  getToppingNames(toppings: CartTopping[]): string {
    if (!toppings || toppings.length === 0) {
      return '';
    }
    return toppings.map(t => t.quantity > 1 ? `${t.topping.name} (x${t.quantity})` : t.topping.name).join(', ');
  }

  itemBasePrice(item: CartItem): number {
    const toppingsPrice = item.toppings.reduce((sum, t) => sum + t.topping.price * t.quantity, 0);
    return item.totalPrice - toppingsPrice;
  }

  groupToppingsByCategory(toppings: CartTopping[]): { categoryName: string; toppings: CartTopping[] }[] {
    if (!toppings || toppings.length === 0) {
      return [];
    }

    const modifierCategories = this.dataService.modifierCategories();
    const grouped: Record<string, { categoryName: string; toppings: CartTopping[] }> = {};

    for (const cartTopping of toppings) {
      const categoryId = cartTopping.topping.modifierCategoryId;
      if (categoryId) {
        if (!grouped[categoryId]) {
          const category = modifierCategories.find(c => c.id === categoryId);
          grouped[categoryId] = {
            categoryName: category ? category.name : 'Adicionais',
            toppings: []
          };
        }
        grouped[categoryId].toppings.push(cartTopping);
      }
    }
    return Object.values(grouped);
  }
}
