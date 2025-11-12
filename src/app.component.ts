import { Component, signal, inject, ChangeDetectionStrategy, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DataService } from './services/data.service';
import { ThemeService } from './services/theme.service';
import { Product, Order } from './models/product.model';

// Component Imports
import { HeaderComponent } from './components/header/header.component';
import { MenuComponent } from './components/menu/menu.component';
import { ProductModalComponent } from './components/product-modal/product-modal.component';
import { CheckoutModalComponent } from './components/checkout-modal/checkout-modal.component';
import { LandingComponent } from './components/landing/landing.component';
import { PosLoginModalComponent } from './components/pos-login-modal/pos-login-modal.component';
import { AdminComponent } from './components/admin/admin.component';
import { PosComponent } from './components/pos/pos.component';
import { OrderTrackingComponent } from './components/order-tracking/order-tracking.component';
import { KitchenComponent } from './components/kitchen/kitchen.component';
import { TablesComponent } from './components/tables/tables.component';
import { MasterAdminComponent } from './components/master-admin/master-admin.component';
import { PaymentModalComponent, OrderPaymentData, PaymentSuccessData } from './components/payment-modal/payment-modal.component';
import { ReceiptModalComponent } from './components/receipt-modal/receipt-modal.component';

type View = 'menu' | 'pos' | 'admin' | 'master_admin' | 'kitchen' | 'landing' | 'tables' | 'track';
type Modal = 'none' | 'product' | 'checkout' | 'pos_login' | 'payment';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule,
    HeaderComponent,
    MenuComponent,
    ProductModalComponent,
    CheckoutModalComponent,
    LandingComponent,
    PosLoginModalComponent,
    AdminComponent,
    PosComponent,
    OrderTrackingComponent,
    KitchenComponent,
    TablesComponent,
    MasterAdminComponent,
    PaymentModalComponent,
    ReceiptModalComponent,
  ],
  template: `
    <div class="h-screen w-screen bg-backgroundColorPage text-textColorPrimary antialiased overflow-hidden">
      <Header 
        [currentView]="activeView()"
        (viewChange)="handleViewChange($event)"
      ></Header>

      <main class="h-[calc(100vh-64px)] overflow-y-auto">
        @switch (activeView()) {
          @case ('landing') {
            <Landing (viewChange)="handleViewChange($event)"></Landing>
          }
          @case ('menu') {
            <Menu (productSelect)="handleProductSelect($event)" (showCheckout)="handleShowCheckout()" (viewChange)="handleViewChange($event)"></Menu>
          }
          @case ('pos') {
             <Pos 
                (requestPayment)="handlePaymentRequest($event)" 
                (viewChange)="handleViewChange($event)"
                (productSelect)="handleProductSelect($event)"
             ></Pos>
          }
          @case ('admin') {
            <Admin></Admin>
          }
          @case ('master_admin') {
            <MasterAdmin></MasterAdmin>
          }
           @case ('kitchen') {
            <Kitchen></Kitchen>
          }
          @case ('tables') {
            <Tables (viewChange)="handleViewChange($event)" (requestPayment)="handlePaymentRequest($event)"></Tables>
          }
          @case ('track') {
            <OrderTracking (viewChange)="handleViewChange($event)"></OrderTracking>
          }
        }
      </main>

      <!-- Modals -->
      @if (activeModal() !== 'none') {
        <div class="fixed inset-0 bg-black bg-opacity-50 z-40" (click)="closeModal()"></div>
      }

      @if (activeModal() === 'product' && selectedProduct()) {
        <ProductModal 
          [product]="selectedProduct()!" 
          (closeModal)="closeModal()"
          (addToCart)="closeModal()"
        ></ProductModal>
      }
      
      @if (activeModal() === 'checkout') {
        <CheckoutModal (close)="closeModal()"></CheckoutModal>
      }

      @if (activeModal() === 'pos_login') {
        <PosLoginModal 
          (close)="closeModal()" 
          (loginSuccess)="handleLoginSuccess()"
          (navigateTo)="handleNavigateTo($event)"
        ></PosLoginModal>
      }
      
      @if (activeModal() === 'payment' && paymentRequestData()) {
        <PaymentModal 
          [orderData]="paymentRequestData()!.orderData"
          (close)="closeModal()"
          (paymentSuccess)="handlePaymentSuccess($event)"
        ></PaymentModal>
      }

      @if (receiptOrder()) {
        <ReceiptModal 
          [order]="receiptOrder()!"
          (close)="closeReceiptModal()"
        ></ReceiptModal>
      }

    </div>
  `,
  styles: [':host { display: block; }'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppComponent {
  dataService = inject(DataService);
  themeService = inject(ThemeService);

  activeView = signal<View>('landing');
  activeModal = signal<Modal>('none');
  
  selectedProduct = signal<Product | null>(null);
  
  paymentRequestData = signal<{ orderData: OrderPaymentData, onConfirm: (paymentData: PaymentSuccessData) => Order | void } | null>(null);
  receiptOrder = signal<Order | null>(null);
  
  isLoggedIn = this.dataService.isUserLoggedIn;

  constructor() {
    this.themeService.applyTheme(this.dataService.settings());
    effect(() => {
        const user = this.dataService.currentUser();
        if (user?.isMasterAdmin) {
            this.activeView.set('master_admin');
        } else if (!user) {
            this.activeView.set('landing');
        }
    });
  }

  handleViewChange(view: View) {
    if (view === 'pos' || view === 'admin' || view === 'kitchen' || view === 'tables') {
        if (!this.isLoggedIn()) {
            this.activeModal.set('pos_login');
        } else {
            this.activeView.set(view);
        }
    } else if (view === 'master_admin') {
       const user = this.dataService.currentUser();
       if (user?.isMasterAdmin) {
         this.activeView.set('master_admin');
       } else {
         this.activeModal.set('pos_login');
       }
    } else {
        this.activeView.set(view);
    }
  }

  handleProductSelect(product: Product) {
    this.selectedProduct.set(product);
    this.activeModal.set('product');
  }
  
  handleShowCheckout() {
    this.activeModal.set('checkout');
  }

  handleLoginSuccess() {
    // The PosLoginModalComponent now handles navigation.
  }
  
  handleNavigateTo(view: View) {
    this.activeView.set(view);
    this.activeModal.set('none');
  }
  
  handlePaymentRequest(payload: { orderData: OrderPaymentData, onConfirm: (paymentData: PaymentSuccessData) => Order | void }) {
    this.paymentRequestData.set(payload);
    this.activeModal.set('payment');
  }

  handlePaymentSuccess(paymentData: PaymentSuccessData) {
    const finalizedOrder = this.paymentRequestData()?.onConfirm(paymentData);
    this.closeModal(); // Close payment modal first
    if (finalizedOrder) {
      this.receiptOrder.set(finalizedOrder);
    }
  }

  closeModal() {
    this.activeModal.set('none');
    this.selectedProduct.set(null);
    this.paymentRequestData.set(null);
  }

  closeReceiptModal() {
    this.receiptOrder.set(null);
  }
}