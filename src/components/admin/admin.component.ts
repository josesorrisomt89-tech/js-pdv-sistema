import { ChangeDetectionStrategy, Component, computed, inject, signal, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DataService } from '../../services/data.service';
import { NotificationService } from '../../services/notification.service';
// FIX: Add Client and Coupon models to imports.
import { Product, Category, Modifier, ModifierCategory, Order, OrderStatus, AppSettings, DeliveryZone, Expense, AccountPayable, User, Permission, PaymentStatus, Table, Client, Coupon, CartTopping } from '../../models/product.model';
import { v4 as uuidv4 } from 'uuid';

// FIX: Add 'clients' to AdminView type.
type AdminView = 'orders' | 'cash_register' | 'finance' | 'products' | 'modifiers' | 'categories' | 'delivery' | 'settings' | 'tables' | 'clients' | 'backup';
// FIX: Add 'client' and 'coupon' to ModalType.
type ModalType = 'none' | 'product' | 'category' | 'modifier_group' | 'modifier' | 'delivery_zone' | 'user' | 'expense' | 'payable' | 'open_cash_register' | 'close_cash_register' | 'view_order' | 'table' | 'client' | 'coupon';
type FinanceTab = 'expenses' | 'payable' | 'receivable';
type SettingsTab = 'store' | 'menu' | 'operational' | 'appearance';
// FIX: Add ClientTab type.
type ClientTab = 'list' | 'loyalty';


@Component({
  selector: 'Admin',
  standalone: true,
  template: `<div class="flex h-full bg-[var(--bg-page)] text-[var(--text-primary)] relative">
  <!-- Mobile Sidebar Overlay -->
  @if (isSidebarOpen()) {
    <div class="fixed inset-0 bg-black/50 z-30 lg:hidden" (click)="isSidebarOpen.set(false)"></div>
  }

  <!-- Sidebar -->
  <aside class="w-64 bg-[var(--bg-card)] flex flex-col flex-shrink-0 border-r border-[var(--border-color)] shadow-md transition-transform transform fixed lg:static h-full z-40 -translate-x-full lg:translate-x-0" [class.translate-x-0]="isSidebarOpen()">
    <div class="p-4 border-b border-[var(--border-color)]">
      <h2 class="text-xl font-bold">Painel Admin</h2>
      <p class="text-sm text-[var(--text-secondary)]">{{ dataService.settings().storeName }}</p>
    </div>
    <nav class="flex-1 p-2 space-y-1 overflow-y-auto">
      @for (item of sidebarNavItems(); track item.id) {
        <button 
          (click)="changeAdminView(item.id)"
          class="w-full text-left px-4 py-2.5 rounded-md transition-colors duration-200 flex items-center text-sm font-medium"
          [class.bg-[var(--color-primary)]]="activeAdminView() === item.id"
          [class.text-[var(--color-text-on-primary)]]="activeAdminView() === item.id"
          [class.hover:bg-[var(--bg-page)]]="activeAdminView() !== item.id"
          [class.text-[var(--text-secondary)]]="activeAdminView() !== item.id">
          <span class="mr-3 text-lg">{{ item.icon }}</span>
          {{ item.label }}
           @if (item.id === 'orders' && pendingOrders().length > 0) {
              <span class="ml-auto bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center animate-pulse">
                {{ pendingOrders().length }}
              </span>
            }
        </button>
      }
    </nav>
  </aside>

  <!-- Main Content -->
  <main class="flex-1 p-4 md:p-6 overflow-y-auto">
    <!-- Mobile Header -->
    <div class="lg:hidden flex justify-between items-center mb-4">
      <h1 class="text-xl font-bold">
         @for(item of sidebarNavItems(); track item.id) {
           @if(item.id === activeAdminView()) {
             {{ item.label }}
           }
         }
      </h1>
      <button (click)="isSidebarOpen.set(true)" class="p-2 -mr-2 text-[var(--text-primary)]">
         <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-6 h-6">
          <path stroke-linecap="round" stroke-linejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
        </svg>
      </button>
    </div>

    @switch (activeAdminView()) {
      @case ('orders') {
        <h1 class="text-3xl font-bold mb-6 hidden lg:block">Pedidos Online</h1>
        <div class="grid grid-cols-1 xl:grid-cols-5 gap-4">
          <!-- Pending -->
          <div class="bg-[var(--bg-card)] rounded-lg shadow p-3"><h3 class="font-bold p-2">Pendentes ({{pendingOrders().length}})</h3>
            <div class="space-y-2 h-[75vh] overflow-y-auto p-1">
              @for(order of pendingOrders(); track order.id) {
                <div class="bg-yellow-100/60 p-3 rounded-md border border-yellow-300 text-yellow-900">
                  <p class="font-bold">{{order.customerName}}</p><p class="text-sm font-mono">#{{order.id.slice(-6)}}</p>
                  <p class="font-semibold my-1">R$ {{order.total.toFixed(2)}}</p>
                  <div class="flex gap-2 mt-2">
                    <button (click)="acceptOrder(order)" class="bg-green-500 text-white px-2 py-1 text-xs rounded hover:bg-green-600">Aceitar</button>
                    <button (click)="cancelOrder(order)" class="bg-red-500 text-white px-2 py-1 text-xs rounded hover:bg-red-600">Cancelar</button>
                    <button (click)="viewOrder(order)" class="bg-slate-500 text-white px-2 py-1 text-xs rounded hover:bg-slate-600">Ver</button>
                  </div>
                </div>
              }
            </div>
          </div>
          <!-- Confirmed -->
          <div class="bg-[var(--bg-card)] rounded-lg shadow p-3"><h3 class="font-bold p-2">Confirmados</h3>
             <div class="space-y-2 h-[75vh] overflow-y-auto p-1">
              @for(order of confirmedOrders(); track order.id) {
                <div class="bg-blue-100/60 p-3 rounded-md border border-blue-300 text-blue-900">
                  <p class="font-bold">{{order.customerName}}</p><p class="text-sm font-mono">#{{order.id.slice(-6)}}</p>
                </div>
              }
            </div>
          </div>
          <!-- Preparing -->
          <div class="bg-[var(--bg-card)] rounded-lg shadow p-3"><h3 class="font-bold p-2">Em Preparo</h3>
            <div class="space-y-2 h-[75vh] overflow-y-auto p-1">
              @for(order of preparingOrders(); track order.id) {
                <div class="bg-purple-100/60 p-3 rounded-md border border-purple-300 text-purple-900">
                  <p class="font-bold">{{order.customerName}}</p><p class="text-sm font-mono">#{{order.id.slice(-6)}}</p>
                </div>
              }
            </div>
          </div>
          <!-- Awaiting Delivery -->
          <div class="bg-[var(--bg-card)] rounded-lg shadow p-3"><h3 class="font-bold p-2">Pronto P/ Entrega</h3>
            <div class="space-y-2 h-[75vh] overflow-y-auto p-1">
              @for(order of awaitingDeliveryOrders(); track order.id) {
                <div class="bg-orange-100/60 p-3 rounded-md border border-orange-300 text-orange-900">
                  <p class="font-bold">{{order.customerName}}</p><p class="text-sm font-mono">#{{order.id.slice(-6)}}</p>
                  <button (click)="sendForDelivery(order)" class="bg-cyan-500 text-white px-2 py-1 text-xs rounded hover:bg-cyan-600 mt-2">Chamar Entregador</button>
                </div>
              }
            </div>
          </div>
          <!-- Out for Delivery -->
          <div class="bg-[var(--bg-card)] rounded-lg shadow p-3"><h3 class="font-bold p-2">Saiu para Entrega</h3>
            <div class="space-y-2 h-[75vh] overflow-y-auto p-1">
              @for(order of outForDeliveryOrders(); track order.id) {
                <div class="bg-teal-100/60 p-3 rounded-md border border-teal-300 text-teal-900">
                  <p class="font-bold">{{order.customerName}}</p><p class="text-sm font-mono">#{{order.id.slice(-6)}}</p>
                  <button (click)="markAsDelivered(order)" class="bg-green-500 text-white px-2 py-1 text-xs rounded hover:bg-green-600 mt-2">Marcar como Entregue</button>
                </div>
              }
            </div>
          </div>
        </div>
      }
      @case ('cash_register') {
        <h1 class="text-3xl font-bold mb-6 hidden lg:block">Caixa Diário</h1>
        @if(dataService.activeCashRegister(); as register) {
            <div class="bg-[var(--bg-card)] p-6 rounded-lg shadow-md">
                <div class="flex justify-between items-center mb-6">
                  <div>
                    <h2 class="text-2xl font-bold text-green-600">Caixa Aberto</h2>
                    <p class="text-[var(--text-secondary)]">Aberto em: {{ register.openingTime | date:'dd/MM/yyyy HH:mm' }}</p>
                  </div>
                  <button (click)="openModal('close_cash_register')" class="bg-red-500 text-white font-bold py-2 px-4 rounded-lg hover:bg-red-600">Fechar Caixa</button>
                </div>
                
                <div class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                  <div class="bg-[var(--bg-page)] p-4 rounded-lg"><p class="text-sm text-[var(--text-secondary)]">Saldo Inicial</p><p class="text-xl font-bold">R$ {{ register.startingBalance.toFixed(2) }}</p></div>
                  <div class="bg-[var(--bg-page)] p-4 rounded-lg"><p class="text-sm text-[var(--text-secondary)]">Receita do Dia</p><p class="text-xl font-bold text-green-600">R$ 0.00</p></div>
                  <div class="bg-[var(--bg-page)] p-4 rounded-lg"><p class="text-sm text-[var(--text-secondary)]">Pagamentos</p><p class="text-xl font-bold">R$ 0.00</p></div>
                  <div class="bg-[var(--bg-page)] p-4 rounded-lg"><p class="text-sm text-[var(--text-secondary)]">Total em Caixa</p><p class="text-xl font-bold">R$ 0.00</p></div>
                </div>

                <h3 class="text-xl font-semibold mb-4">Vendas do Dia</h3>
                <div class="h-96 overflow-y-auto border border-[var(--border-color)] rounded-lg">
                  <table class="w-full text-sm text-left">
                    <thead class="bg-[var(--bg-page)] sticky top-0"><tr><th class="p-3">ID</th><th>Tipo</th><th>Total</th><th>Pagamento</th><th>Status Pag.</th></tr></thead>
                    <tbody>
                        @for(order of dataService.orders(); track order.id) {
                            @if(order.timestamp >= register.openingTime) {
                                <tr class="border-b border-[var(--border-color)] last:border-0">
                                    <td class="p-3 font-mono">{{order.id.slice(-6)}}</td>
                                    <td>{{order.isOnlineOrder ? 'Online' : 'PDV'}}</td>
                                    <td class="font-semibold">R$ {{order.total.toFixed(2)}}</td>
                                    <td class="capitalize">{{order.paymentMethod}}</td>
                                    <td>
                                        @if(order.paymentStatus === 'pending' && order.isOnlineOrder) {
                                            <select [ngModel]="order.paymentStatus" (ngModelChange)="dataService.updateOrderPaymentStatus(order.id, $event)" class="text-xs p-1 rounded border border-[var(--border-color)] bg-transparent">
                                                @for(status of paymentStatuses; track status.key) { <option [value]="status.key">{{ status.text }}</option> }
                                            </select>
                                        } @else {
                                            <span class="px-2 py-1 text-xs rounded-full" [class.bg-green-100]="order.paymentStatus === 'paid'" [class.text-green-800]="order.paymentStatus === 'paid'" [class.bg-red-100]="order.paymentStatus !== 'paid'" [class.text-red-800]="order.paymentStatus !== 'paid'">{{ getPaymentStatusText(order.paymentStatus) }}</span>
                                        }
                                    </td>
                                </tr>
                            }
                        }
                    </tbody>
                  </table>
                </div>
            </div>
        } @else {
            <div class="text-center bg-[var(--bg-card)] p-12 rounded-lg shadow-md">
                <h2 class="text-2xl font-bold mb-4">Caixa Fechado</h2>
                <p class="text-[var(--text-secondary)] mb-6">Abra o caixa para começar a registrar as vendas do dia.</p>
                <button (click)="openCashRegisterModal()" class="bg-[var(--color-primary)] text-[var(--color-text-on-primary)] font-bold py-3 px-6 rounded-lg hover:bg-[var(--color-primary-hover)]">Abrir Caixa</button>
            </div>
        }
      }
       @case ('clients') {
        <h1 class="text-3xl font-bold mb-6 hidden lg:block">Clientes</h1>
        <div class="bg-[var(--bg-card)] p-6 rounded-lg shadow">
           <div class="border-b border-[var(--border-color)] mb-4">
              <nav class="flex -mb-px space-x-6">
                <button (click)="activeClientTab.set('list')" [class.border-[var(--color-primary)]]="activeClientTab() === 'list'" [class.text-[var(--color-primary)]]="activeClientTab() === 'list'" class="py-3 px-1 border-b-2 font-medium text-sm border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]">Lista de Clientes</button>
                <button (click)="activeClientTab.set('loyalty')" [class.border-[var(--color-primary)]]="activeClientTab() === 'loyalty'" [class.text-[var(--color-primary)]]="activeClientTab() === 'loyalty'" class="py-3 px-1 border-b-2 font-medium text-sm border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]">Relatório de Fidelidade</button>
              </nav>
            </div>
            
            @switch (activeClientTab()) {
              @case ('list') {
                <div class="flex justify-between items-center mb-4"><h3 class="text-xl font-semibold">Todos os Clientes</h3><button (click)="startNew('client')" class="bg-blue-500 text-white text-sm font-bold py-2 px-4 rounded-lg hover:bg-blue-600">+ Adicionar</button></div>
                 <div class="h-[65vh] overflow-y-auto border border-[var(--border-color)] rounded-lg">
                  <table class="w-full text-sm text-left">
                    <thead class="bg-[var(--bg-page)] sticky top-0"><tr><th class="p-3">Nome</th><th>Telefone</th><th>Endereço</th><th>Ações</th></tr></thead>
                    <tbody>
                        @for(client of dataService.clients(); track client.id) {
                            <tr class="border-b border-[var(--border-color)] last:border-0">
                                <td class="p-3 font-semibold">{{client.name}}</td>
                                <td>{{client.phone}}</td>
                                <td>{{client.address}}, {{client.neighborhood}}</td>
                                <td class="space-x-2"><button (click)="editItem(client, 'client')" class="text-blue-600 hover:underline">Editar</button><button (click)="confirmDelete(client.id, 'client')" class="text-red-600 hover:underline">Excluir</button></td>
                            </tr>
                        } @empty {
                           <tr><td colspan="4" class="text-center p-8 text-[var(--text-secondary)]">Nenhum cliente cadastrado.</td></tr>
                        }
                    </tbody>
                  </table>
                </div>
              }
              @case ('loyalty') {
                 <div class="flex justify-between items-center mb-4">
                    <h3 class="text-xl font-semibold">Ranking de Clientes</h3>
                    <select [(ngModel)]="loyaltyPeriod" name="loyaltyPeriod" class="p-2 border rounded bg-transparent border-[var(--border-color)]">
                      <option [ngValue]="7">Últimos 7 dias</option>
                      <option [ngValue]="30">Últimos 30 dias</option>
                      <option [ngValue]="90">Últimos 90 dias</option>
                      <option [ngValue]="0">Desde o início</option>
                    </select>
                 </div>
                 <div class="h-[65vh] overflow-y-auto border border-[var(--border-color)] rounded-lg">
                  <table class="w-full text-sm text-left">
                    <thead class="bg-[var(--bg-page)] sticky top-0"><tr><th class="p-3">#</th><th>Cliente</th><th>Pedidos</th><th>Total Gasto</th><th>Ações</th></tr></thead>
                    <tbody>
                        @for(stat of rankedClients(); track stat.client.id; let i = $index) {
                            <tr class="border-b border-[var(--border-color)] last:border-0">
                                <td class="p-3 font-bold">{{i + 1}}</td>
                                <td class="font-semibold">{{stat.client.name}}</td>
                                <td>{{stat.orderCount}}</td>
                                <td class="font-semibold">R$ {{stat.totalSpent.toFixed(2)}}</td>
                                <td><button (click)="openCouponModal(stat.client)" class="bg-green-500 text-white text-xs py-1 px-2 rounded hover:bg-green-600">Gerar Cupom</button></td>
                            </tr>
                        } @empty {
                           <tr><td colspan="5" class="text-center p-8 text-[var(--text-secondary)]">Nenhum pedido encontrado para este período.</td></tr>
                        }
                    </tbody>
                  </table>
                </div>
              }
            }
        </div>
      }
      @case ('finance') {
        <h1 class="text-3xl font-bold mb-6 hidden lg:block">Financeiro</h1>
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <div class="bg-[var(--bg-card)] p-4 rounded-lg shadow"><p class="text-sm text-[var(--text-secondary)]">Receita Bruta</p><p class="text-2xl font-bold text-green-600">R$ 0.00</p></div>
            <div class="bg-[var(--bg-card)] p-4 rounded-lg shadow"><p class="text-sm text-[var(--text-secondary)]">Custo Total</p><p class="text-2xl font-bold text-orange-600">R$ 0.00</p></div>
            <div class="bg-[var(--bg-card)] p-4 rounded-lg shadow"><p class="text-sm text-[var(--text-secondary)]">Despesas</p><p class="text-2xl font-bold text-red-600">R$ 0.00</p></div>
            <div class="bg-[var(--bg-card)] p-4 rounded-lg shadow"><p class="text-sm text-[var(--text-secondary)]">Lucro Líquido</p><p class="text-2xl font-bold text-blue-600">R$ 0.00</p></div>
        </div>

        <div class="bg-[var(--bg-card)] p-6 rounded-lg shadow">
           <div class="border-b border-[var(--border-color)] mb-4">
              <nav class="flex -mb-px space-x-6">
                <button (click)="activeFinanceTab.set('expenses')" [class.border-[var(--color-primary)]]="activeFinanceTab() === 'expenses'" [class.text-[var(--color-primary)]]="activeFinanceTab() === 'expenses'" class="py-3 px-1 border-b-2 font-medium text-sm border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]">Despesas</button>
                <button (click)="activeFinanceTab.set('payable')" [class.border-[var(--color-primary)]]="activeFinanceTab() === 'payable'" [class.text-[var(--color-primary)]]="activeFinanceTab() === 'payable'" class="py-3 px-1 border-b-2 font-medium text-sm border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]">Contas a Pagar</button>
                <button (click)="activeFinanceTab.set('receivable')" [class.border-[var(--color-primary)]]="activeFinanceTab() === 'receivable'" [class.text-[var(--color-primary)]]="activeFinanceTab() === 'receivable'" class="py-3 px-1 border-b-2 font-medium text-sm border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]">Contas a Receber</button>
              </nav>
            </div>
            
            @switch (activeFinanceTab()) {
              @case ('expenses') {
                <div class="flex justify-between items-center mb-4"><h3 class="text-xl font-semibold">Despesas</h3><button (click)="startNew('expense')" class="bg-blue-500 text-white text-sm font-bold py-2 px-4 rounded-lg hover:bg-blue-600">+ Adicionar</button></div>
                 <div class="h-96 overflow-y-auto border border-[var(--border-color)] rounded-lg">
                  <table class="w-full text-sm text-left">
                    <thead class="bg-[var(--bg-page)] sticky top-0"><tr><th class="p-3">Data</th><th>Descrição</th><th>Valor</th><th>Ações</th></tr></thead>
                    <tbody>
                        @for(item of dataService.expenses(); track item.id) {
                            <tr class="border-b border-[var(--border-color)] last:border-0">
                                <td class="p-3">{{item.date | date:'dd/MM/yy'}}</td><td>{{item.description}}</td><td class="font-semibold text-red-600">R$ {{item.amount.toFixed(2)}}</td>
                                <td class="space-x-2"><button (click)="editItem(item, 'expense')" class="text-blue-600 hover:underline">Editar</button><button (click)="confirmDelete(item.id, 'expense')" class="text-red-600 hover:underline">Excluir</button></td>
                            </tr>
                        }
                    </tbody>
                  </table>
                </div>
              }
              @case ('payable') {
                 <div class="flex justify-between items-center mb-4"><h3 class="text-xl font-semibold">Contas a Pagar</h3><button (click)="startNew('payable')" class="bg-blue-500 text-white text-sm font-bold py-2 px-4 rounded-lg hover:bg-blue-600">+ Adicionar</button></div>
                 <div class="h-96 overflow-y-auto border border-[var(--border-color)] rounded-lg">
                  <table class="w-full text-sm text-left">
                    <thead class="bg-[var(--bg-page)] sticky top-0"><tr><th class="p-3">Vencimento</th><th>Descrição</th><th>Valor</th><th>Status</th><th>Ações</th></tr></thead>
                    <tbody>
                        @for(item of dataService.accountsPayable(); track item.id) {
                            <tr class="border-b border-[var(--border-color)] last:border-0">
                                <td class="p-3">{{item.dueDate | date:'dd/MM/yy'}}</td><td>{{item.description}}</td><td class="font-semibold">R$ {{item.amount.toFixed(2)}}</td>
                                <td><button (click)="togglePayableStatus(item)" class="px-2 py-0.5 text-xs rounded-full" [class.bg-green-100]="item.isPaid" [class.text-green-800]="item.isPaid" [class.bg-red-100]="!item.isPaid" [class.text-red-800]="!item.isPaid">{{item.isPaid ? 'Pago' : 'Pendente'}}</button></td>
                                <td class="space-x-2"><button (click)="editItem(item, 'payable')" class="text-blue-600 hover:underline">Editar</button><button (click)="confirmDelete(item.id, 'payable')" class="text-red-600 hover:underline">Excluir</button></td>
                            </tr>
                        }
                    </tbody>
                  </table>
                </div>
              }
              @case ('receivable') {
                 <div class="flex justify-between items-center mb-4"><h3 class="text-xl font-semibold">Contas a Receber (Fiado)</h3></div>
                 <div class="h-96 overflow-y-auto border border-[var(--border-color)] rounded-lg">
                  <table class="w-full text-sm text-left">
                    <thead class="bg-[var(--bg-page)] sticky top-0"><tr><th class="p-3">Data</th><th>Cliente</th><th>Valor</th><th>Status</th></tr></thead>
                    <tbody>
                        @for(order of accountsReceivable(); track order.id) {
                            <tr class="border-b border-[var(--border-color)] last:border-0">
                                <td class="p-3">{{order.timestamp | date:'dd/MM/yy'}}</td><td>{{order.customerName}}</td><td class="font-semibold">R$ {{order.total.toFixed(2)}}</td>
                                <td><button (click)="markReceivableAsPaid(order)" class="bg-green-500 text-white text-xs py-1 px-2 rounded hover:bg-green-600">Marcar como Pago</button></td>
                            </tr>
                        }
                    </tbody>
                  </table>
                </div>
              }
            }
        </div>
      }
      @case ('products') {
        <div class="flex justify-between items-center mb-6">
          <h1 class="text-3xl font-bold hidden lg:block">Produtos</h1>
          <button (click)="startNewProduct()" class="bg-blue-500 text-white font-bold py-2 px-4 rounded-lg hover:bg-blue-600">+ Adicionar Produto</button>
        </div>
        <div class="bg-[var(--bg-card)] p-4 rounded-lg shadow-md">
           <div class="h-[75vh] overflow-y-auto">
             <table class="w-full text-sm text-left">
              <thead class="bg-[var(--bg-page)] sticky top-0"><tr><th class="p-3">Produto</th><th>Categoria</th><th>Preço Base</th><th>Ações</th></tr></thead>
              <tbody>
                @for(product of dataService.products(); track product.id) {
                  <tr class="border-b border-[var(--border-color)] last:border-0">
                    <td class="p-3 font-semibold">{{ product.name }}</td>
                    <td>{{ getCategoryName(product.categoryId) }}</td>
                    <td>R$ {{ product.basePrice.toFixed(2) }}</td>
                    <td class="space-x-2"><button (click)="editProduct(product)" class="text-blue-600 hover:underline">Editar</button><button (click)="confirmDelete(product.id, 'product')" class="text-red-600 hover:underline">Excluir</button></td>
                  </tr>
                }
              </tbody>
            </table>
           </div>
        </div>
      }
      @case ('modifiers') {
        <h1 class="text-3xl font-bold mb-6 hidden lg:block">Adicionais</h1>
         <div class="flex justify-end mb-4">
            <button (click)="startNew('modifier_group')" class="bg-blue-500 text-white font-bold py-2 px-4 rounded-lg hover:bg-blue-600">+ Adicionar Grupo</button>
          </div>
        <div class="space-y-6">
          @for(group of groupedModifiers(); track group.id) {
            <div class="bg-[var(--bg-card)] p-4 rounded-lg shadow-md">
              <div class="flex justify-between items-center mb-3">
                <h3 class="text-xl font-semibold">{{group.name}}</h3>
                <div class="space-x-2">
                   <button (click)="startNewModifier(group)" class="bg-green-500 text-white text-xs font-bold py-1 px-3 rounded-lg hover:bg-green-600">+ Adicional</button>
                  <button (click)="editItem(group, 'modifier_group')" class="text-blue-600 hover:underline text-sm">Editar Grupo</button>
                  <button (click)="confirmDelete(group.id, 'modifier_group')" class="text-red-600 hover:underline text-sm">Excluir Grupo</button>
                </div>
              </div>
              <div class="h-48 overflow-y-auto border border-[var(--border-color)] rounded-lg">
                <table class="w-full text-sm text-left">
                  <thead class="bg-[var(--bg-page)] sticky top-0"><tr><th class="p-3">Nome</th><th>Preço</th><th>Ações</th></tr></thead>
                  <tbody>
                    @for(modifier of group.modifiers; track modifier.id) {
                      <tr class="border-b border-[var(--border-color)] last:border-0">
                        <td class="p-3 font-medium">{{modifier.name}}</td><td>R$ {{modifier.price.toFixed(2)}}</td>
                        <td class="space-x-2"><button (click)="editModifier(modifier)" class="text-blue-600 hover:underline">Editar</button><button (click)="confirmDelete(modifier.id, 'modifier')" class="text-red-600 hover:underline">Excluir</button></td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            </div>
          }
        </div>
      }
       @case ('categories') {
        <div class="flex justify-between items-center mb-6"><h1 class="text-3xl font-bold hidden lg:block">Categorias de Produtos</h1><button (click)="startNew('category')" class="bg-blue-500 text-white font-bold py-2 px-4 rounded-lg hover:bg-blue-600">+ Adicionar Categoria</button></div>
        <div class="bg-[var(--bg-card)] p-4 rounded-lg shadow-md">
           <div class="h-[75vh] overflow-y-auto"><table class="w-full text-sm text-left"><thead class="bg-[var(--bg-page)] sticky top-0"><tr><th class="p-3">Nome</th><th>Ações</th></tr></thead><tbody>
                @for(item of dataService.categories(); track item.id) {
                  <tr class="border-b border-[var(--border-color)] last:border-0">
                    <td class="p-3 font-semibold">{{ item.name }}</td><td class="space-x-2"><button (click)="editItem(item, 'category')" class="text-blue-600 hover:underline">Editar</button><button (click)="confirmDelete(item.id, 'category')" class="text-red-600 hover:underline">Excluir</button></td>
                  </tr>
                }</tbody></table></div></div>
      }
      @case ('tables') {
        <div class="flex justify-between items-center mb-6"><h1 class="text-3xl font-bold hidden lg:block">Mesas</h1><button (click)="startNew('table')" class="bg-blue-500 text-white font-bold py-2 px-4 rounded-lg hover:bg-blue-600">+ Adicionar Mesa</button></div>
        <div class="bg-[var(--bg-card)] p-4 rounded-lg shadow-md">
           <div class="h-[75vh] overflow-y-auto"><table class="w-full text-sm text-left"><thead class="bg-[var(--bg-page)] sticky top-0"><tr><th class="p-3">Nome</th><th>Status</th><th>Ações</th></tr></thead><tbody>
                @for(item of dataService.tables(); track item.id) {
                  <tr class="border-b border-[var(--border-color)] last:border-0">
                    <td class="p-3 font-semibold">{{ item.name }}</td>
                    <td>
                      <span class="px-2 py-1 text-xs rounded-full capitalize"
                        [class.bg-green-100]="item.status === 'available'" [class.text-green-800]="item.status === 'available'"
                        [class.bg-red-100]="item.status === 'occupied'" [class.text-red-800]="item.status === 'occupied'">
                        {{ item.status === 'available' ? 'Disponível' : 'Ocupada' }}
                      </span>
                    </td>
                    <td class="space-x-2"><button (click)="editItem(item, 'table')" class="text-blue-600 hover:underline">Editar</button><button (click)="confirmDelete(item.id, 'table')" class="text-red-600 hover:underline">Excluir</button></td>
                  </tr>
                }</tbody></table></div></div>
      }
      @case ('delivery') {
        <div class="flex justify-between items-center mb-6"><h1 class="text-3xl font-bold hidden lg:block">Áreas de Entrega</h1><button (click)="startNew('delivery_zone')" class="bg-blue-500 text-white font-bold py-2 px-4 rounded-lg hover:bg-blue-600">+ Adicionar Bairro</button></div>
        <div class="bg-[var(--bg-card)] p-4 rounded-lg shadow-md">
           <div class="h-[75vh] overflow-y-auto"><table class="w-full text-sm text-left"><thead class="bg-[var(--bg-page)] sticky top-0"><tr><th class="p-3">Bairro</th><th>Taxa</th><th>Ações</th></tr></thead><tbody>
                @for(item of dataService.deliveryZones(); track item.id) {
                  <tr class="border-b border-[var(--border-color)] last:border-0">
                    <td class="p-3 font-semibold">{{ item.neighborhood }}</td><td>R$ {{ item.fee.toFixed(2) }}</td><td class="space-x-2"><button (click)="editItem(item, 'delivery_zone')" class="text-blue-600 hover:underline">Editar</button><button (click)="confirmDelete(item.id, 'delivery_zone')" class="text-red-600 hover:underline">Excluir</button></td>
                  </tr>
                }</tbody></table></div></div>
      }
      @case ('settings') {
        <h1 class="text-3xl font-bold mb-6 hidden lg:block">Configurações do Sistema</h1>
        @if(settings(); as settings) {
        <form #settingsForm="ngForm" (ngSubmit)="saveSettings()">
        <div class="bg-[var(--bg-card)] p-4 rounded-lg shadow-md">
           <div class="border-b border-[var(--border-color)] mb-4">
              <nav class="flex -mb-px space-x-6 overflow-x-auto">
                <button type="button" (click)="activeSettingsTab.set('store')" [class.border-[var(--color-primary)]]="activeSettingsTab() === 'store'" [class.text-[var(--color-primary)]]="activeSettingsTab() === 'store'" class="py-3 px-1 border-b-2 font-medium text-sm border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] whitespace-nowrap">Informações da Loja</button>
                <button type="button" (click)="activeSettingsTab.set('menu')" [class.border-[var(--color-primary)]]="activeSettingsTab() === 'menu'" [class.text-[var(--color-primary)]]="activeSettingsTab() === 'menu'" class="py-3 px-1 border-b-2 font-medium text-sm border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] whitespace-nowrap">Cardápio Digital</button>
                <button type="button" (click)="activeSettingsTab.set('operational')" [class.border-[var(--color-primary)]]="activeSettingsTab() === 'operational'" [class.text-[var(--color-primary)]]="activeSettingsTab() === 'operational'" class="py-3 px-1 border-b-2 font-medium text-sm border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] whitespace-nowrap">Operacional</button>
                <button type="button" (click)="activeSettingsTab.set('appearance')" [class.border-[var(--color-primary)]]="activeSettingsTab() === 'appearance'" [class.text-[var(--color-primary)]]="activeSettingsTab() === 'appearance'" class="py-3 px-1 border-b-2 font-medium text-sm border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] whitespace-nowrap">Aparência</button>
              </nav>
            </div>
            <div class="p-2">
            @switch (activeSettingsTab()) {
              @case ('store') {
                <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div class="space-y-4">
                    <div><label class="block text-sm font-medium">Nome da Loja</label><input type="text" [(ngModel)]="settings.storeName" name="storeName" class="mt-1 block w-full p-2 border rounded-md bg-transparent border-[var(--border-color)]"></div>
                    <div><label class="block text-sm font-medium">Documento (CNPJ/CPF)</label><input type="text" [(ngModel)]="settings.document" name="document" class="mt-1 block w-full p-2 border rounded-md bg-transparent border-[var(--border-color)]"></div>
                  </div>
                  <div class="space-y-4">
                    <div><label class="block text-sm font-medium">Endereço</label><input type="text" [(ngModel)]="settings.address" name="address" class="mt-1 block w-full p-2 border rounded-md bg-transparent border-[var(--border-color)]"></div>
                    <div><label class="block text-sm font-medium">Telefone Fixo</label><input type="text" [(ngModel)]="settings.phone" name="phone" class="mt-1 block w-full p-2 border rounded-md bg-transparent border-[var(--border-color)]"></div>
                  </div>
                </div>
              }
              @case ('menu') {
                <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div class="space-y-4">
                     <div><label class="block text-sm font-medium">Nº WhatsApp para Pedidos</label><input type="text" [(ngModel)]="settings.whatsappNumber" name="whatsappNumber" class="mt-1 block w-full p-2 border rounded-md bg-transparent border-[var(--border-color)]"></div>
                      <div><label class="block text-sm font-medium">Instagram URL</label><input type="text" [(ngModel)]="settings.instagramUrl" name="instagramUrl" class="mt-1 block w-full p-2 border rounded-md bg-transparent border-[var(--border-color)]"></div>
                       <div><label class="block text-sm font-medium">Facebook URL</label><input type="text" [(ngModel)]="settings.facebookUrl" name="facebookUrl" class="mt-1 block w-full p-2 border rounded-md bg-transparent border-[var(--border-color)]"></div>
                      <div class="grid grid-cols-2 gap-4">
                        <div><label class="block text-sm font-medium">Pedido Mínimo (R$)</label><input type="number" [(ngModel)]="settings.minOrderValue" name="minOrderValue" class="mt-1 block w-full p-2 border rounded-md bg-transparent border-[var(--border-color)]"></div>
                        <div><label class="block text-sm font-medium">Entrega Grátis acima de (R$)</label><input type="number" [(ngModel)]="settings.freeDeliveryThreshold" name="freeDeliveryThreshold" class="mt-1 block w-full p-2 border rounded-md bg-transparent border-[var(--border-color)]"></div>
                      </div>
                       <div class="grid grid-cols-2 gap-4">
                        <div><label class="block text-sm font-medium">Tempo Mín. Entrega (min)</label><input type="number" [(ngModel)]="settings.minDeliveryTime" name="minDeliveryTime" class="mt-1 block w-full p-2 border rounded-md bg-transparent border-[var(--border-color)]"></div>
                        <div><label class="block text-sm font-medium">Tempo Máx. Entrega (min)</label><input type="number" [(ngModel)]="settings.maxDeliveryTime" name="maxDeliveryTime" class="mt-1 block w-full p-2 border rounded-md bg-transparent border-[var(--border-color)]"></div>
                      </div>
                      <div><label class="block text-sm font-medium">Acréscimo Fiado (%)</label><input type="number" [(ngModel)]="settings.fiadoSurchargePercentage" name="fiadoSurchargePercentage" class="mt-1 block w-full p-2 border rounded-md bg-transparent border-[var(--border-color)]"></div>
                  </div>
                  <div class="space-y-4">
                      <div><label class="block text-sm font-medium">Mensagem de Saudação</label><textarea [(ngModel)]="settings.greetingMessage" name="greetingMessage" rows="3" class="mt-1 block w-full p-2 border rounded-md bg-transparent border-[var(--border-color)]"></textarea></div>
                      <div class="pt-2"><label class="flex items-center gap-2 cursor-pointer"><input type="checkbox" [(ngModel)]="settings.isTemporarilyClosed" name="isTemporarilyClosed" class="form-checkbox h-5 w-5 rounded text-[var(--color-primary)]"> Fechamento Temporário</label></div>
                      <div><label class="block text-sm font-medium">Mensagem (Fechado Temp.)</label><input type="text" [(ngModel)]="settings.temporaryClosureMessage" name="temporaryClosureMessage" class="mt-1 block w-full p-2 border rounded-md bg-transparent border-[var(--border-color)]"></div>
                  </div>
                </div>
                 <h3 class="text-lg font-semibold mt-8 mb-4">Horário de Funcionamento</h3>
                 <div class="space-y-3">
                  @for(day of settings.openingHours; track day.day) {
                    <div class="grid grid-cols-2 sm:grid-cols-4 gap-4 items-center p-2 rounded-md bg-[var(--bg-page)]">
                      <label class="flex items-center gap-2 cursor-pointer font-medium col-span-2 sm:col-span-1"><input type="checkbox" [(ngModel)]="day.isOpen" [name]="day.day + '_isOpen'" class="form-checkbox h-5 w-5 rounded text-[var(--color-primary)]"> {{day.day}}</label>
                      <div class="col-span-2 sm:col-span-3 grid grid-cols-2 gap-4">
                        <div><label class="block text-xs">Abre</label><input type="time" [(ngModel)]="day.open" [name]="day.day + '_open'" [disabled]="!day.isOpen" class="mt-1 block w-full p-2 border rounded-md bg-transparent border-[var(--border-color)] disabled:opacity-50"></div>
                        <div><label class="block text-xs">Fecha</label><input type="time" [(ngModel)]="day.close" [name]="day.day + '_close'" [disabled]="!day.isOpen" class="mt-1 block w-full p-2 border rounded-md bg-transparent border-[var(--border-color)] disabled:opacity-50"></div>
                      </div>
                    </div>
                  }
                 </div>
              }
              @case ('operational') {
                  <div class="flex justify-between items-center mb-6"><h3 class="text-xl font-semibold">Gerenciamento de Funcionários</h3><button type="button" (click)="startNew('user')" class="bg-blue-500 text-white font-bold py-2 px-4 rounded-lg hover:bg-blue-600">+ Adicionar Funcionário</button></div>
                  <div class="h-[60vh] overflow-y-auto border border-[var(--border-color)] rounded-lg">
                    <table class="w-full text-sm text-left"><thead class="bg-[var(--bg-page)] sticky top-0"><tr><th class="p-3">Nome</th><th>Senha</th><th>Permissões</th><th>Ações</th></tr></thead><tbody>
                          @for(user of dataService.users(); track user.id) {
                            <tr class="border-b border-[var(--border-color)] last:border-0">
                              <td class="p-3 font-semibold">{{user.name}}</td><td>••••••</td>
                              <td>@if(user.isAdmin){<span class="px-2 py-0.5 text-xs rounded-full bg-purple-200 text-purple-800 font-bold">ADMINISTRADOR</span>} @else {<span>{{user.permissions.length}} permissões</span>}</td>
                              <td class="space-x-2"><button type="button" (click)="editItem(user, 'user')" class="text-blue-600 hover:underline">Editar</button><button type="button" (click)="confirmDelete(user.id, 'user')" class="text-red-600 hover:underline">Excluir</button></td>
                            </tr>
                          }</tbody></table></div>
              }
              @case ('appearance') {
                <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  <div class="space-y-4">
                      <h3 class="text-lg font-semibold">Imagens</h3>
                      <div class="space-y-2">
                        <label class="block text-sm font-medium">Logo</label>
                        <img [src]="settings.logoUrl" class="w-24 h-24 rounded-full object-cover bg-slate-200 mb-2">
                        <input type="file" accept="image/*" (change)="onLogoChange($event)" class="text-sm file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-violet-50 file:text-violet-700 hover:file:bg-violet-100">
                      </div>
                       <div class="space-y-2">
                        <label class="block text-sm font-medium">Banner Principal</label>
                        <img [src]="settings.bannerUrl" class="w-full h-24 rounded-md object-cover bg-slate-200 mb-2">
                        <input type="file" accept="image/*" (change)="onBannerChange($event)" class="text-sm file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-violet-50 file:text-violet-700 hover:file:bg-violet-100">
                      </div>
                      <div class="space-y-2">
                        <label class="block text-sm font-medium">Banners Promocionais (Slideshow)</label>
                        @for(banner of settings.promoBanners; track banner; let i = $index) {
                           <div class="flex items-center gap-2"><img [src]="banner" class="w-32 h-16 rounded object-cover bg-slate-200"><button type="button" (click)="removePromoBanner(i)" class="text-red-500 text-sm">Remover</button></div>
                        }
                        <input type="file" accept="image/*" (change)="addPromoBanner($event)" class="text-sm file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-violet-50 file:text-violet-700 hover:file:bg-violet-100">
                      </div>
                  </div>
                  <div class="space-y-4">
                    <h3 class="text-lg font-semibold">Cores da Marca</h3>
                     <div class="flex items-center gap-2"><div class="w-8 h-8 rounded-full border border-[var(--border-color)]" [style.backgroundColor]="settings.primaryColor"></div><div><label class="block text-xs">Primária</label><input type="color" [(ngModel)]="settings.primaryColor" name="primaryColor" class="w-full p-0 h-8 border-0 cursor-pointer rounded-r-0 bg-transparent"></div></div>
                     <div class="flex items-center gap-2"><div class="w-8 h-8 rounded-full border border-[var(--border-color)]" [style.backgroundColor]="settings.primaryColorHover"></div><div><label class="block text-xs">Primária (Hover)</label><input type="color" [(ngModel)]="settings.primaryColorHover" name="primaryColorHover" class="w-full p-0 h-8 border-0 cursor-pointer rounded-r-0 bg-transparent"></div></div>
                     <div class="flex items-center gap-2"><div class="w-8 h-8 rounded-full border border-[var(--border-color)]" [style.backgroundColor]="settings.accentColor"></div><div><label class="block text-xs">Destaque (Accent)</label><input type="color" [(ngModel)]="settings.accentColor" name="accentColor" class="w-full p-0 h-8 border-0 cursor-pointer rounded-r-0 bg-transparent"></div></div>
                  </div>
                   <div class="space-y-4">
                    <h3 class="text-lg font-semibold">Cores do Tema</h3>
                     <div class="flex items-center gap-2"><div class="w-8 h-8 rounded-full border border-[var(--border-color)]" [style.backgroundColor]="settings.backgroundColorPage"></div><div><label class="block text-xs">Fundo da Página</label><input type="color" [(ngModel)]="settings.backgroundColorPage" name="backgroundColorPage" class="w-full p-0 h-8 border-0 cursor-pointer rounded-r-0 bg-transparent"></div></div>
                     <div class="flex items-center gap-2"><div class="w-8 h-8 rounded-full border border-[var(--border-color)]" [style.backgroundColor]="settings.backgroundColorCard"></div><div><label class="block text-xs">Fundo de Cards</label><input type="color" [(ngModel)]="settings.backgroundColorCard" name="backgroundColorCard" class="w-full p-0 h-8 border-0 cursor-pointer rounded-r-0 bg-transparent"></div></div>
                     <div class="flex items-center gap-2"><div class="w-8 h-8 rounded-full border border-[var(--border-color)]" [style.backgroundColor]="settings.textColorPrimary"></div><div><label class="block text-xs">Texto Primário</label><input type="color" [(ngModel)]="settings.textColorPrimary" name="textColorPrimary" class="w-full p-0 h-8 border-0 cursor-pointer rounded-r-0 bg-transparent"></div></div>
                     <div class="flex items-center gap-2"><div class="w-8 h-8 rounded-full border border-[var(--border-color)]" [style.backgroundColor]="settings.textColorSecondary"></div><div><label class="block text-xs">Texto Secundário</label><input type="color" [(ngModel)]="settings.textColorSecondary" name="textColorSecondary" class="w-full p-0 h-8 border-0 cursor-pointer rounded-r-0 bg-transparent"></div></div>
                     <div class="flex items-center gap-2"><div class="w-8 h-8 rounded-full border border-[var(--border-color)]" [style.backgroundColor]="settings.textColorOnPrimary"></div><div><label class="block text-xs">Texto Sobre Cor Primária</label><input type="color" [(ngModel)]="settings.textColorOnPrimary" name="textColorOnPrimary" class="w-full p-0 h-8 border-0 cursor-pointer rounded-r-0 bg-transparent"></div></div>
                     <div class="flex items-center gap-2"><div class="w-8 h-8 rounded-full border border-[var(--border-color)]" [style.backgroundColor]="settings.borderColor"></div><div><label class="block text-xs">Cor da Borda</label><input type="color" [(ngModel)]="settings.borderColor" name="borderColor" class="w-full p-0 h-8 border-0 cursor-pointer rounded-r-0 bg-transparent"></div></div>
                  </div>
                </div>
              }
            }
            </div>
            <div class="mt-8 flex justify-end">
              <button type="submit" class="bg-green-600 text-white font-bold py-3 px-6 rounded-lg hover:bg-green-700">Salvar Alterações</button>
            </div>
        </div>
        </form>
        }
      }
      @case ('backup') {
        <h1 class="text-3xl font-bold mb-6 hidden lg:block">Backup / Restauração de Dados</h1>
        <div class="bg-[var(--bg-card)] p-6 rounded-lg shadow-md max-w-2xl mx-auto">
          <div class="space-y-6">
            <div>
              <h2 class="text-xl font-bold">Exportar (Salvar Backup)</h2>
              <p class="text-[var(--text-secondary)] mt-2 mb-4">
                Clique no botão abaixo para salvar uma cópia de segurança de todos os seus dados (produtos, categorias, configurações, clientes, etc.) em um arquivo no seu computador.
              </p>
              <button (click)="handleExport()" class="bg-blue-500 text-white font-bold py-3 px-6 rounded-lg hover:bg-blue-600">
                Exportar Meus Dados
              </button>
            </div>
            <div class="border-t border-[var(--border-color)] pt-6">
              <h2 class="text-xl font-bold">Importar (Restaurar Backup)</h2>
              <p class="text-[var(--text-secondary)] mt-2 mb-4">
                Se precisar restaurar seus dados, selecione o arquivo de backup (.json) que você salvou anteriormente.
              </p>
              <div class="p-4 border-2 border-dashed border-red-400 bg-red-50 text-red-700 rounded-lg">
                <p class="font-bold">Atenção: A importação irá substituir TODOS os dados atuais do sistema pelos dados contidos no arquivo de backup. Esta ação não pode ser desfeita.</p>
              </div>
              <div class="mt-4">
                <input type="file" accept=".json" #fileInput (change)="handleImport($event)" class="hidden">
                <button (click)="fileInput.click()" class="bg-green-600 text-white font-bold py-3 px-6 rounded-lg hover:bg-green-700">
                  Escolher Arquivo de Backup...
                </button>
              </div>
            </div>
          </div>
        </div>
      }
      @default {
        <div class="bg-white p-6 rounded-lg shadow-md">
          <h2 class="text-xl font-semibold mb-4">{{ activeAdminView() }}</h2>
          <p>Esta seção ainda não foi implementada.</p>
        </div>
      }
    }
  </main>
</div>


<!-- MODALS -->

<!-- Delete Confirmation Modal -->
@if (itemToDelete) {
<div class="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4" (click)="closeModal()">
  <div class="bg-[var(--bg-card)] rounded-lg p-8 shadow-xl text-center" (click)="$event.stopPropagation()">
    <h3 class="text-xl font-bold mb-4">Confirmar Exclusão</h3>
    <p class="text-[var(--text-secondary)] mb-6">Tem certeza que deseja excluir este item?<br>Esta ação não pode ser desfeita.</p>
    <div class="flex justify-center gap-4">
      <button (click)="closeModal()" class="bg-slate-200 text-slate-800 font-bold py-2 px-6 rounded-lg hover:bg-slate-300">Cancelar</button>
      <button (click)="executeDelete()" class="bg-red-500 text-white font-bold py-2 px-6 rounded-lg hover:bg-red-600">Excluir</button>
    </div>
  </div>
</div>
}

<!-- Simple Editor Modal (Category, Modifier Group, Delivery Zone, Expense, Payable, Table, Client) -->
@if(activeModal() === 'category' || activeModal() === 'modifier_group' || activeModal() === 'delivery_zone' || activeModal() === 'expense' || activeModal() === 'payable' || activeModal() === 'table' || activeModal() === 'client') {
  @let item = editingCategory() ?? editingModifierGroup() ?? editingDeliveryZone() ?? editingExpense() ?? editingPayable() ?? editingTable() ?? editingClient();
  @if(item) {
     <div class="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4" (click)="closeModal()">
       <form (ngSubmit)="saveItem(activeModal())" class="bg-[var(--bg-card)] rounded-lg p-6 shadow-xl w-full max-w-md" (click)="$event.stopPropagation()">
          <h3 class="text-xl font-bold mb-6">
            @if (activeModal() === 'category') { {{ item.id.startsWith('new') ? 'Nova' : 'Editar' }} Categoria }
            @if (activeModal() === 'modifier_group') { {{ item.id.startsWith('new') ? 'Novo' : 'Editar' }} Grupo de Adicionais }
            @if (activeModal() === 'delivery_zone') { {{ item.id.startsWith('new') ? 'Novo' : 'Editar' }} Bairro }
            @if (activeModal() === 'table') { {{ item.id.startsWith('new') ? 'Nova' : 'Editar' }} Mesa }
            @if (activeModal() === 'expense') { {{ item.id.startsWith('new') ? 'Nova' : 'Editar' }} Despesa }
            @if (activeModal() === 'payable') { {{ item.id.startsWith('new') ? 'Nova' : 'Editar' }} Conta a Pagar }
            @if (activeModal() === 'client') { {{ item.id.startsWith('new') ? 'Novo' : 'Editar' }} Cliente }
          </h3>
          @if (activeModal() === 'category') { <div><label>Nome</label><input type="text" [(ngModel)]="editingCategory()!.name" name="name" required class="w-full p-2 mt-1 border rounded bg-transparent"></div> }
          @if (activeModal() === 'table') { <div><label>Nome da Mesa (Ex: Mesa 01)</label><input type="text" [(ngModel)]="editingTable()!.name" name="name" required class="w-full p-2 mt-1 border rounded bg-transparent"></div> }
          @if (activeModal() === 'modifier_group') { 
              <div class="space-y-4">
                  <div><label>Nome do Grupo</label><input type="text" [(ngModel)]="editingModifierGroup()!.name" name="name" required class="w-full p-2 mt-1 border rounded bg-transparent"></div>
                  <div><label>Máx. Seleção</label><input type="number" [(ngModel)]="editingModifierGroup()!.maxSelection" name="max" required class="w-full p-2 mt-1 border rounded bg-transparent"></div>
                  <div><label class="flex items-center gap-2"><input type="checkbox" [(ngModel)]="editingModifierGroup()!.isRequired" name="required" class="form-checkbox"> Obrigatório</label></div>
              </div>
          }
          @if (activeModal() === 'delivery_zone') {
              <div class="space-y-4">
                 <div><label>Nome do Bairro</label><input type="text" [(ngModel)]="editingDeliveryZone()!.neighborhood" name="neighborhood" required class="w-full p-2 mt-1 border rounded bg-transparent"></div>
                 <div><label>Taxa de Entrega (R$)</label><input type="number" [(ngModel)]="editingDeliveryZone()!.fee" name="fee" required class="w-full p-2 mt-1 border rounded bg-transparent"></div>
              </div>
          }
           @if (activeModal() === 'expense') {
              <div class="space-y-4">
                 <div><label>Descrição</label><input type="text" [(ngModel)]="editingExpense()!.description" name="description" required class="w-full p-2 mt-1 border rounded bg-transparent"></div>
                 <div><label>Valor (R$)</label><input type="number" [(ngModel)]="editingExpense()!.amount" name="amount" required class="w-full p-2 mt-1 border rounded bg-transparent"></div>
                 <div><label>Data</label><input type="date" [(ngModel)]="editingExpense()!.date" name="date" required class="w-full p-2 mt-1 border rounded bg-transparent"></div>
              </div>
          }
           @if (activeModal() === 'payable') {
              <div class="space-y-4">
                 <div><label>Descrição</label><input type="text" [(ngModel)]="editingPayable()!.description" name="description" required class="w-full p-2 mt-1 border rounded bg-transparent"></div>
                 <div><label>Valor (R$)</label><input type="number" [(ngModel)]="editingPayable()!.amount" name="amount" required class="w-full p-2 mt-1 border rounded bg-transparent"></div>
                 <div><label>Data de Vencimento</label><input type="date" [(ngModel)]="editingPayable()!.dueDate" name="dueDate" required class="w-full p-2 mt-1 border rounded bg-transparent"></div>
              </div>
          }
          @if (activeModal() === 'client') {
              <div class="space-y-4">
                 <div><label>Nome</label><input type="text" [(ngModel)]="editingClient()!.name" name="clientName" required class="w-full p-2 mt-1 border rounded bg-transparent"></div>
                 <div><label>Telefone</label><input type="text" [(ngModel)]="editingClient()!.phone" name="clientPhone" required class="w-full p-2 mt-1 border rounded bg-transparent"></div>
                 <div><label>Endereço</label><input type="text" [(ngModel)]="editingClient()!.address" name="clientAddress" required class="w-full p-2 mt-1 border rounded bg-transparent"></div>
                 <div><label>Bairro</label><input type="text" [(ngModel)]="editingClient()!.neighborhood" name="clientNeighborhood" required class="w-full p-2 mt-1 border rounded bg-transparent"></div>
              </div>
          }
          <div class="flex justify-end gap-4 mt-6"><button type="button" (click)="closeModal()" class="bg-slate-200 text-slate-800 font-bold py-2 px-6 rounded-lg hover:bg-slate-300">Cancelar</button><button type="submit" class="bg-green-500 text-white font-bold py-2 px-6 rounded-lg hover:bg-green-600">Salvar</button></div>
       </form>
     </div>
  }
}

<!-- Modifier Modal -->
@if(activeModal() === 'modifier' && editingModifier(); as modifier) {
  <div class="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4" (click)="closeModal()">
    <form (ngSubmit)="saveModifier()" class="bg-[var(--bg-card)] rounded-lg p-6 shadow-xl w-full max-w-md" (click)="$event.stopPropagation()">
      <h3 class="text-xl font-bold mb-6">{{ modifier.id.startsWith('new') ? 'Novo' : 'Editar' }} Adicional</h3>
      <div class="space-y-4">
        <div><label>Nome</label><input type="text" [(ngModel)]="modifier.name" name="name" required class="w-full p-2 mt-1 border rounded bg-transparent"></div>
        <div><label>Preço (R$)</label><input type="number" [(ngModel)]="modifier.price" name="price" required class="w-full p-2 mt-1 border rounded bg-transparent"></div>
        <div><label>Custo (R$)</label><input type="number" [(ngModel)]="modifier.cost" name="cost" required class="w-full p-2 mt-1 border rounded bg-transparent"></div>
      </div>
       <div class="flex justify-end gap-4 mt-6"><button type="button" (click)="closeModal()" class="bg-slate-200 text-slate-800 font-bold py-2 px-6 rounded-lg hover:bg-slate-300">Cancelar</button><button type="submit" class="bg-green-500 text-white font-bold py-2 px-6 rounded-lg hover:bg-green-600">Salvar</button></div>
    </form>
  </div>
}

<!-- Product Modal -->
@if(activeModal() === 'product' && editingProduct(); as product) {
  <div class="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4" (click)="closeModal()">
    <form (ngSubmit)="saveProduct()" class="bg-[var(--bg-card)] rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col" (click)="$event.stopPropagation()">
       <h3 class="text-xl font-bold p-6 border-b border-[var(--border-color)]">{{ product.id.startsWith('new') ? 'Novo' : 'Editar' }} Produto</h3>
       <div class="p-6 overflow-y-auto space-y-4">
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div><label>Nome do Produto</label><input type="text" [(ngModel)]="product.name" name="name" required class="w-full p-2 mt-1 border rounded bg-transparent"></div>
            <div><label>Categoria</label>
              <select [(ngModel)]="product.categoryId" name="categoryId" required class="w-full p-2 mt-1 border rounded bg-transparent">
                @for(cat of dataService.categories(); track cat.id) { <option [ngValue]="cat.id">{{cat.name}}</option> }
              </select>
            </div>
          </div>
           <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div><label>Preço Base (R$)</label><input type="number" [(ngModel)]="product.basePrice" name="basePrice" required class="w-full p-2 mt-1 border rounded bg-transparent"></div>
            <div><label>Custo (R$)</label><input type="number" [(ngModel)]="product.cost" name="cost" required class="w-full p-2 mt-1 border rounded bg-transparent"></div>
           </div>
           <div>
              <label class="block text-sm font-medium">Imagem do Produto</label>
              <img [src]="product.imageUrl" class="w-24 h-24 rounded-md object-cover bg-slate-200 my-2">
              <input type="file" accept="image/*" (change)="onProductImageChange($event)" class="text-sm">
           </div>
           <div>
             <h4 class="font-semibold mt-4">Tamanhos Específicos (Opcional)</h4>
                  <div class="space-y-2">
                    @for(size of product.productSpecificSizes; track size.id; let i = $index) {
                      <div class="grid grid-cols-12 gap-2 items-center">
                        <div class="col-span-5"><label>Nome</label><input type="text" [(ngModel)]="size.name" [name]="'size_name_' + i" class="w-full p-1 border rounded bg-transparent"></div>
                        <div class="col-span-3"><label>Preço</label><input type="number" [(ngModel)]="size.price" [name]="'size_price_' + i" class="w-full p-1 border rounded bg-transparent"></div>
                        <div class="col-span-3"><label>Custo</label><input type="number" [(ngModel)]="size.cost" [name]="'size_cost_' + i" class="w-full p-1 border rounded bg-transparent"></div>
                        <div class="col-span-1"><button type="button" (click)="removeProductSpecificSize(i)" class="text-red-500 mt-4">X</button></div>
                      </div>
                    }
                  </div>
                  <button type="button" (click)="addProductSpecificSize()" class="text-blue-600 text-sm mt-2">+ Adicionar Tamanho</button>
           </div>
           <div>
             <h4 class="font-semibold mt-4">Grupos de Adicionais</h4>
             <div class="h-40 border rounded p-2 mt-1 overflow-y-auto">
                @for(group of dataService.modifierCategories(); track group.id) {
                  <label class="flex items-center gap-2 p-1"><input type="checkbox" [checked]="product.modifierCategoryIds.includes(group.id)" (change)="toggleModifierCategoryForProduct(group.id, $event)" class="form-checkbox"> {{group.name}}</label>
                }
             </div>
           </div>
       </div>
       <div class="flex justify-end gap-4 p-6 border-t border-[var(--border-color)] mt-auto"><button type="button" (click)="closeModal()" class="bg-slate-200 text-slate-800 font-bold py-2 px-6 rounded-lg hover:bg-slate-300">Cancelar</button><button type="submit" class="bg-green-500 text-white font-bold py-2 px-6 rounded-lg hover:bg-green-600">Salvar</button></div>
    </form>
  </div>
}

<!-- User Modal -->
@if(activeModal() === 'user' && editingUser(); as user) {
  <div class="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4" (click)="closeModal()">
    <form (ngSubmit)="saveItem('user')" class="bg-[var(--bg-card)] rounded-lg shadow-xl w-full max-w-lg" (click)="$event.stopPropagation()">
       <h3 class="text-xl font-bold p-6 border-b border-[var(--border-color)]">{{ user.id.startsWith('new') ? 'Novo' : 'Editar' }} Funcionário</h3>
       <div class="p-6 overflow-y-auto space-y-4 max-h-[70vh]">
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div><label>Nome</label><input type="text" [(ngModel)]="user.name" name="name" required class="w-full p-2 mt-1 border rounded bg-transparent"></div>
            <div><label>Senha</label><input type="password" [(ngModel)]="user.password" name="password" required class="w-full p-2 mt-1 border rounded bg-transparent"></div>
          </div>
          <div>
            <h4 class="font-semibold mb-2">Permissões de Acesso</h4>
            <div class="p-4 border rounded-md bg-[var(--bg-page)] space-y-3">
              <label class="flex items-center gap-2 cursor-pointer font-bold"><input type="checkbox" [checked]="user.isAdmin" (change)="toggleUserIsAdmin($event)" class="form-checkbox h-5 w-5 rounded text-[var(--color-primary)]"> ADMINISTRADOR (Acesso Total)</label>
               @if(!user.isAdmin) {
               <div class="grid grid-cols-2 gap-x-4 gap-y-2 pt-2 border-t border-[var(--border-color)]">
                @for(perm of sidebarNavItems(); track perm.id) {
                   <label class="flex items-center gap-2"><input type="checkbox" [checked]="user.permissions?.includes(perm.id)" (change)="togglePermission(perm.id, $event)" class="form-checkbox"> {{perm.label}}</label>
                }
                 <label class="flex items-center gap-2"><input type="checkbox" [checked]="user.permissions?.includes('access_pos')" (change)="togglePermission('access_pos', $event)" class="form-checkbox"> PDV Local</label>
                 <label class="flex items-center gap-2"><input type="checkbox" [checked]="user.permissions?.includes('access_kitchen')" (change)="togglePermission('access_kitchen', $event)" class="form-checkbox"> Cozinha</label>
               </div>
               }
            </div>
          </div>
       </div>
       <div class="flex justify-end gap-4 p-6 border-t border-[var(--border-color)] mt-auto"><button type="button" (click)="closeModal()" class="bg-slate-200 text-slate-800 font-bold py-2 px-6 rounded-lg hover:bg-slate-300">Cancelar</button><button type="submit" class="bg-green-500 text-white font-bold py-2 px-6 rounded-lg hover:bg-green-600">Salvar</button></div>
    </form>
  </div>
}

<!-- Coupon Modal -->
@if(activeModal() === 'coupon' && generatingCouponForClient(); as client) {
  <div class="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4" (click)="closeModal()">
    <form (ngSubmit)="generateCoupon()" class="bg-[var(--bg-card)] rounded-lg p-6 shadow-xl w-full max-w-md" (click)="$event.stopPropagation()">
      <h3 class="text-xl font-bold mb-2">Gerar Cupom de Desconto</h3>
      <p class="text-sm text-[var(--text-secondary)] mb-6">Para o cliente: <span class="font-semibold">{{client.name}}</span></p>
      <div class="space-y-4">
        <div>
          <label class="block text-sm font-medium">Tipo de Desconto</label>
          <select [(ngModel)]="newCouponDetails().type" name="couponType" class="w-full p-2 mt-1 border rounded bg-transparent">
            <option value="fixed">Valor Fixo (R$)</option>
            <option value="percentage">Porcentagem (%)</option>
          </select>
        </div>
        <div>
          <label>Valor do Desconto</label>
          <input type="number" [(ngModel)]="newCouponDetails().value" name="couponValue" required class="w-full p-2 mt-1 border rounded bg-transparent">
        </div>
      </div>
       <div class="flex justify-end gap-4 mt-6"><button type="button" (click)="closeModal()" class="bg-slate-200 text-slate-800 font-bold py-2 px-6 rounded-lg hover:bg-slate-300">Cancelar</button><button type="submit" class="bg-green-500 text-white font-bold py-2 px-6 rounded-lg hover:bg-green-600">Gerar</button></div>
    </form>
  </div>
}

<!-- Cash Register Modals -->
@if(activeModal() === 'open_cash_register') {
  <div class="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4" (click)="closeModal()">
    <form (ngSubmit)="handleOpenCashRegister()" class="bg-[var(--bg-card)] rounded-lg p-6 shadow-xl w-full max-w-sm" (click)="$event.stopPropagation()">
      <h3 class="text-xl font-bold mb-4">Abrir Caixa</h3>
      <p class="text-[var(--text-secondary)] mb-4">Digite o valor inicial do caixa (troco).</p>
      <div><label>Valor Inicial (R$)</label><input type="number" [ngModel]="startingCash()" (ngModelChange)="startingCash.set($event)" name="startingCash" required class="w-full p-2 mt-1 border rounded bg-transparent"></div>
      <div class="flex justify-end gap-4 mt-6"><button type="button" (click)="closeModal()" class="bg-slate-200 text-slate-800 font-bold py-2 px-6 rounded-lg hover:bg-slate-300">Cancelar</button><button type="submit" class="bg-green-500 text-white font-bold py-2 px-6 rounded-lg hover:bg-green-600">Abrir Caixa</button></div>
    </form>
  </div>
}
@if(activeModal() === 'close_cash_register') {
<div class="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4" (click)="closeModal()">
  <div class="bg-[var(--bg-card)] rounded-lg p-8 shadow-xl text-center" (click)="$event.stopPropagation()">
    <h3 class="text-xl font-bold mb-4">Fechar o Caixa</h3>
    <p class="text-[var(--text-secondary)] mb-6">Tem certeza que deseja fechar o caixa do dia?</p>
    <div class="flex justify-center gap-4">
      <button (click)="closeModal()" class="bg-slate-200 text-slate-800 font-bold py-2 px-6 rounded-lg hover:bg-slate-300">Cancelar</button>
      <button (click)="handleCloseCashRegister()" class="bg-red-500 text-white font-bold py-2 px-6 rounded-lg hover:bg-red-600">Sim, Fechar</button>
    </div>
  </div>
</div>
}

<!-- View Order Modal -->
@if(activeModal() === 'view_order' && viewingOrder(); as order) {
  <div class="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4" (click)="closeModal()">
    <div class="bg-[var(--bg-card)] rounded-lg shadow-xl w-full max-w-md max-h-[80vh] flex flex-col" (click)="$event.stopPropagation()">
      <h3 class="text-xl font-bold p-6 border-b border-[var(--border-color)]">Detalhes do Pedido #{{order.id.slice(-6)}}</h3>
      <div class="p-6 overflow-y-auto font-mono text-sm">
          <p><strong>Cliente:</strong> {{order.customerName}}</p>
          <p><strong>Endereço:</strong> {{order.neighborhood}}, {{order.customerAddress}}</p>
          <p class="border-t border-b border-dashed my-3 py-1">ITENS</p>
           @for (item of order.items; track item.id) {
              <div class="pt-1 mb-2">
                  <div class="grid grid-cols-3 font-semibold">
                  <p class="col-span-2">{{ item.product.name }} ({{ item.size.name }})</p>
                  </div>
                  @if (item.toppings.length > 0) {
                    <p class="text-xs pl-2 text-[var(--text-secondary)]">Adicionais: {{ getToppingNames(item.toppings) }}</p>
                  }
                  @if (item.notes) { <p class="text-xs italic pl-4">Obs: {{ item.notes }}</p> }
              </div>
          }
          <div class="mt-4 pt-4 border-t-2 border-dashed">
            <p class="font-bold text-base">TOTAL: R$ {{ order.total.toFixed(2) }}</p>
          </div>
      </div>
      <div class="flex justify-end gap-4 p-4 border-t border-[var(--border-color)] mt-auto">
        <button (click)="closeModal()" class="bg-slate-200 text-slate-800 font-bold py-2 px-6 rounded-lg hover:bg-slate-300">Fechar</button>
      </div>
    </div>
  </div>
}`,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule],
})
export class AdminComponent {
  dataService = inject(DataService);
  notificationService = inject(NotificationService);
  
  // --- STATE ---
  activeAdminView = signal<AdminView>('orders');
  activeModal = signal<ModalType>('none');
  isSidebarOpen = signal(false);
  
  // Settings specific state
  activeSettingsTab = signal<SettingsTab>('store');
  
  // Finance specific state
  activeFinanceTab = signal<FinanceTab>('expenses');
  
  // FIX: Add state for the new clients view.
  activeClientTab = signal<ClientTab>('list');
  loyaltyPeriod = signal(30); // in days, 0 for all time

  // Signals for holding the item being edited in a modal
  editingProduct = signal<Product | null>(null);
  editingCategory = signal<Category | null>(null);
  editingModifierGroup = signal<ModifierCategory | null>(null);
  editingModifier = signal<Modifier | null>(null);
  editingDeliveryZone = signal<DeliveryZone | null>(null);
  editingTable = signal<Table | null>(null);
  editingUser = signal<User | null>(null);
  editingExpense = signal<Expense | null>(null);
  editingPayable = signal<AccountPayable | null>(null);
  viewingOrder = signal<Order | null>(null);
  // FIX: Add editingClient signal.
  editingClient = signal<Client | null>(null);
  generatingCouponForClient = signal<Client | null>(null);
  newCouponDetails = signal({ type: 'fixed' as 'fixed' | 'percentage', value: 0 });

  
  // Local state for modals/forms that don't map directly to a model
  itemToDelete: { id: string, type: string } | null = null;
  newModifierParentGroup: ModifierCategory | null = null;
  startingCash = signal<number | null>(null);
  
  // This is a temporary copy for the form to avoid two-way binding directly to the service's signal
  settings = signal<AppSettings | undefined>(undefined);

  // --- LIFECYCLE ---
  constructor() {
    // When settings() from the service changes, update our local copy.
    effect(() => {
        const currentSettings = this.dataService.settings();
        if (currentSettings) {
            this.settings.set(JSON.parse(JSON.stringify(currentSettings)));
        }
    });
  }

  // --- COMPUTED ---
  currentUser = computed(() => this.dataService.currentUser());

  hasPermission(permission: Permission): boolean {
    const user = this.currentUser();
    if (!user) return false;
    return user.isAdmin || user.permissions.includes(permission);
  }

  sidebarNavItems = computed(() => [
    { id: 'orders', label: 'Pedidos', icon: '🛒', permission: 'access_orders' },
    { id: 'cash_register', label: 'Caixa Diário', icon: '💰', permission: 'access_cash_register' },
    { id: 'finance', label: 'Financeiro', icon: '📊', permission: 'access_finance' },
    { id: 'products', label: 'Produtos', icon: '🍔', permission: 'access_products' },
    // FIX: Add Clients nav item.
    { id: 'clients', label: 'Clientes', icon: '👥', permission: 'access_clients' },
    { id: 'modifiers', label: 'Adicionais', icon: '✨', permission: 'access_modifiers' },
    { id: 'categories', label: 'Categorias', icon: '📚', permission: 'access_categories' },
    { id: 'tables', label: 'Mesas', icon: '🪑', permission: 'access_tables' },
    { id: 'delivery', label: 'Áreas de Entrega', icon: '🚚', permission: 'access_delivery' },
    { id: 'settings', label: 'Configurações', icon: '⚙️', permission: 'access_settings' },
    { id: 'backup', label: 'Backup / Restauração', icon: '💾', permission: 'access_backup' },
  ].filter(item => this.hasPermission(item.permission as Permission)));

  changeAdminView(view: AdminView) {
    this.activeAdminView.set(view);
    this.isSidebarOpen.set(false);
  }

  // Order Status Columns
  pendingOrders = computed(() => this.dataService.orders().filter(o => o.isOnlineOrder && o.status === 'pending').sort((a,b) => a.timestamp - b.timestamp));
  confirmedOrders = computed(() => this.dataService.orders().filter(o => o.isOnlineOrder && o.status === 'accepted').sort((a,b) => a.timestamp - b.timestamp));
  preparingOrders = computed(() => this.dataService.orders().filter(o => o.isOnlineOrder && o.status === 'preparing').sort((a,b) => a.timestamp - b.timestamp));
  awaitingDeliveryOrders = computed(() => this.dataService.orders().filter(o => o.isOnlineOrder && o.status === 'awaiting_delivery').sort((a,b) => a.timestamp - b.timestamp));
  outForDeliveryOrders = computed(() => this.dataService.orders().filter(o => o.isOnlineOrder && o.status === 'out_for_delivery').sort((a,b) => a.timestamp - b.timestamp));
  
  groupedModifiers = computed(() => {
    const groups = this.dataService.modifierCategories();
    const allModifiers = this.dataService.toppings();
    return groups.map(group => ({
      ...group,
      modifiers: allModifiers.filter(m => m.modifierCategoryId === group.id)
    }));
  });
  
  accountsReceivable = computed(() => this.dataService.orders().filter(o => o.paymentMethod === 'fiado' && o.paymentStatus === 'unpaid'));

  // FIX: Add computed signal for ranked clients.
  rankedClients = computed(() => {
    const period = this.loyaltyPeriod();
    const now = Date.now();
    const periodStart = period > 0 ? now - period * 24 * 60 * 60 * 1000 : 0;

    const relevantOrders = this.dataService.orders().filter(o => o.timestamp >= periodStart && o.clientId);

    const clientStats: Record<string, { client: Client, totalSpent: number, orderCount: number }> = {};

    for (const order of relevantOrders) {
      if (order.clientId) {
        if (!clientStats[order.clientId]) {
          const client = this.dataService.clients().find(c => c.id === order.clientId);
          if (client) {
            clientStats[order.clientId] = { client, totalSpent: 0, orderCount: 0 };
          }
        }
        if (clientStats[order.clientId]) {
          clientStats[order.clientId].totalSpent += order.total;
          clientStats[order.clientId].orderCount += 1;
        }
      }
    }
    
    return Object.values(clientStats).sort((a, b) => b.totalSpent - a.totalSpent);
  });

  // --- MODAL & FORM HANDLING ---
  openModal(type: ModalType) { this.activeModal.set(type); }
  closeModal() {
    this.activeModal.set('none');
    this.itemToDelete = null;
    this.newModifierParentGroup = null;
    this.editingProduct.set(null);
    this.editingCategory.set(null);
    this.editingModifierGroup.set(null);
    this.editingModifier.set(null);
    this.editingDeliveryZone.set(null);
    this.editingTable.set(null);
    this.editingUser.set(null);
    this.editingExpense.set(null);
    this.editingPayable.set(null);
    this.viewingOrder.set(null);
    this.editingClient.set(null);
    this.generatingCouponForClient.set(null);
  }

  // --- CRUD ACTIONS ---
  
  // Generic open/save/delete for simple models
  startNew(type: 'category' | 'modifier_group' | 'delivery_zone' | 'user' | 'expense' | 'payable' | 'table' | 'client') {
    if (type === 'category') { this.editingCategory.set({ id: uuidv4(), name: '' }); }
    if (type === 'modifier_group') { this.editingModifierGroup.set({ id: uuidv4(), name: '', isRequired: false, maxSelection: 1 }); }
    if (type === 'delivery_zone') { this.editingDeliveryZone.set({ id: uuidv4(), neighborhood: '', fee: 0 }); }
    if (type === 'table') { this.editingTable.set({ id: uuidv4(), name: '', status: 'available', currentOrderId: null }); }
    if (type === 'user') { this.editingUser.set({ id: uuidv4(), name: '', password: '', isAdmin: false, permissions: [] }); }
    if (type === 'expense') { this.editingExpense.set({ id: uuidv4(), description: '', amount: 0, date: new Date().toISOString().split('T')[0] }); }
    if (type === 'payable') { this.editingPayable.set({ id: uuidv4(), description: '', amount: 0, dueDate: new Date().toISOString().split('T')[0], isPaid: false }); }
    if (type === 'client') { this.editingClient.set({ id: uuidv4(), name: '', phone: '', address: '', neighborhood: '' }); }
    this.openModal(type as ModalType);
  }

  editItem(item: any, type: ModalType) {
    if (type === 'category') this.editingCategory.set({ ...item });
    if (type === 'modifier_group') this.editingModifierGroup.set({ ...item });
    if (type === 'delivery_zone') this.editingDeliveryZone.set({ ...item });
    if (type === 'table') this.editingTable.set({ ...item });
    if (type === 'user') this.editingUser.set({ ...item });
    if (type === 'expense') this.editingExpense.set({ ...item });
    if (type === 'payable') this.editingPayable.set({ ...item });
    // FIX: Corrected typo from `this.editing` to `this.editingClient`.
    if (type === 'client') this.editingClient.set({ ...item });
    this.openModal(type);
  }

  saveItem(type: ModalType) {
    if (type === 'category') this.dataService.saveCategory(this.editingCategory()!);
    if (type === 'modifier_group') this.dataService.saveModifierCategory(this.editingModifierGroup()!);
    if (type === 'delivery_zone') this.dataService.saveDeliveryZone(this.editingDeliveryZone()!);
    if (type === 'table') this.dataService.saveTable(this.editingTable()!);
    if (type === 'user') this.dataService.saveUser(this.editingUser()!);
    if (type === 'expense') this.dataService.saveExpense(this.editingExpense()!);
    if (type === 'payable') this.dataService.saveAccountPayable(this.editingPayable()!);
    if (type === 'client') this.dataService.saveClient(this.editingClient()!);
    this.closeModal();
  }

  confirmDelete(id: string, type: 'product' | 'category' | 'modifier_group' | 'modifier' | 'delivery_zone' | 'user' | 'expense' | 'payable' | 'table' | 'client') {
    this.itemToDelete = { id, type };
    this.openModal('none'); // Close any other modal
    // Re-open implicitly by setting itemToDelete
  }

  executeDelete() {
    if (!this.itemToDelete) return;
    const { id, type } = this.itemToDelete;
    if (type === 'product') this.dataService.deleteProduct(id);
    if (type === 'category') this.dataService.deleteCategory(id);
    if (type === 'modifier_group') this.dataService.deleteModifierCategory(id);
    if (type === 'modifier') this.dataService.deleteModifier(id);
    if (type === 'delivery_zone') this.dataService.deleteDeliveryZone(id);
    if (type === 'table') this.dataService.deleteTable(id);
    if (type === 'user') this.dataService.deleteUser(id);
    if (type === 'expense') this.dataService.deleteExpense(id);
    if (type === 'payable') this.dataService.deleteAccountPayable(id);
    if (type === 'client') this.dataService.deleteClient(id);
    this.closeModal();
  }
  
  // Product specific
  startNewProduct() {
    this.editingProduct.set({ id: uuidv4(), name: '', basePrice: 0, cost: 0, categoryId: this.dataService.categories()[0]?.id, modifierCategoryIds: [], productSpecificSizes: [] });
    this.openModal('product');
  }
  editProduct(product: Product) {
    this.editingProduct.set(JSON.parse(JSON.stringify(product))); // Deep copy
    this.openModal('product');
  }
  saveProduct() {
    if (this.editingProduct()) {
      this.dataService.saveProduct(this.editingProduct()!);
      this.closeModal();
    }
  }
  toggleModifierCategoryForProduct(groupId: string, event: Event) {
    const isChecked = (event.target as HTMLInputElement).checked;
    this.editingProduct.update(p => {
      if (!p) return null;
      const currentIds = p.modifierCategoryIds || [];
      if (isChecked) {
        return { ...p, modifierCategoryIds: [...currentIds, groupId] };
      } else {
        return { ...p, modifierCategoryIds: currentIds.filter(id => id !== groupId) };
      }
    });
  }
  addProductSpecificSize() {
    this.editingProduct.update(p => {
      if (!p) return null;
      const sizes = p.productSpecificSizes || [];
      return { ...p, productSpecificSizes: [...sizes, { id: uuidv4(), name: '', price: 0, cost: 0 }] };
    });
  }
  removeProductSpecificSize(index: number) {
    this.editingProduct.update(p => {
      if (!p) return null;
      return { ...p, productSpecificSizes: p.productSpecificSizes.filter((_, i) => i !== index) };
    });
  }
   onProductImageChange(event: Event) {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        this.editingProduct.update(p => p ? { ...p, imageUrl: e.target?.result as string } : null);
      };
      reader.readAsDataURL(file);
    }
  }

  // Modifier specific
  startNewModifier(parentGroup: ModifierCategory) {
    this.newModifierParentGroup = parentGroup;
    this.editingModifier.set({ id: uuidv4(), name: '', price: 0, cost: 0, modifierCategoryId: parentGroup.id });
    this.openModal('modifier');
  }
  editModifier(modifier: Modifier) {
    this.editingModifier.set({ ...modifier });
    this.openModal('modifier');
  }
  saveModifier() {
    if (this.editingModifier()) {
      this.dataService.saveModifier(this.editingModifier()!);
      this.closeModal();
    }
  }

  // User specific
  toggleUserIsAdmin(event: Event) {
    const isChecked = (event.target as HTMLInputElement).checked;
    this.editingUser.update(u => u ? { ...u, isAdmin: isChecked } : null);
  }
  togglePermission(permission: Permission, event: Event) {
    const isChecked = (event.target as HTMLInputElement).checked;
    this.editingUser.update(u => {
      if (!u) return null;
      const currentPermissions = u.permissions || [];
      if (isChecked) {
        return { ...u, permissions: [...currentPermissions, permission] };
      } else {
        return { ...u, permissions: currentPermissions.filter(p => p !== permission) };
      }
    });
  }

  // --- VIEW-SPECIFIC LOGIC ---
  getCategoryName(id: string) { return this.dataService.categories().find(c => c.id === id)?.name; }
  
  // Orders
  acceptOrder(order: Order) { this.dataService.updateOrderStatus(order.id, 'accepted'); }
  cancelOrder(order: Order) { this.dataService.updateOrderStatus(order.id, 'cancelled'); }
  sendForDelivery(order: Order) { this.dataService.updateOrderStatus(order.id, 'out_for_delivery'); }
  markAsDelivered(order: Order) { this.dataService.updateOrderStatus(order.id, 'delivered'); }
  viewOrder(order: Order) { this.viewingOrder.set(order); this.openModal('view_order'); }
  
  // Cash Register
  openCashRegisterModal() { this.startingCash.set(null); this.openModal('open_cash_register'); }
  handleOpenCashRegister() { if(this.startingCash() !== null) { this.dataService.openCashRegister(this.startingCash()!); this.closeModal(); }}
  handleCloseCashRegister() { this.dataService.closeCashRegister(); this.closeModal(); }
  getPaymentStatusText(status: PaymentStatus) { return this.paymentStatuses.find(s => s.key === status)?.text ?? 'N/A'; }
  readonly paymentStatuses = [{key: 'pending', text: 'Pendente'}, {key: 'paid', text: 'Pago'}, {key: 'unpaid', text: 'Não Pago'}];
  
  // Finance
  togglePayableStatus(payable: AccountPayable) { this.dataService.toggleAccountPaidStatus(payable.id, 'payable'); }
  markReceivableAsPaid(order: Order) { this.dataService.updateOrderPaymentStatus(order.id, 'paid'); }
  
  // Settings
  saveSettings() { if (this.settings()) { this.dataService.updateSettings(this.settings()!); }}
  
  // Settings - Images
  onLogoChange(event: Event) {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        this.settings.update(s => s ? { ...s, logoUrl: e.target?.result as string } : s);
      };
      reader.readAsDataURL(file);
    }
  }

  onBannerChange(event: Event) {
     const file = (event.target as HTMLInputElement).files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        this.settings.update(s => s ? { ...s, bannerUrl: e.target?.result as string } : s);
      };
      reader.readAsDataURL(file);
    }
  }

  addPromoBanner(event: Event) {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const newBanner = e.target?.result as string;
        this.settings.update(s => s ? { ...s, promoBanners: [...s.promoBanners, newBanner] } : s);
      };
      reader.readAsDataURL(file);
    }
  }

  removePromoBanner(index: number) {
    this.settings.update(s => s ? { ...s, promoBanners: s.promoBanners.filter((_, i) => i !== index) } : s);
  }

  // Backup
  handleExport() {
    const data = this.dataService.exportData();
    const blob = new Blob([data], { type: 'application/json' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `backup_acai_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    window.URL.revokeObjectURL(url);
  }

  handleImport(event: Event) {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const json = e.target?.result as string;
          this.dataService.importData(json);
          alert('Dados importados com sucesso!');
          // Maybe force a reload or navigate away to ensure all states are fresh
          window.location.reload(); 
        } catch (error) {
          alert('Erro ao ler o arquivo de backup. Verifique se o arquivo é válido.');
          console.error(error);
        }
      };
      reader.readAsText(file);
    }
  }

  getToppingNames(toppings: CartTopping[]): string {
    if (!toppings || toppings.length === 0) return '';
    return toppings.map(t => t.topping.name).join(', ');
  }

  // Clients
  openCouponModal(client: Client) {
    this.generatingCouponForClient.set(client);
    this.newCouponDetails.set({ type: 'fixed', value: 0 });
    this.openModal('coupon');
  }

  generateCoupon() {
    const client = this.generatingCouponForClient();
    const details = this.newCouponDetails();
    if (!client || details.value <= 0) return;

    const newCoupon: Coupon = {
      id: uuidv4(),
      code: `${client.name.split(' ')[0].toUpperCase()}${Math.floor(Math.random() * 1000)}`,
      discountType: details.type,
      value: details.value,
      isUsed: false,
      clientId: client.id,
    };
    
    this.dataService.saveCoupon(newCoupon);
    alert(`Cupom "${newCoupon.code}" gerado para ${client.name}!`);
    this.closeModal();
  }
}
