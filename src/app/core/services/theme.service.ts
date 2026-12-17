import { Injectable, signal } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class ThemeService {
  private readonly storageKey = 'finanzas_dark_mode';

  readonly darkMode = signal(false);

  initialize(): void {
    const storedTheme = localStorage.getItem(this.storageKey);
    const enabled = storedTheme === 'true';

    this.darkMode.set(enabled);
    this.applyTheme(enabled);
  }

  setDarkMode(enabled: boolean): void {
    this.darkMode.set(enabled);
    localStorage.setItem(this.storageKey, String(enabled));
    this.applyTheme(enabled);
  }

  toggleDarkMode(): void {
    this.setDarkMode(!this.darkMode());
  }

  private applyTheme(enabled: boolean): void {
    document.documentElement.classList.toggle(
      'ion-palette-dark',
      enabled,
    );
  }
}