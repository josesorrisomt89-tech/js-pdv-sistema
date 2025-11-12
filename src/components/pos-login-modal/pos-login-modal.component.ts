import { ChangeDetectionStrategy, Component, output, signal, inject, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DataService } from '../../services/data.service';
import { Permission } from '../../models/product.model';

type View = 'menu' | 'pos' | 'admin' | 'kitchen' | 'tables';
type LoginStep = 'pin' | 'destination';

@Component({
  selector: 'PosLoginModal',
  standalone: true,
  template: `<div class="fixed inset-0 bg-black bg-opacity-70 z-50 flex items-center justify-center p-4" (click)="closeModal()">
  <div class="bg-[var(--bg-card)] rounded-2xl shadow-2xl w-full max-w-sm" (click)="$event.stopPropagation()">
    @switch (step()) {
      @case ('pin') {
        <form (ngSubmit)="checkPassword()">
          <div class="p-6 text-center">
            <h2 class="text-2xl font-bold text-[var(--text-primary)]">Acesso Restrito</h2>
            <p class="text-[var(--text-secondary)] mt-2">Digite sua senha para continuar</p>
          </div>

          <div class="px-6 py-8">
            <label for="password-input" class="sr-only">Senha</label>
            <input 
              id="password-input"
              type="password"
              name="password"
              [ngModel]="password()" 
              (ngModelChange)="password.set($event)"
              (input)="onInput()"
              autocomplete="current-password"
              autofocus
              class="w-full text-left text-lg bg-[var(--bg-page)] text-[var(--text-primary)] border-2 rounded-lg p-3 focus:border-[var(--color-primary)] focus:ring-[var(--color-primary)] transition"
              [class.border-red-500]="error()"
              [class.border-[var(--border-color)]]="!error()"
              placeholder="Digite sua senha"
            >
            @if (error()) {
              <p class="text-red-500 text-center text-sm mt-2">{{ error() }}</p>
            }
          </div>

          <div class="p-6 bg-[var(--bg-page)] rounded-b-2xl">
            <button type="submit" class="w-full bg-[var(--color-primary)] text-[var(--color-text-on-primary)] font-bold py-3 px-8 rounded-lg shadow-md hover:bg-[var(--color-primary-hover)] transition-all duration-300 transform hover:scale-105 disabled:bg-slate-400 disabled:cursor-not-allowed">
              Entrar
            </button>
          </div>
        </form>
      }
      @case ('destination') {
        <div class="p-8 text-center">
          <div class="flex justify-center items-center h-16 w-16 bg-green-100 rounded-full mx-auto mb-4">
            <svg class="h-10 w-10 text-green-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
          </div>
          <h2 class="text-2xl font-bold text-[var(--text-primary)]">Login bem-sucedido!</h2>
          <p class="text-[var(--text-secondary)] mt-2 mb-6">Para qual módulo você deseja ir?</p>
          
          <div class="space-y-3">
            @if(canAccessPos()) {
              <button (click)="selectDestination('pos')" class="w-full bg-slate-600 text-white font-bold py-3 px-4 rounded-lg shadow-md hover:bg-slate-700 transition-colors">
                Acessar PDV Local
              </button>
            }
            @if(canAccessKitchen()) {
              <button (click)="selectDestination('kitchen')" class="w-full bg-amber-600 text-white font-bold py-3 px-4 rounded-lg shadow-md hover:bg-amber-700 transition-colors">
                Acessar Cozinha
              </button>
            }
            @if(canAccessAdmin()) {
              <button (click)="selectDestination('admin')" class="w-full bg-slate-800 text-white font-bold py-3 px-4 rounded-lg shadow-md hover:bg-slate-900">
                Acessar Painel Admin
              </button>
            }
          </div>
        </div>
      }
    }
  </div>
</div>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule],
})
export class PosLoginModalComponent {
  dataService = inject(DataService);
  
  loginSuccess = output<void>();
  close = output<void>();
  navigateTo = output<View>();

  password = signal('');
  error = signal('');
  step = signal<LoginStep>('pin');
  
  canAccessPos = computed(() => {
    const user = this.dataService.currentUser();
    if (!user) return false;
    return user.isAdmin || user.permissions.includes('access_pos');
  });

  canAccessTables = computed(() => {
    const user = this.dataService.currentUser();
    if (!user) return false;
    return user.isAdmin || user.permissions.includes('access_tables');
  });

  canAccessKitchen = computed(() => {
    const user = this.dataService.currentUser();
    if (!user) return false;
    return user.isAdmin || user.permissions.includes('access_kitchen');
  });

  canAccessAdmin = computed(() => {
    const user = this.dataService.currentUser();
    if (!user) return false;
    if (user.isAdmin) return true;
    const adminPermissions: Permission[] = ['access_orders', 'access_cash_register', 'access_finance', 'access_products', 'access_modifiers', 'access_categories', 'access_delivery', 'access_settings'];
    return user.permissions.some(p => adminPermissions.includes(p));
  });

  checkPassword() {
    if (this.dataService.login(this.password())) {
      this.loginSuccess.emit();
      this.step.set('destination');
      this.error.set('');
      const user = this.dataService.currentUser();
      if(user?.isMasterAdmin) {
        this.selectDestination('admin'); // Master admin goes to a different screen handled by app component
      }
    } else {
      this.error.set('Senha incorreta. Tente novamente.');
      this.password.set('');
    }
  }
  
  selectDestination(view: View) {
    this.navigateTo.emit(view);
  }

  closeModal() {
    this.password.set('');
    this.error.set('');
    this.step.set('pin');
    this.close.emit();
  }
  
  onInput() {
    if (this.error()) {
      this.error.set('');
    }
  }
}
