import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { AppSettings } from '../models/product.model';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private platformId = inject(PLATFORM_ID);

  applyTheme(settings: AppSettings | undefined) {
    if (!isPlatformBrowser(this.platformId) || !settings) return;

    const root = document.documentElement;
    root.style.setProperty('--primary-color', settings.primaryColor);
    root.style.setProperty('--primary-color-hover', settings.primaryColorHover);
    root.style.setProperty('--primary-color-light-tint', settings.primaryColorLightTint);
    root.style.setProperty('--accent-color', settings.accentColor);
    root.style.setProperty('--text-color-on-primary', settings.textColorOnPrimary);
    root.style.setProperty('--background-color-page', settings.backgroundColorPage);
    root.style.setProperty('--background-color-card', settings.backgroundColorCard);
    root.style.setProperty('--text-color-primary', settings.textColorPrimary);
    root.style.setProperty('--text-color-secondary', settings.textColorSecondary);
    root.style.setProperty('--border-color', settings.borderColor);
    
    // Set text colors on body for global scope
    document.body.style.backgroundColor = settings.backgroundColorPage;
    document.body.style.color = settings.textColorPrimary;
  }
}
