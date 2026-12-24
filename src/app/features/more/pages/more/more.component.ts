import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { IonContent, IonToggle } from '@ionic/angular';
import { AuthService } from '../../../../core/services/auth.service';
import { ThemeService } from '../../../../core/services/theme.service';
import { APP_VERSION } from '../../../../core/config/app-version';

@Component({
  selector: 'app-more',
  templateUrl: './more.component.html',
  styleUrls: ['./more.component.scss'],
  imports: [IonContent, IonToggle],
})
export class MoreComponent {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  readonly themeService = inject(ThemeService);
  readonly appVersion = APP_VERSION;

  logout(): void {
    this.authService.logout();
    this.router.navigateByUrl('/auth/login', { replaceUrl: true });
  }

  goToMonthlyIncomes(): void {
    this.router.navigate(['/tabs/monthly-incomes']);
  }

  goToCategories(): void {
    this.router.navigate(['/tabs/categories']);
  }

  goToBudgets(): void {
    this.router.navigate(['/tabs/budgets']);
  }

  setDarkMode(enabled: boolean): void {
    this.themeService.setDarkMode(enabled);
  }
}