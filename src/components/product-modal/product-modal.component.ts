import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DataService } from '../../services/data.service';
import { Product, Modifier, CartItem, CartTopping, ModifierCategory } from '../../models/product.model';

@Component({
  selector: 'ProductModal',
  standalone: true,
  template: `<div class="fixed inset-0 bg-black bg-opacity-60 z-40 flex items-center justify-center p-4" (click)="close()">
  <div class="bg-[var(--bg-card)] rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col" (click)="$event.stopPropagation()">
    <!-- Header -->
    <div class="flex justify-between items-center p-6 border-b border-[var(--border-color)]">
      <h2 class="text-2xl font-bold text-[var(--text-primary)]">Monte seu {{ product().name }}</h2>
      <button (click)="close()" class="text-slate-400 hover:text-slate-600">
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="w-8 h-8">
          <path stroke-linecap="round" stroke-linejoin="round" d="M6 18 18 6M6 6l12 12" />
        </svg>
      </button>
    </div>

    <!-- Body -->
    <div class="p-6 overflow-y-auto space-y-6">
      <!-- Tamanhos -->
      @if (sizes().length > 0) {
        <div>
          <h3 class="text-lg font-semibold text-[var(--text-primary)] mb-3">Escolha o tamanho</h3>
          <div class="space-y-2">
            @for (size of sizes(); track size.id) {
              <label class="flex items-center p-4 border rounded-lg cursor-pointer transition-all" [class.border-[var(--color-primary)]]="selectedSize()?.id === size.id" [class.bg-[var(--color-primary-light-tint)]]="selectedSize()?.id === size.id" [class.border-[var(--border-color)]]="selectedSize()?.id !== size.id">
                <input type="radio" name="size" [value]="size.id" [checked]="selectedSize()?.id === size.id" (change)="onSizeChange(size.id)" class="form-radio h-5 w-5 text-[var(--color-primary)] focus:ring-[var(--color-primary)]">
                <span class="ml-4 text-[var(--text-primary)] font-medium">{{ size.name }}</span>
                <span class="ml-auto text-[var(--text-secondary)]">+ R$ {{ size.price.toFixed(2) }}</span>
              </label>
            }
          </div>
        </div>
      }
      
      <!-- Adicionais -->
      @for (category of toppingsByCategory(); track category.id) {
        <div>
          <h3 class="text-lg font-semibold text-[var(--text-primary)] mb-3 flex items-center gap-2">
            {{ category.name }}
            @if(category.isRequired) {
              <span class="text-xs font-medium bg-red-100 text-red-700 px-2 py-0.5 rounded-full">Obrigatório</span>
            }
             @if(category.maxSelection === 1 && !category.isRequired) {
              <span class="text-sm font-normal text-[var(--text-secondary)]">(Escolha 1)</span>
             } @else if (category.maxSelection) {
                <span class="text-sm font-normal text-[var(--text-secondary)]">(Escolha até {{category.maxSelection}})</span>
             }
          </h3>
          <div class="space-y-2">
            @for (topping of category.toppings; track topping.id) {
              <label class="flex items-center p-4 border border-[var(--border-color)] rounded-lg cursor-pointer transition-all has-[:checked]:border-[var(--color-primary)] has-[:checked]:bg-[var(--color-primary-light-tint)]">
                 @if (category.maxSelection === 1) {
                    <input type="radio" [name]="category.id" [value]="topping.id" [checked]="isToppingSelected(topping.id)" (change)="handleToppingChange(topping, category, $event)" class="form-radio h-5 w-5 text-[var(--color-primary)] focus:ring-[var(--color-primary)]">
                 } @else {
                    <input type="checkbox" [name]="topping.id" [checked]="isToppingSelected(topping.id)" (change)="handleToppingChange(topping, category, $event)" class="form-checkbox h-5 w-5 text-[var(--color-primary)] focus:ring-[var(--color-primary)] rounded">
                 }
                <span class="ml-4 text-[var(--text-primary)] font-medium">{{ topping.name }}</span>
                <span class="ml-auto text-[var(--text-secondary)]">+ R$ {{ topping.price.toFixed(2) }}</span>
              </label>
            }
          </div>
        </div>
      }

      <!-- Observações -->
      <div>
        <h3 class="text-lg font-semibold text-[var(--text-primary)] mb-3">Observações</h3>
        <textarea [ngModel]="notes()" (ngModelChange)="notes.set($event)" rows="3" placeholder="Ex: sem granola, com mais leite em pó..." class="w-full p-3 border border-[var(--border-color)] rounded-lg focus:ring-2 focus:ring-[var(--color-primary)] focus:border-[var(--color-primary)] transition bg-transparent text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]"></textarea>
      </div>
    </div>

    <!-- Footer -->
    <div class="p-6 border-t border-[var(--border-color)] mt-auto bg-[var(--bg-page)] rounded-b-2xl">
      <div class="flex flex-col sm:flex-row justify-between items-center gap-4">
        <span class="text-2xl font-bold text-[var(--text-primary)]">Total: R$ {{ itemTotal().toFixed(2) }}</span>
        <button (click)="handleAddToCart()" class="w-full sm:w-auto bg-[var(--color-primary)] text-[var(--color-text-on-primary)] font-bold py-3 px-8 rounded-lg shadow-md hover:bg-[var(--color-primary-hover)] transition-all duration-300 transform hover:scale-105 disabled:bg-slate-400 disabled:cursor-not-allowed" [disabled]="!isSelectionValid()">
          Adicionar ao Carrinho
        </button>
      </div>
    </div>
  </div>
</div>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule],
})
export class ProductModalComponent {
  dataService = inject(DataService);

  product = input.required<Product>();
  closeModal = output<void>();
  addToCart = output<void>();

  sizes = computed(() => {
    const p = this.product();
    if (p?.productSpecificSizes && p.productSpecificSizes.length > 0) {
        return p.productSpecificSizes;
    }
    // Only show global sizes for açaí category
    if (p?.categoryId === 'cat-1') { // Assuming 'cat-1' is Açaí
        return this.dataService.sizes();
    }
    return [];
  });

  selectedSize = signal<Modifier | null>(null);
  selectedToppings = signal<CartTopping[]>([]);
  notes = signal('');

  constructor() {
    effect(() => {
      const availableSizes = this.sizes();
      if(availableSizes.length > 0) {
        this.selectedSize.set(availableSizes[0]);
      } else {
        this.selectedSize.set(null);
      }
    }, { allowSignalWrites: true });
  }

  itemTotal = computed(() => {
    const productPrice = this.product()?.basePrice ?? 0;
    const sizePrice = this.selectedSize()?.price ?? 0;
    const toppingsPrice = this.selectedToppings().reduce((sum, item) => sum + (item.topping.price * item.quantity), 0);
    return productPrice + sizePrice + toppingsPrice;
  });

  itemCost = computed(() => {
    const productCost = this.product()?.cost ?? 0;
    const sizeCost = this.selectedSize()?.cost ?? 0;
    const toppingsCost = this.selectedToppings().reduce((sum, item) => sum + (item.topping.cost * item.quantity), 0);
    return productCost + sizeCost + toppingsCost;
  });

  toppingsByCategory = computed(() => {
    const p = this.product();
    if (!p || !p.modifierCategoryIds) {
      return [];
    }

    const associatedCategoryIds = p.modifierCategoryIds;
    const allCategories = this.dataService.modifierCategories();
    const allToppings = this.dataService.toppings();

    // Filter categories to only those associated with the product
    const relevantCategories = allCategories.filter(cat => associatedCategoryIds.includes(cat.id));
    
    // Map and populate with toppings, then filter out empty categories
    return relevantCategories.map(category => {
      return {
        ...category,
        toppings: allToppings.filter(t => t.modifierCategoryId === category.id)
      };
    }).filter(c => c.toppings.length > 0);
  });
  
  isSelectionValid = computed(() => {
    // Rule 1: If sizes exist, one must be selected.
    if (this.sizes().length > 0 && !this.selectedSize()) {
      return false;
    }

    // Rule 2: All required modifier categories must have a selection.
    const requiredCategories = this.toppingsByCategory().filter(cat => cat.isRequired);
    for (const reqCategory of requiredCategories) {
      // Check if any selected topping belongs to this required category
      const hasSelection = this.selectedToppings().some(st => st.topping.modifierCategoryId === reqCategory.id);
      if (!hasSelection) {
        return false;
      }
    }

    // All validation passed
    return true;
  });

  onSizeChange(sizeId: string) {
    const size = this.sizes().find(s => s.id === sizeId) || null;
    this.selectedSize.set(size);
  }

  isToppingSelected(toppingId: string): boolean {
    return this.selectedToppings().some(t => t.topping.id === toppingId);
  }

  handleToppingChange(topping: Modifier, category: ModifierCategory, event: Event) {
    const isChecked = (event.target as HTMLInputElement).checked;
    const isSingleChoice = category.maxSelection === 1;

    if (isSingleChoice) {
        // First, remove all other toppings from this category
        const toppingsFromThisCategory = this.dataService.toppings().filter(t => t.modifierCategoryId === category.id);
        this.selectedToppings.update(current => 
            current.filter(ct => !toppingsFromThisCategory.some(t => t.id === ct.topping.id))
        );
        // Then, if checked, add the new one
        if (isChecked) {
             this.selectedToppings.update(current => [...current, { topping, quantity: 1 }]);
        }
    } else { // Multi-choice (checkbox)
        if (isChecked) {
            this.selectedToppings.update(current => [...current, { topping, quantity: 1 }]);
        } else {
            this.selectedToppings.update(current => current.filter(ct => ct.topping.id !== topping.id));
        }
    }
  }

  handleAddToCart() {
    if (!this.isSelectionValid()) return;
    
    // For products without sizes, create a default 'Modifier' so CartItem is valid.
    const sizeForCart: Modifier = this.selectedSize() ?? { id: this.product().id + '-default', name: 'Único', price: 0, cost: 0 };

    const cartItem: Omit<CartItem, 'id'> = {
      product: this.product(),
      size: sizeForCart,
      toppings: this.selectedToppings(),
      notes: this.notes(),
      quantity: 1,
      totalPrice: this.itemTotal(),
      totalCost: this.itemCost(),
    };

    this.dataService.addToCart(cartItem);
    this.addToCart.emit();
    this.closeModal.emit();
  }

  close() {
    this.closeModal.emit();
  }
}