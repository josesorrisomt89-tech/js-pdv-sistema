import { ChangeDetectionStrategy, Component, computed, inject, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DataService } from '../../services/data.service';
import { DeliveryZone, Order, Client } from '../../models/product.model';

@Component({
  selector: 'CheckoutModal',
  standalone: true,
  template: `<div class="fixed inset-0 bg-black bg-opacity-60 z-40 flex justify-center items-center p-4" (click)="onClose()">
  <div class="bg-[var(--bg-card)] text-[var(--text-primary)] rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] flex flex-col" (click)="$event.stopPropagation()">
    
    @if (orderPlaced(); as order) {
      <!-- Success View -->
      <div class="p-8 text-center">
        <div class="flex justify-center items-center h-16 w-16 bg-green-100 rounded-full mx-auto mb-4">
          <svg class="h-10 w-10 text-green-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
        </div>
        <h2 class="text-2xl font-bold text-[var(--text-primary)]">Pedido Enviado!</h2>
        <p class="text-[var(--text-secondary)] mt-2 mb-4">Seu pedido foi enviado para a loja. Acompanhe o status usando o código abaixo.</p>
        <div class="p-3 bg-[var(--bg-page)] rounded-lg font-mono text-lg font-bold border border-[var(--border-color)] mb-6">
          {{ order.id }}
        </div>
        <button (click)="onClose()" class="w-full bg-[var(--color-primary)] text-[var(--color-text-on-primary)] font-bold py-3 px-4 rounded-lg shadow-md hover:bg-[var(--color-primary-hover)]">
          Fechar
        </button>
      </div>
    } @else {
      <!-- Form View -->
      <form (ngSubmit)="handlePlaceOrder()" class="flex flex-col flex-grow min-h-0">
        <!-- Header -->
        <div class="flex justify-between items-center p-6 border-b border-[var(--border-color)]">
          <h2 class="text-2xl font-bold">Finalizar Pedido</h2>
          <button type="button" (click)="onClose()" class="text-[var(--text-secondary)] hover:text-[var(--text-primary)] text-3xl leading-none">&times;</button>
        </div>

        <div class="p-6 overflow-y-auto space-y-4 flex-grow">
          <div>
            <label for="phone" class="block text-sm font-medium text-[var(--text-secondary)]">WhatsApp</label>
            <input type="tel" id="phone" placeholder="(99) 99999-9999" [ngModel]="customerPhone()" (ngModelChange)="onPhoneInput($event)" name="phone" class="mt-1 block w-full border border-[var(--border-color)] rounded-md shadow-sm p-2 focus:ring-[var(--color-primary)] focus:border-[var(--color-primary)] bg-transparent" required>
          </div>
          <div>
            <label for="name" class="block text-sm font-medium text-[var(--text-secondary)]">Nome Completo</label>
            <input type="text" id="name" [ngModel]="customerName()" (ngModelChange)="customerName.set($event)" name="name" class="mt-1 block w-full border border-[var(--border-color)] rounded-md shadow-sm p-2 focus:ring-[var(--color-primary)] focus:border-[var(--color-primary)] bg-transparent" required>
          </div>
          <div>
            <label for="address" class="block text-sm font-medium text-[var(--text-secondary)]">Endereço (Rua, Número, Complemento)</label>
            <input type="text" id="address" [ngModel]="customerAddress()" (ngModelChange)="customerAddress.set($event)" name="address" class="mt-1 block w-full border border-[var(--border-color)] rounded-md shadow-sm p-2 focus:ring-[var(--color-primary)] focus:border-[var(--color-primary)] bg-transparent" required>
          </div>
          <div>
            <label for="neighborhood" class="block text-sm font-medium text-[var(--text-secondary)]">Bairro</label>
            <select id="neighborhood" [ngModel]="selectedNeighborhood()?.id" (ngModelChange)="onNeighborhoodChange($event)" name="neighborhood" class="mt-1 block w-full border border-[var(--border-color)] rounded-md shadow-sm p-2 focus:ring-[var(--color-primary)] focus:border-[var(--color-primary)] bg-transparent appearance-none" required>
              <option [ngValue]="null" disabled>Selecione seu bairro</option>
              @for (zone of dataService.deliveryZones(); track zone.id) {
                <option [ngValue]="zone.id">{{ zone.neighborhood }} (+{{ zone.fee | currency:'BRL' }})</option>
              }
            </select>
          </div>
          <div>
            <label class="flex items-center gap-2 mt-2">
              <input type="checkbox" name="saveClient" [ngModel]="shouldSaveClient()" (ngModelChange)="shouldSaveClient.set($event)" class="form-checkbox h-4 w-4 text-[var(--color-primary)] rounded">
              <span class="text-sm text-[var(--text-secondary)]">Salvar meus dados para futuras compras</span>
            </label>
          </div>
          <div>
            <label class="block text-sm font-medium text-[var(--text-secondary)]">Forma de Pagamento</label>
            <div class="mt-2 space-y-2">
              <label class="flex items-center">
                <input type="radio" name="payment" value="pix" [ngModel]="paymentMethod()" (ngModelChange)="paymentMethod.set($event)" class="focus:ring-[var(--color-primary)] h-4 w-4 text-[var(--color-primary)] border-[var(--border-color)]">
                <span class="ml-2">Pix</span>
              </label>
              <label class="flex items-center">
                <input type="radio" name="payment" value="cartao" [ngModel]="paymentMethod()" (ngModelChange)="paymentMethod.set($event)" class="focus:ring-[var(--color-primary)] h-4 w-4 text-[var(--color-primary)] border-[var(--border-color)]">
                <span class="ml-2">Cartão (Crédito/Débito) na entrega</span>
              </label>
              <label class="flex items-center">
                <input type="radio" name="payment" value="dinheiro" [ngModel]="paymentMethod()" (ngModelChange)="paymentMethod.set($event)" class="focus:ring-[var(--color-primary)] h-4 w-4 text-[var(--color-primary)] border-[var(--border-color)]">
                <span class="ml-2">Dinheiro na entrega</span>
              </label>
            </div>
          </div>
        </div>

        <!-- Order Summary -->
        <div class="p-6 border-t border-[var(--border-color)]">
          <h3 class="text-lg font-semibold mb-2">Resumo do Pedido</h3>
          <div class="flex items-end gap-2 mb-4">
            <div class="flex-grow">
              <label class="block text-sm font-medium text-[var(--text-secondary)]">Cupom de Desconto</label>
              <input type="text" [ngModel]="couponCode()" (ngModelChange)="couponCode.set($event)" name="coupon" placeholder="CUPOM10" class="mt-1 block w-full border border-[var(--border-color)] rounded-md shadow-sm p-2 focus:ring-[var(--color-primary)] focus:border-[var(--color-primary)] bg-transparent uppercase">
            </div>
            <button type="button" (click)="applyCoupon()" class="bg-slate-200 text-slate-700 font-semibold py-2 px-4 rounded-md hover:bg-slate-300">Aplicar</button>
          </div>
          @if(couponMessage()) {
             <p class="text-sm mb-2" [class.text-green-600]="appliedDiscount() > 0" [class.text-red-600]="appliedDiscount() === 0">{{couponMessage()}}</p>
          }

          <div class="space-y-2 text-sm">
            <div class="flex justify-between">
              <span>Subtotal</span>
              <span>{{ dataService.cartTotal() | currency:'BRL' }}</span>
            </div>
             <div class="flex justify-between">
              <span>Taxa de Entrega</span>
              <span>{{ deliveryFee() | currency:'BRL' }}</span>
            </div>
             @if(appliedDiscount() > 0) {
              <div class="flex justify-between text-green-600 font-semibold">
                <span>Desconto</span>
                <span>- {{ appliedDiscount() | currency:'BRL' }}</span>
              </div>
            }
            <div class="flex justify-between font-bold text-base mt-2 pt-2 border-t border-dashed">
              <span>Total</span>
              <span>{{ finalTotal() | currency:'BRL' }}</span>
            </div>
          </div>
        </div>

        <!-- Footer / Actions -->
        <div class="p-6 bg-[var(--bg-page)] rounded-b-2xl mt-auto">
          <button type="submit" [disabled]="!isFormValid()" class="w-full bg-[var(--color-primary)] text-[var(--color-text-on-primary)] font-bold py-3 px-4 rounded-lg shadow-md hover:bg-[var(--color-primary-hover)] disabled:bg-slate-400 disabled:cursor-not-allowed">
            Enviar Pedido
          </button>
        </div>
      </form>
    }
  </div>
</div>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule],
})
export class CheckoutModalComponent {
  dataService = inject(DataService);
  close = output<void>();

  customerName = signal('');
  customerPhone = signal('');
  customerAddress = signal('');
  selectedNeighborhood = signal<DeliveryZone | null>(null);
  paymentMethod = signal('pix'); // Default payment method
  shouldSaveClient = signal(false);
  
  couponCode = signal('');
  couponMessage = signal('');
  appliedDiscount = signal(0);
  
  orderPlaced = signal<Order | null>(null);

  deliveryFee = computed(() => this.selectedNeighborhood()?.fee ?? 0);
  finalTotal = computed(() => {
    const total = this.dataService.cartTotal() + this.deliveryFee() - this.appliedDiscount();
    return total > 0 ? total : 0;
  });
  
  isFormValid = computed(() => {
    return (
      this.customerName().trim() !== '' &&
      this.customerPhone().trim().length >= 10 && // simple phone validation
      this.customerAddress().trim() !== '' &&
      this.selectedNeighborhood() !== null &&
      this.dataService.cart().length > 0
    );
  });

  onNeighborhoodChange(zoneId: string) {
    const zone = this.dataService.deliveryZones().find(z => z.id === zoneId) || null;
    this.selectedNeighborhood.set(zone);
  }

  onPhoneInput(phone: string) {
    this.customerPhone.set(phone);
    if (phone.length >= 10) { // arbitrary length to start searching
      const client = this.dataService.findClientByPhone(phone);
      if (client) {
        this.autofillClientData(client);
      }
    }
  }

  autofillClientData(client: Client) {
    this.customerName.set(client.name);
    this.customerAddress.set(client.address);
    const neighborhood = this.dataService.deliveryZones().find(z => z.neighborhood === client.neighborhood) || null;
    this.selectedNeighborhood.set(neighborhood);
    this.shouldSaveClient.set(true); // Assume returning client wants to keep data saved
  }

  applyCoupon() {
    const code = this.couponCode();
    if (!code) return;

    const result = this.dataService.validateAndApplyCoupon(code);
    this.appliedDiscount.set(result.discount);
    this.couponMessage.set(result.message);
  }

  handlePlaceOrder() {
    if (!this.isFormValid()) return;

    const newOrder = this.dataService.placeOnlineOrder({
      customerName: this.customerName(),
      customerPhone: this.customerPhone(),
      customerAddress: this.customerAddress(),
      paymentMethod: this.paymentMethod(),
      neighborhood: this.selectedNeighborhood()!.neighborhood,
      deliveryFee: this.deliveryFee(),
      shouldSaveClient: this.shouldSaveClient(),
      couponCode: this.appliedDiscount() > 0 ? this.couponCode() : undefined,
      discount: this.appliedDiscount()
    });
    
    this.orderPlaced.set(newOrder);
  }

  onClose() {
    // Also clear the cart if an order was successfully placed
    if (this.orderPlaced()) {
      this.dataService.clearCart();
    }
    this.close.emit();
  }
}
