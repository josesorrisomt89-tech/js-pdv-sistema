import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DataService } from '../../services/data.service';
import { Tenant, Plan, User, Permission } from '../../models/product.model';
import { v4 as uuidv4 } from 'uuid';

type MasterAdminView = 'tenants' | 'plans' | 'master_admins';
type ModalType = 'none' | 'tenant' | 'plan' | 'master_admin';

@Component({
  selector: 'MasterAdmin',
  standalone: true,
  template: `<div class="flex h-full bg-[var(--bg-page)] text-[var(--text-primary)] relative">
  <!-- Main Content -->
  <main class="flex-1 p-4 md:p-6 overflow-y-auto">
    <div class="bg-[var(--bg-card)] p-4 rounded-lg shadow-md">
      <div class="border-b border-[var(--border-color)] mb-4">
        <nav class="flex -mb-px space-x-6 overflow-x-auto">
          <button (click)="activeView.set('tenants')" [class.border-[var(--color-primary)]]="activeView() === 'tenants'" [class.text-[var(--color-primary)]]="activeView() === 'tenants'" class="py-3 px-1 border-b-2 font-medium text-sm border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] whitespace-nowrap">Lojas (Inquilinos)</button>
          <button (click)="activeView.set('plans')" [class.border-[var(--color-primary)]]="activeView() === 'plans'" [class.text-[var(--color-primary)]]="activeView() === 'plans'" class="py-3 px-1 border-b-2 font-medium text-sm border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] whitespace-nowrap">Planos de Assinatura</button>
          <button (click)="activeView.set('master_admins')" [class.border-[var(--color-primary)]]="activeView() === 'master_admins'" [class.text-[var(--color-primary)]]="activeView() === 'master_admins'" class="py-3 px-1 border-b-2 font-medium text-sm border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] whitespace-nowrap">Master Admins</button>
        </nav>
      </div>

      @switch (activeView()) {
        @case ('tenants') {
          <div class="flex justify-between items-center mb-6">
            <h1 class="text-3xl font-bold hidden lg:block">Lojas (Inquilinos)</h1>
            <button (click)="startNewTenant()" class="bg-blue-500 text-white font-bold py-2 px-4 rounded-lg hover:bg-blue-600">+ Adicionar Loja</button>
          </div>
          <div class="h-[75vh] overflow-y-auto">
            <table class="w-full text-sm text-left">
              <thead class="bg-[var(--bg-page)] sticky top-0">
                <tr>
                  <th class="p-3">Nome da Loja</th>
                  <th class="p-3">Plano</th>
                  <th class="p-3">Usuário Admin</th>
                  <th class="p-3">Ações</th>
                </tr>
              </thead>
              <tbody>
                @for (tenant of tenantsWithDetails(); track tenant.id) {
                  <tr class="border-b border-[var(--border-color)] last:border-0">
                    <td class="p-3 font-semibold">{{ tenant.name }}</td>
                    <td class="p-3">{{ tenant.planName }}</td>
                    <td class="p-3">{{ tenant.adminUser?.name ?? 'N/A' }}</td>
                    <td class="space-x-2">
                      <button (click)="editTenant(tenant, tenant.adminUser!)" class="text-blue-600 hover:underline">Editar</button>
                      <button (click)="confirmDelete(tenant.id, 'tenant', tenant.name)" class="text-red-600 hover:underline">Excluir</button>
                    </td>
                  </tr>
                } @empty {
                   <tr><td colspan="4" class="text-center p-8 text-[var(--text-secondary)]">Nenhuma loja cadastrada.</td></tr>
                }
              </tbody>
            </table>
          </div>
        }
        @case ('plans') {
          <div class="flex justify-between items-center mb-6">
            <h1 class="text-3xl font-bold hidden lg:block">Planos</h1>
            <button (click)="startNewPlan()" class="bg-blue-500 text-white font-bold py-2 px-4 rounded-lg hover:bg-blue-600">+ Adicionar Plano</button>
          </div>
          <div class="h-[75vh] overflow-y-auto">
            <table class="w-full text-sm text-left">
              <thead class="bg-[var(--bg-page)] sticky top-0">
                <tr>
                  <th class="p-3">Nome do Plano</th>
                  <th class="p-3">Preço</th>
                  <th class="p-3">Permissões</th>
                  <th class="p-3">Ações</th>
                </tr>
              </thead>
              <tbody>
                @for (plan of dataService.plans(); track plan.id) {
                  <tr class="border-b border-[var(--border-color)] last:border-0">
                    <td class="p-3 font-semibold">{{ plan.name }}</td>
                    <td class="p-3">R$ {{ plan.price.toFixed(2) }}</td>
                    <td class="p-3">{{ plan.permissions.length }} permissões</td>
                    <td class="space-x-2">
                      <button (click)="editPlan(plan)" class="text-blue-600 hover:underline">Editar</button>
                      <button (click)="confirmDelete(plan.id, 'plan', plan.name)" class="text-red-600 hover:underline">Excluir</button>
                    </td>
                  </tr>
                } @empty {
                   <tr><td colspan="4" class="text-center p-8 text-[var(--text-secondary)]">Nenhum plano cadastrado.</td></tr>
                }
              </tbody>
            </table>
          </div>
        }
        @case ('master_admins') {
          <div class="flex justify-between items-center mb-6">
            <h1 class="text-3xl font-bold hidden lg:block">Administradores Master</h1>
            <button (click)="startNewMasterAdmin()" class="bg-blue-500 text-white font-bold py-2 px-4 rounded-lg hover:bg-blue-600">+ Adicionar Admin</button>
          </div>
          <div class="h-[75vh] overflow-y-auto">
            <table class="w-full text-sm text-left">
              <thead class="bg-[var(--bg-page)] sticky top-0">
                <tr>
                  <th class="p-3">Nome</th>
                  <th class="p-3">Ações</th>
                </tr>
              </thead>
              <tbody>
                @for (admin of dataService.masterAdminUsers(); track admin.id) {
                  <tr class="border-b border-[var(--border-color)] last:border-0">
                    <td class="p-3 font-semibold">{{ admin.name }}</td>
                    <td class="space-x-2">
                      <button (click)="editMasterAdmin(admin)" class="text-blue-600 hover:underline">Editar</button>
                      <button (click)="confirmDelete(admin.id, 'user', admin.name)" class="text-red-600 hover:underline">Excluir</button>
                    </td>
                  </tr>
                } @empty {
                   <tr><td colspan="2" class="text-center p-8 text-[var(--text-secondary)]">Nenhum admin master cadastrado.</td></tr>
                }
              </tbody>
            </table>
          </div>
        }
      }
    </div>
  </main>
</div>

<!-- MODALS -->
<!-- Delete Confirmation Modal -->
@if (itemToDelete()) {
<div class="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4" (click)="closeModal()">
  <div class="bg-[var(--bg-card)] rounded-lg p-8 shadow-xl text-center" (click)="$event.stopPropagation()">
    <h3 class="text-xl font-bold mb-4">Confirmar Exclusão</h3>
    <p class="text-[var(--text-secondary)] mb-6">Tem certeza que deseja excluir "{{itemToDelete()!.name}}"?<br>Esta ação não pode ser desfeita.</p>
    <div class="flex justify-center gap-4">
      <button (click)="closeModal()" class="bg-slate-200 text-slate-800 font-bold py-2 px-6 rounded-lg hover:bg-slate-300">Cancelar</button>
      <button (click)="executeDelete()" class="bg-red-500 text-white font-bold py-2 px-6 rounded-lg hover:bg-red-600">Excluir</button>
    </div>
  </div>
</div>
}

<!-- Tenant Modal -->
@if(activeModal() === 'tenant' && editingTenant(); as tenant) {
  <div class="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4" (click)="closeModal()">
    <form (ngSubmit)="saveTenant()" class="bg-[var(--bg-card)] rounded-lg shadow-xl w-full max-w-lg" (click)="$event.stopPropagation()">
       <h3 class="text-xl font-bold p-6 border-b border-[var(--border-color)]">{{ tenant.id.startsWith('new') ? 'Nova' : 'Editar' }} Loja</h3>
       <div class="p-6 overflow-y-auto space-y-4 max-h-[70vh]">
          <h4 class="font-semibold">Dados da Loja</h4>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div><label>Nome da Loja</label><input type="text" [(ngModel)]="tenant.name" name="tenantName" required class="w-full p-2 mt-1 border rounded bg-transparent"></div>
            <div><label>Plano</label>
              <select [(ngModel)]="tenant.planId" name="planId" required class="w-full p-2 mt-1 border rounded bg-transparent">
                @for(plan of dataService.plans(); track plan.id) { <option [ngValue]="plan.id">{{plan.name}}</option> }
              </select>
            </div>
          </div>
           <h4 class="font-semibold pt-4 border-t mt-4">Usuário Administrador</h4>
           @if (editingTenantAdminUser(); as adminUser) {
              <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div><label>Nome do Admin</label><input type="text" [(ngModel)]="adminUser.name" name="adminName" required class="w-full p-2 mt-1 border rounded bg-transparent"></div>
                <div><label>Senha do Admin</label><input type="password" [(ngModel)]="adminUser.password" name="adminPassword" required class="w-full p-2 mt-1 border rounded bg-transparent"></div>
              </div>
           }
       </div>
       <div class="flex justify-end gap-4 p-6 border-t border-[var(--border-color)] mt-auto">
          <button type="button" (click)="closeModal()" class="bg-slate-200 text-slate-800 font-bold py-2 px-6 rounded-lg hover:bg-slate-300">Cancelar</button>
          <button type="submit" class="bg-green-500 text-white font-bold py-2 px-6 rounded-lg hover:bg-green-600">Salvar</button>
       </div>
    </form>
  </div>
}

<!-- Plan Modal -->
@if(activeModal() === 'plan' && editingPlan(); as plan) {
  <div class="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4" (click)="closeModal()">
    <form (ngSubmit)="savePlan()" class="bg-[var(--bg-card)] rounded-lg shadow-xl w-full max-w-lg" (click)="$event.stopPropagation()">
       <h3 class="text-xl font-bold p-6 border-b border-[var(--border-color)]">{{ plan.id.startsWith('new') ? 'Novo' : 'Editar' }} Plano</h3>
       <div class="p-6 overflow-y-auto space-y-4 max-h-[70vh]">
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div><label>Nome do Plano</label><input type="text" [(ngModel)]="plan.name" name="planName" required class="w-full p-2 mt-1 border rounded bg-transparent"></div>
            <div><label>Preço Mensal (R$)</label><input type="number" [(ngModel)]="plan.price" name="planPrice" required class="w-full p-2 mt-1 border rounded bg-transparent"></div>
          </div>
           <div>
            <h4 class="font-semibold mb-2">Permissões Incluídas</h4>
            <div class="p-4 border rounded-md bg-[var(--bg-page)] grid grid-cols-2 gap-x-4 gap-y-2">
              @for(perm of allPermissions; track perm.id) {
                <label class="flex items-center gap-2"><input type="checkbox" [checked]="plan.permissions.includes(perm.id)" (change)="togglePermission(perm.id, $event)" class="form-checkbox"> {{perm.label}}</label>
              }
            </div>
          </div>
       </div>
       <div class="flex justify-end gap-4 p-6 border-t border-[var(--border-color)] mt-auto">
          <button type="button" (click)="closeModal()" class="bg-slate-200 text-slate-800 font-bold py-2 px-6 rounded-lg hover:bg-slate-300">Cancelar</button>
          <button type="submit" class="bg-green-500 text-white font-bold py-2 px-6 rounded-lg hover:bg-green-600">Salvar</button>
       </div>
    </form>
  </div>
}

<!-- Master Admin User Modal -->
@if(activeModal() === 'master_admin' && editingMasterAdmin(); as user) {
  <div class="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4" (click)="closeModal()">
    <form (ngSubmit)="saveMasterAdmin()" class="bg-[var(--bg-card)] rounded-lg shadow-xl w-full max-w-md" (click)="$event.stopPropagation()">
       <h3 class="text-xl font-bold p-6 border-b border-[var(--border-color)]">{{ user.id.startsWith('new') ? 'Novo' : 'Editar' }} Admin Master</h3>
       <div class="p-6 space-y-4">
          <div><label>Nome</label><input type="text" [(ngModel)]="user.name" name="userName" required class="w-full p-2 mt-1 border rounded bg-transparent"></div>
          <div><label>Senha</label><input type="password" [(ngModel)]="user.password" name="userPassword" required class="w-full p-2 mt-1 border rounded bg-transparent"></div>
       </div>
       <div class="flex justify-end gap-4 p-6 border-t border-[var(--border-color)] mt-auto">
          <button type="button" (click)="closeModal()" class="bg-slate-200 text-slate-800 font-bold py-2 px-6 rounded-lg hover:bg-slate-300">Cancelar</button>
          <button type="submit" class="bg-green-500 text-white font-bold py-2 px-6 rounded-lg hover:bg-green-600">Salvar</button>
       </div>
    </form>
  </div>
}
`,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule],
})
export class MasterAdminComponent {
  dataService = inject(DataService);

  activeView = signal<MasterAdminView>('tenants');
  activeModal = signal<ModalType>('none');
  
  editingTenant = signal<Tenant | null>(null);
  editingTenantAdminUser = signal<User | null>(null);
  editingPlan = signal<Plan | null>(null);
  editingMasterAdmin = signal<User | null>(null);
  
  itemToDelete = signal<{ id: string, type: string, name: string } | null>(null);
  
  allPermissions: { id: Permission, label: string }[] = [
      { id: 'access_pos', label: 'PDV Local' },
      { id: 'access_orders', label: 'Pedidos' },
      { id: 'access_cash_register', label: 'Caixa Diário' },
      { id: 'access_finance', label: 'Financeiro' },
      { id: 'access_products', label: 'Produtos' },
      { id: 'access_clients', label: 'Clientes' },
      { id: 'access_modifiers', label: 'Adicionais' },
      { id: 'access_categories', label: 'Categorias' },
      { id: 'access_delivery', label: 'Áreas de Entrega' },
      { id: 'access_settings', label: 'Configurações' },
      { id: 'access_kitchen', label: 'Cozinha' },
      { id: 'access_tables', label: 'Mesas' },
      { id: 'access_backup', label: 'Backup' },
  ];

  tenantsWithDetails = computed(() => {
    const tenants = this.dataService.tenants();
    const plans = this.dataService.plans();
    const users = this.dataService.users();
    return tenants.map(tenant => {
      const plan = plans.find(p => p.id === tenant.planId);
      const adminUser = users.find(u => u.id === tenant.adminUserId);
      return {
        ...tenant,
        planName: plan?.name ?? 'N/A',
        adminUser: adminUser
      };
    });
  });

  openModal(type: ModalType) { this.activeModal.set(type); }
  closeModal() {
    this.activeModal.set('none');
    this.itemToDelete.set(null);
    this.editingTenant.set(null);
    this.editingTenantAdminUser.set(null);
    this.editingPlan.set(null);
    this.editingMasterAdmin.set(null);
  }
  
  // Tenant
  startNewTenant() {
    const adminUserId = uuidv4();
    this.editingTenant.set({ id: uuidv4(), name: '', planId: this.dataService.plans()[0]?.id ?? '', adminUserId });
    this.editingTenantAdminUser.set({ id: adminUserId, name: '', password: '', isAdmin: true, isMasterAdmin: false, permissions: [] });
    this.openModal('tenant');
  }

  editTenant(tenant: Tenant, adminUser: User) {
    this.editingTenant.set(JSON.parse(JSON.stringify(tenant)));
    this.editingTenantAdminUser.set(JSON.parse(JSON.stringify(adminUser)));
    this.openModal('tenant');
  }

  saveTenant() {
    if (this.editingTenant() && this.editingTenantAdminUser()) {
      this.dataService.saveTenant(this.editingTenant()!, this.editingTenantAdminUser()!);
      this.closeModal();
    }
  }

  // Plan
  startNewPlan() {
    this.editingPlan.set({ id: uuidv4(), name: '', price: 0, permissions: [] });
    this.openModal('plan');
  }

  editPlan(plan: Plan) {
    this.editingPlan.set(JSON.parse(JSON.stringify(plan)));
    this.openModal('plan');
  }

  savePlan() {
    if (this.editingPlan()) {
      this.dataService.savePlan(this.editingPlan()!);
      this.closeModal();
    }
  }
  
  togglePermission(permission: Permission, event: Event) {
    const isChecked = (event.target as HTMLInputElement).checked;
    this.editingPlan.update(plan => {
      if (!plan) return null;
      const currentPermissions = plan.permissions || [];
      if (isChecked) {
        return { ...plan, permissions: [...currentPermissions, permission] };
      } else {
        return { ...plan, permissions: currentPermissions.filter(p => p !== permission) };
      }
    });
  }

  // Master Admin
  startNewMasterAdmin() {
    this.editingMasterAdmin.set({ id: uuidv4(), name: '', password: '', isAdmin: false, isMasterAdmin: true, permissions: [] });
    this.openModal('master_admin');
  }

  editMasterAdmin(user: User) {
    this.editingMasterAdmin.set(JSON.parse(JSON.stringify(user)));
    this.openModal('master_admin');
  }

  saveMasterAdmin() {
    if (this.editingMasterAdmin()) {
      this.dataService.saveUser(this.editingMasterAdmin()!);
      this.closeModal();
    }
  }

  // Deletion
  confirmDelete(id: string, type: 'tenant' | 'plan' | 'user', name: string) {
    this.itemToDelete.set({ id, type, name });
  }

  executeDelete() {
    const item = this.itemToDelete();
    if (!item) return;
    
    if (item.type === 'tenant') {
      this.dataService.deleteTenant(item.id);
    } else if (item.type === 'plan') {
      this.dataService.deletePlan(item.id);
    } else if (item.type === 'user') {
      this.dataService.deleteUser(item.id);
    }

    this.closeModal();
  }
}
