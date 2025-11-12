import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DataService } from '../../services/data.service';
import { Payment } from '../../models/product.model';

export interface OrderPaymentData {
  orderId?: string;
  total: number;
  customerName: string;
  allowFiado?: boolean;
}

export interface PaymentSuccessData {
  payments: Payment[];
  changeGiven: number;
  isFiado: boolean;
  fiadoDetails?: {
    cpf: string;
    dueDate: string;
  };
}

type PaymentMethod = 'dinheiro' | 'pix' | 'credito' | 'debito' | 'fiado';

@Component({
  selector: 'PaymentModal',
  standalone: true,
  template: `<div class="fixed inset-0 bg-black bg-opacity-60 z-50 flex items-center justify-center p-4" (click)="close.emit()">
  <div class="bg-[var(--bg-card)] rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] flex flex-col" (click)="$event.stopPropagation()">
    <!-- Header -->
    <div class="flex justify-between items-center p-6 border-b border-[var(--border-color)]">
      <h2 class="text-2xl font-bold text-[var(--text-primary)]">Finalizar Pagamento</h2>
      <button (click)="close.emit()" class="text-slate-400 hover:text-slate-600">
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-8 h-8"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18 18 6M6 6l12 12" /></svg>
      </button>
    </div>

    <!-- Body -->
    <div class="p-6 overflow-y-auto space-y-6">
      <!-- Totals Summary -->
      <div class="grid grid-cols-3 gap-4 text-center">
        <div>
          <p class="text-sm text-[var(--text-secondary)]">Total a Pagar</p>
          <p class="text-2xl font-bold text-[var(--text-primary)]">R$ {{ orderData().total.toFixed(2) }}</p>
        </div>
         <div>
          <p class="text-sm text-[var(--text-secondary)]">Total Pago</p>
          <p class="text-2xl font-bold text-blue-600">R$ {{ totalPaid().toFixed(2) }}</p>
        </div>
        <div>
          <p class="text-sm text-[var(--text-secondary)]">Restante</p>
          <p class="text-2xl font-bold" [class.text-red-600]="amountRemaining() > 0" [class.text-green-600]="amountRemaining() <= 0">R$ {{ amountRemaining().toFixed(2) }}</p>
        </div>
      </div>

      <!-- Payment Methods -->
      <div>
        <h3 class="text-lg font-semibold text-[var(--text-primary)] mb-3">Formas de Pagamento</h3>
        <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
          <button (click)="addPayment('dinheiro')" class="p-2 border rounded-lg text-sm text-center transition-colors hover:bg-[var(--bg-page)]">Dinheiro</button>
          <button (click)="addPayment('pix')" class="p-2 border rounded-lg text-sm text-center transition-colors hover:bg-[var(--bg-page)]">Pix</button>
          <button (click)="addPayment('debito')" class="p-2 border rounded-lg text-sm text-center transition-colors hover:bg-[var(--bg-page)]">Débito</button>
          <button (click)="addPayment('credito')" class="p-2 border rounded-lg text-sm text-center transition-colors hover:bg-[var(--bg-page)]">Crédito</button>
          @if(orderData().allowFiado) {
            <button (click)="addPayment('fiado')" class="p-2 border rounded-lg text-sm text-center transition-colors hover:bg-[var(--bg-page)]">Fiado</button>
          }
        </div>
      </div>

      <!-- Added Payments List -->
      <div class="space-y-3">
        @for(payment of payments(); track $index) {
          <div class="bg-[var(--bg-page)] p-3 rounded-lg">
            <div class="flex items-center gap-4">
              <span class="font-semibold capitalize flex-shrink-0 w-20">{{ payment.method }}</span>
              <div class="flex-grow">
                <label class="text-xs text-[var(--text-secondary)]">Valor a registrar</label>
                <input type="number" step="0.01" [disabled]="payment.method === 'fiado'" [value]="payment.amount" (change)="updatePaymentAmount($index, $event)" (focus)="autofillAmount($index)" placeholder="0.00" class="w-full p-2 border border-[var(--border-color)] rounded-md bg-transparent text-lg font-semibold disabled:bg-slate-200">
              </div>
              <button (click)="removePayment($index)" class="text-red-500 hover:text-red-700 p-2"><svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg></button>
            </div>
            @if (payment.method === 'dinheiro') {
              <div class="mt-2 pl-24">
                <label class="text-xs text-[var(--text-secondary)]">Valor recebido (para troco)</label>
                <input type="number" step="0.01" [ngModel]="cashTendered()" (ngModelChange)="cashTendered.set($event)" placeholder="0.00" class="w-full p-2 border border-[var(--border-color)] rounded-md bg-transparent">
                @if(change() > 0) {
                  <p class="mt-2 text-lg font-bold text-green-600">Troco: R$ {{ change().toFixed(2) }}</p>
                }
              </div>
            }
          </div>
        }
      </div>

      <!-- Fiado Details -->
      @if(isFiadoSelected()) {
        <div class="bg-amber-50 p-4 rounded-lg border border-amber-200 space-y-3">
            <h4 class="text-md font-semibold text-amber-800">Dados para o Fiado</h4>
            <div>
              <label class="block text-sm font-medium">CPF do Cliente</label>
              <input type="text" [(ngModel)]="customerCpf" placeholder="000.000.000-00" class="mt-1 block w-full p-2 border rounded-md bg-transparent border-[var(--border-color)]">
            </div>
            <div>
              <label class="block text-sm font-medium">Data de Vencimento</label>
              <input type="date" [(ngModel)]="paymentDueDate" class="mt-1 block w-full p-2 border rounded-md bg-transparent border-[var(--border-color)]">
            </div>
        </div>
      }

    </div>

    <!-- Footer -->
    <div class="p-6 border-t border-[var(--border-color)] mt-auto bg-[var(--bg-page)] rounded-b-2xl">
       <button (click)="finalize()" [disabled]="!canFinalize()" class="w-full bg-green-500 text-white font-bold py-4 px-8 rounded-lg shadow-md hover:bg-green-600 transition-all transform hover:scale-105 disabled:bg-slate-400 disabled:cursor-not-allowed">
          Finalizar Pedido (R$ {{ totalPaid().toFixed(2) }})
       </button>
    </div>
  </div>
</div>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule],
})
export class PaymentModalComponent {
  dataService = inject(DataService);

  orderData = input.required<OrderPaymentData>();
  close = output<void>();
  paymentSuccess = output<PaymentSuccessData>();

  payments = signal<Payment[]>([]);
  cashTendered = signal<number | null>(null);
  
  // Fiado Details
  customerCpf = signal('');
  paymentDueDate = signal('');

  totalPaid = computed(() => this.payments().reduce((sum, p) => sum + p.amount, 0));
  amountRemaining = computed(() => this.orderData().total - this.totalPaid());
  
  change = computed(() => {
    const cashPayment = this.payments().find(p => p.method === 'dinheiro');
    if (!cashPayment || this.cashTendered() === null || this.cashTendered()! < cashPayment.amount) {
      return 0;
    }
    const change = this.cashTendered()! - cashPayment.amount;
    return change > 0 ? change : 0;
  });

  isFiadoSelected = computed(() => this.payments().some(p => p.method === 'fiado'));

  isFiadoFormValid = computed(() => {
    if (!this.isFiadoSelected()) return true;
    return this.customerCpf().trim().length > 10 && this.paymentDueDate() !== '';
  });

  canFinalize = computed(() => this.amountRemaining() <= 0.001 && this.isFiadoFormValid());

  addPayment(method: PaymentMethod) {
    // Prevent adding multiple fiado or dinheiro payments
    if ((method === 'fiado' || method === 'dinheiro') && this.payments().some(p => p.method === method)) {
      return;
    }
    
    // Fiado covers the full remaining amount
    const amount = method === 'fiado' ? this.amountRemaining() : 0;
    
    this.payments.update(p => [...p, { method, amount }]);
  }

  removePayment(index: number) {
    const paymentToRemove = this.payments()[index];
    if (paymentToRemove.method === 'dinheiro') {
      this.cashTendered.set(null);
    }
    this.payments.update(p => p.filter((_, i) => i !== index));
  }

  updatePaymentAmount(index: number, event: Event) {
    const value = (event.target as HTMLInputElement).valueAsNumber;
    this.payments.update(p => {
      p[index].amount = isNaN(value) ? 0 : value;
      return [...p];
    });
  }

  autofillAmount(index: number) {
    const payment = this.payments()[index];
    // Only autofill if amount is 0
    if (payment && payment.amount === 0 && this.amountRemaining() > 0) {
       this.payments.update(p => {
        // We add the current amount back because amountRemaining is calculated from the total paid
        const fillAmount = this.amountRemaining() + p[index].amount;
        p[index].amount = fillAmount > 0 ? fillAmount : 0;
        return [...p];
      });
    }
  }

  finalize() {
    if (!this.canFinalize()) return;
    
    const successData: PaymentSuccessData = {
      payments: this.payments(),
      changeGiven: this.change(),
      isFiado: this.isFiadoSelected(),
      fiadoDetails: this.isFiadoSelected() ? {
        cpf: this.customerCpf(),
        dueDate: this.paymentDueDate()
      } : undefined
    };

    this.paymentSuccess.emit(successData);
  }
}
