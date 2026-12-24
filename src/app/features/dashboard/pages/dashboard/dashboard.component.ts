import { Component, inject, signal } from '@angular/core';
import { IonContent } from '@ionic/angular';
import { DashboardService, MonthlySummary } from '../../../../core/services/dashboard.service';
import { HouseholdService } from '../../../../core/services/household.service';
import { CentyaLoaderComponent } from '../../../../shared/components/centya-loader/centya-loader.component';

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss'],
  imports: [IonContent, CentyaLoaderComponent],
})
export class DashboardComponent {
  private readonly householdService = inject(HouseholdService);
  private readonly dashboardService = inject(DashboardService);

  summary = signal<MonthlySummary | null>(null);
  loading = signal(true);
  error = signal('');
  noHousehold = signal(false);

  ionViewWillEnter(): void {
    this.loadDashboard();
  }
  
  loadDashboard(): void {
    this.loading.set(true);
    this.error.set('');
    this.noHousehold.set(false);

    this.householdService.getHouseholds().subscribe({
      next: (response) => {
        const household = response.households[0];

        if (!household) {
          this.noHousehold.set(true);
          this.loading.set(false);
          return;
        }

        const now = new Date();
        const year = now.getFullYear();
        const month = now.getMonth() + 1;

        this.dashboardService
          .getMonthlySummary(household.id, year, month)
          .subscribe({
            next: (dashboardResponse) => {
              this.summary.set(dashboardResponse.summary);
              this.loading.set(false);
            },
            error: (error) => {
              console.error('Error consultando el resumen financiero:', error);
              this.error.set('No fue posible consultar el resumen financiero.');
              this.loading.set(false);
            },
          });
      },
      error: (error) => {
        console.error('Error consultando los hogares:', error);
        this.error.set('No fue posible consultar el hogar.');
        this.loading.set(false);
      },
    });
  }

  formatCurrency(value: number): string {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      maximumFractionDigits: 0,
    }).format(value);
  }

  formatPercentage(value: number): string {
    return new Intl.NumberFormat('es-CO', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 1,
    }).format(value);
  }

  getPeriodLabel(): string {
    const period = this.summary()?.period;

    if (!period) {
      return '';
    }

    const date = new Date(period.year, period.month - 1, 1);

    const month = new Intl.DateTimeFormat('es-CO', {
      month: 'long',
    }).format(date);

    return `${month.charAt(0).toUpperCase()}${month.slice(1)} ${period.year}`;
  }

  getUsageProgress(): number {
    const usage = this.summary()?.usagePercentage ?? 0;

    return Math.min(Math.max(usage, 0), 100);
  }

  getCategoryPercentage(total: number): number {
    const expenses = this.summary()?.expenses.total ?? 0;

    if (expenses <= 0) {
      return 0;
    }

    return Math.min((total / expenses) * 100, 100);
  }

  getProfileInitials(): string {
    const name = this.summary()?.currentMember.displayName ?? '';

    return name
      .split(' ')
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase())
      .slice(0, 2)
      .join('');
  }
}
