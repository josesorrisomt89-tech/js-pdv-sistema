
import { ChangeDetectionStrategy, Component, output, input, inject, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DataService } from '../../services/data.service';
import { NotificationService } from '../../services/notification.service';
import { Permission } from '../../models/product.model';

type View = 'menu' | 'pos' | 'admin' | 'master_admin' | 'kitchen' | 'landing' | 'tables';

@Component({
  selector: 'Header',
  standalone: true,
  template: `<header class="bg-[var(--color-primary)] shadow-md sticky top-0 z-20">
  <div class="container mx-auto px-4 sm:px-6 lg:px-8">
    <div class="flex items-center justify-between h-20">
      <div class="flex-shrink-0">
        <h1 class="text-3xl font-bold text-[var(--color-text-on-primary)] tracking-wider">
          {{ dataService.settings().storeName }}
        </h1>
      </div>
      <div class="flex items-center">
        <nav class="hidden md:block">
          <div class="ml-10 flex items-baseline space-x-4">
            @for (item of navItems(); track item.id) {
              <button
                (click)="changeView(item.id)"
                class="relative px-3 py-2 rounded-md text-sm font-medium transition-colors text-[var(--color-text-on-primary)]"
                [class.bg-black/20]="currentView() === item.id"
                [class.opacity-70]="currentView() !== item.id"
                [class.hover:bg-black/10]="currentView() !== item.id"
                [class.hover:opacity-100]="currentView() !== item.id">
                {{ item.label }}
                @if ((item.id === 'pos' || item.id === 'admin' || item.id === 'kitchen') && notificationService.newOrderAlert()) {
                  <span class="absolute top-1 right-1 flex h-3 w-3">
                    <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-pink-400 opacity-75"></span>
                    <span class="relative inline-flex rounded-full h-3 w-3 bg-pink-500"></span>
                  </span>
                }
              </button>
            }
          </div>
        </nav>
        
        @if(dataService.currentUser(); as user) {
          <div class="ml-4 flex items-center gap-2 text-[var(--color-text-on-primary)]">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" class="w-6 h-6 opacity-80">
              <path fill-rule="evenodd" d="M18.685 19.097A9.723 9.723 0 0 0 21.75 12c0-5.385-4.365-9.75-9.75-9.75S2.25 6.615 2.25 12a9.723 9.723 0 0 0 3.065 7.097A9.716 9.716 0 0 0 12 21.75a9.716 9.716 0 0 0 6.685-2.653Zm-12.54-1.285A7.486 7.486 0 0 1 12 15a7.486 7.486 0 0 1 5.855 2.812A8.224 8.224 0 0 1 12 20.25a8.224 8.224 0 0 1-5.855-2.438ZM15.75 9a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0Z" clip-rule="evenodd" />
            </svg>
            @if (user.isMasterAdmin) {
              <button (click)="changeView('master_admin')" class="text-sm font-medium hidden sm:inline underline-offset-4 hover:underline" [class.underline]="currentView() === 'master_admin'">
                {{ user.name }} (Mestre)
              </button>
            } @else {
              <span class="text-sm font-medium hidden sm:inline">{{ user.name }}</span>
            }
            <button (click)="logout()" title="Sair" class="p-2 rounded-full opacity-70 hover:opacity-100 hover:bg-black/10 transition-colors">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-6 h-6"><path stroke-linecap="round" stroke-linejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0 0 13.5 3h-6a2.25 2.25 0 0 0-2.25 2.25v13.5A2.25 2.25 0 0 0 7.5 21h6a2.25 2.25 0 0 0 2.25-2.25V15m3 0 3-3m0 0-3-3m3 3H9" /></svg>
            </button>
          </div>
        }
        
         <!-- Mobile menu button -->
        <div class="ml-2 -mr-2 flex items-center md:hidden">
          <button (click)="isMobileMenuOpen.set(!isMobileMenuOpen())" type="button" class="inline-flex items-center justify-center p-2 rounded-md text-[var(--color-text-on-primary)] hover:bg-black/20 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-white" aria-controls="mobile-menu" [attr.aria-expanded]="isMobileMenuOpen()">
            <span class="sr-only">Abrir menu</span>
            @if (!isMobileMenuOpen()) {
              <!-- Icon when menu is closed. -->
              <svg class="block h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" aria-hidden="true">
                <path stroke-linecap="round" stroke-linejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
              </svg>
            } @else {
              <!-- Icon when menu is open. -->
              <svg class="block h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" aria-hidden="true">
                <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            }
          </button>
        </div>
      </div>
    </div>
  </div>

  <!-- Mobile menu, show/hide based on menu state. -->
  @if(isMobileMenuOpen()) {
    <div class="md:hidden" id="mobile-menu">
      <div class="px-2 pt-2 pb-3 space-y-1 sm:px-3">
         @for (item of navItems(); track item.id) {
            <button
              (click)="changeView(item.id)"
              class="w-full text-left relative block px-3 py-2 rounded-md text-base font-medium transition-colors text-[var(--color-text-on-primary)]"
              [class.bg-black/20]="currentView() === item.id"
              [class.hover:bg-black/10]="currentView() !== item.id">
              {{ item.label }}
              @if ((item.id === 'pos' || item.id === 'admin' || item.id === 'kitchen') && notificationService.newOrderAlert()) {
                <span class="absolute top-3 right-3 flex h-3 w-3">
                  <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-pink-400 opacity-75"></span>
                  <span class="relative inline-flex rounded-full h-3 w-3 bg-pink-500"></span>
                </span>
              }
            </button>
          }
      </div>
    </div>
  }
</header>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule],
  host: {
    'class': 'print:hidden'
  }
})
export class HeaderComponent {
  dataService = inject(DataService);
  notificationService = inject(NotificationService);

  viewChange = output<View>();
  currentView = input.required<string>();
  isMobileMenuOpen = signal(false);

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

  navItems = computed(() => {
    const user = this.dataService.currentUser();
    if (!user) return [];

    const items = [{ id: 'menu', label: 'Cardápio Digital' }];
    if (this.canAccessPos()) items.push({ id: 'pos', label: 'PDV Local' });
    if (this.canAccessTables()) items.push({ id: 'tables', label: 'Mesas' });
    if (this.canAccessKitchen()) items.push({ id: 'kitchen', label: 'Cozinha' });
    if (this.canAccessAdmin()) items.push({ id: 'admin', label: 'Admin' });

    return items;
  });

  changeView(view: View) {
    this.viewChange.emit(view);
    this.isMobileMenuOpen.set(false);
  }

  logout() {
    this.dataService.logout();
    this.viewChange.emit('landing');
  }
}