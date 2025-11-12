import { ChangeDetectionStrategy, Component, output, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DataService } from '../../services/data.service';

type View = 'menu' | 'pos' | 'admin' | 'kitchen' | 'tables' | 'track';

@Component({
  selector: 'Landing',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="relative w-full h-full flex flex-col items-center justify-center p-4 text-center overflow-hidden">
      <!-- Background Image -->
      <div class="absolute inset-0 z-0">
        <img [src]="dataService.settings()?.bannerUrl" alt="Banner da loja" class="w-full h-full object-cover opacity-20">
        <div class="absolute inset-0 bg-gradient-to-t from-backgroundColorPage via-backgroundColorPage/80 to-transparent"></div>
      </div>
      
      <!-- Content -->
      <div class="relative z-10 flex flex-col items-center">
        @if(dataService.settings(); as settings) {
          <img [src]="settings.logoUrl" alt="Logo da Loja" class="w-32 h-32 md:w-48 md:h-48 rounded-full object-cover shadow-lg border-4 border-white mb-6">
          <h1 class="text-4xl md:text-6xl font-extrabold text-textColorPrimary drop-shadow-md" [style.color]="settings.primaryColor">
            {{ settings.storeName }}
          </h1>
          <p class="mt-4 text-lg md:text-xl text-textColorSecondary max-w-2xl">
            {{ settings.greetingMessage }}
          </p>
          
          <div class="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 w-full max-w-4xl">
            <button (click)="viewChange.emit('menu')" class="flex flex-col items-center justify-center p-6 bg-backgroundColorCard rounded-lg shadow-md hover:shadow-lg transition-shadow transform hover:-translate-y-1"
              [style.--hover-color]="settings.primaryColorLightTint">
              <span class="text-5xl mb-2">🍦</span>
              <h2 class="text-xl font-bold text-textColorPrimary">Cardápio Digital</h2>
              <p class="text-sm text-textColorSecondary mt-1">Veja nossos produtos e faça seu pedido online!</p>
            </button>
            
            <button (click)="viewChange.emit('pos')" class="flex flex-col items-center justify-center p-6 bg-backgroundColorCard rounded-lg shadow-md hover:shadow-lg transition-shadow transform hover:-translate-y-1"
              [style.--hover-color]="settings.primaryColorLightTint">
              <span class="text-5xl mb-2">💻</span>
              <h2 class="text-xl font-bold text-textColorPrimary">Área do Lojista</h2>
              <p class="text-sm text-textColorSecondary mt-1">Acesse o PDV, admin, cozinha e mesas.</p>
            </button>
            
            <button (click)="viewChange.emit('track')" class="flex flex-col items-center justify-center p-6 bg-backgroundColorCard sm:col-span-2 lg:col-span-1 rounded-lg shadow-md hover:shadow-lg transition-shadow transform hover:-translate-y-1"
              [style.--hover-color]="settings.primaryColorLightTint">
              <span class="text-5xl mb-2">🛵</span>
              <h2 class="text-xl font-bold text-textColorPrimary">Acompanhar Pedido</h2>
              <p class="text-sm text-textColorSecondary mt-1">Já pediu? Veja o status do seu pedido aqui.</p>
            </button>
          </div>
        }
      </div>
    </div>
  `,
  styles: [`
    button:hover {
      background-color: var(--hover-color);
    }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LandingComponent {
  dataService = inject(DataService);
  viewChange = output<View>();
}
