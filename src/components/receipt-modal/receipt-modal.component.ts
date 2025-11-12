import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DataService } from '../../services/data.service';
import { Order, CartItem, CartTopping } from '../../models/product.model';

@Component({
  selector: 'ReceiptModal',
  standalone: true,
  template: `<!-- Modal Backdrop and Container -->
<div class="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 print:hidden" (click)="close.emit()">
  <div class="bg-[var(--bg-card)] rounded-lg shadow-xl w-full max-w-lg max-h-[90vh] flex flex-col" (click)="$event.stopPropagation()">
    <div class="p-4 border-b flex justify-between items-center">
      <h3 class="text-lg font-bold">Recibo do Pedido</h3>
      <button (click)="close.emit()" class="text-slate-500 hover:text-slate-700 text-2xl font-bold">&times;</button>
    </div>
    <div class="p-4 overflow-y-auto bg-slate-50 flex justify-center">
      <!-- Receipt Preview -->
      <div id="receipt-preview" class="w-full max-w-sm bg-white p-4 font-mono text-sm text-black shadow-lg">
        <div class="text-center">
          <img [src]="dataService.settings().logoUrl" alt="Logo" class="w-16 h-16 mx-auto mb-2">
          <h2 class="text-lg font-bold">{{ dataService.settings().storeName }}</h2>
          <p class="text-xs">{{ dataService.settings().address }}</p>
          <p class="text-xs">{{ dataService.settings().document }}</p>
          <p class="border-t border-b border-dashed my-2 py-1 text-xs">CUPOM NÃO FISCAL</p>
        </div>
        <div class="my-3 text-xs">
          <p><strong>CLIENTE:</strong> {{ getTableName(order().tableId) }}</p>
          <p><strong>Pedido:</strong> #{{order().id.slice(-6)}}</p>
          <p><strong>Data:</strong> {{ (order().finalizedTimestamp ?? order().timestamp) | date:'dd/MM/yy HH:mm' }}</p>
        </div>
        <div class="space-y-1 mt-3 text-xs">
          @for (item of order().items; track item.id) {
            <div class="pt-1 pb-1 border-b border-dashed last:border-0">
              <div class="grid grid-cols-4 font-semibold">
                <p class="col-span-3">{{ item.quantity }}x {{ item.product.name }} ({{ item.size.name }})</p>
                <p class="text-right">R$ {{ (item.totalPrice * item.quantity).toFixed(2) }}</p>
              </div>
              @if (item.toppings.length > 0) {
                <p class="text-xs pl-2 text-slate-600">Adicionais: {{ getToppingNames(item.toppings) }}</p>
              }
              @if (item.notes) { 
                <p class="text-xs italic pl-2 text-slate-500">Obs: {{ item.notes }}</p> 
              }
            </div>
          }
        </div>
        <div class="mt-3 pt-3 border-t-2 border-dashed text-sm">
          <div class="flex justify-between font-bold text-base">
            <span>TOTAL</span>
            <span>R$ {{ order().total.toFixed(2) }}</span>
          </div>
          <div class="mt-2 pt-2 border-t border-dashed">
            @for(payment of order().payments; track $index) {
              <div class="flex justify-between text-sm">
                <span class="capitalize">{{ payment.method }}</span>
                <span>R$ {{ payment.amount.toFixed(2) }}</span>
              </div>
            }
            @if (order().changeGiven && order().changeGiven! > 0) {
              <div class="flex justify-between text-sm font-semibold mt-1">
                <span>TROCO</span>
                <span>R$ {{ order().changeGiven!.toFixed(2) }}</span>
              </div>
            }
          </div>
        </div>
        <p class="text-center text-xs mt-4">Obrigado pela preferência!</p>
      </div>
    </div>
    <div class="p-4 border-t flex justify-end gap-4 bg-[var(--bg-page)] rounded-b-lg">
      <button (click)="close.emit()" class="bg-slate-200 text-slate-800 font-bold py-2 px-4 rounded-lg">Fechar</button>
      <button (click)="printReceipt()" class="bg-blue-500 text-white font-bold py-2 px-4 rounded-lg">Imprimir Recibo</button>
    </div>
  </div>
</div>

<!-- Printable receipt, hidden by default -->
<div class="hidden print:block">
  <div class="w-full bg-white p-2 font-mono text-xs text-black">
    <div class="text-center">
        <img [src]="dataService.settings().logoUrl" alt="Logo" class="w-16 h-16 mx-auto mb-2">
        <h2 class="text-lg font-bold">{{ dataService.settings().storeName }}</h2>
        <p class="text-xs">{{ dataService.settings().address }}</p>
        <p class="text-xs">{{ dataService.settings().document }}</p>
        <p class="border-t border-b border-dashed my-2 py-1 text-xs">CUPOM NÃO FISCAL</p>
    </div>
    <div class="my-3 text-xs">
        <p><strong>CLIENTE:</strong> {{ getTableName(order().tableId) }}</p>
        <p><strong>Pedido:</strong> #{{order().id.slice(-6)}}</p>
        <p><strong>Data:</strong> {{ (order().finalizedTimestamp ?? order().timestamp) | date:'dd/MM/yy HH:mm' }}</p>
    </div>
    <div class="space-y-1 mt-3 text-xs">
        @for (item of order().items; track item.id) {
          <div class="pt-1 pb-1 border-b border-dashed last:border-0">
            <div class="grid grid-cols-4 font-semibold">
              <p class="col-span-3">{{ item.quantity }}x {{ item.product.name }} ({{ item.size.name }})</p>
              <p class="text-right">R$ {{ (item.totalPrice * item.quantity).toFixed(2) }}</p>
            </div>
            @if (item.toppings.length > 0) {
              <p class="text-xs pl-2 text-slate-600">Adicionais: {{ getToppingNames(item.toppings) }}</p>
            }
            @if (item.notes) { 
              <p class="text-xs italic pl-2 text-slate-500">Obs: {{ item.notes }}</p> 
            }
          </div>
        }
    </div>
    <div class="mt-3 pt-3 border-t-2 border-dashed text-sm">
        <div class="flex justify-between font-bold text-base">
        <span>TOTAL</span>
        <span>R$ {{ order().total.toFixed(2) }}</span>
        </div>
        <div class="mt-2 pt-2 border-t border-dashed">
            @for(payment of order().payments; track $index) {
            <div class="flex justify-between text-sm">
                <span class="capitalize">{{ payment.method }}</span>
                <span>R$ {{ payment.amount.toFixed(2) }}</span>
            </div>
            }
            @if (order().changeGiven && order().changeGiven! > 0) {
            <div class="flex justify-between text-sm font-semibold mt-1">
                <span>TROCO</span>
                <span>R$ {{ order().changeGiven!.toFixed(2) }}</span>
            </div>
            }
        </div>
    </div>
    <p class="text-center text-xs mt-4">Obrigado pela preferência!</p>
  </div>
</div>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule],
})
export class ReceiptModalComponent {
  dataService = inject(DataService);

  order = input.required<Order>();
  close = output<void>();

  printReceipt() {
    window.print();
  }

  getTableName(tableId: string | undefined): string {
    if (!tableId) return this.order().customerName;
    return this.dataService.tables().find(t => t.id === tableId)?.name ?? this.order().customerName;
  }

  getToppingNames(toppings: CartTopping[]): string {
    if (!toppings || toppings.length === 0) {
      return '';
    }
    return toppings.map(t => t.quantity > 1 ? `${t.topping.name} (x${t.quantity})` : t.topping.name).join(', ');
  }
}
