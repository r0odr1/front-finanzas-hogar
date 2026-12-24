import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { forkJoin } from 'rxjs';
import { IonContent } from '@ionic/angular';
import { HouseholdService } from '../../../../core/services/household.service';
import { Movement, MovementService } from '../../../../core/services/movement.service';
import { MonthlyIncomeEntry, MonthlyIncomeService } from '../../../../core/services/monthly-income.service';
import { CentyaLoaderComponent } from '../../../../shared/components/centya-loader/centya-loader.component';

type DetailItem =
  | {
      kind: 'MOVEMENT';
      movement: Movement;
    }
  | {
      kind: 'MONTHLY_INCOME';
      income: MonthlyIncomeEntry;
    };

@Component({
  selector: 'app-movement-detail',
  templateUrl: './movement-detail.component.html',
  styleUrls: ['./movement-detail.component.scss'],
  imports: [IonContent, CentyaLoaderComponent],
})
export class MovementDetailComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly householdService = inject(HouseholdService);
  private readonly movementService = inject(MovementService);
  private readonly monthlyIncomeService = inject(MonthlyIncomeService);

  detail = signal<DetailItem | null>(null);
  loading = signal(true);
  error = signal('');
  currentMemberId = '';

  private readonly kind = this.route.snapshot.queryParamMap.get('kind');
  private readonly itemId = this.route.snapshot.queryParamMap.get('id');
  private readonly year = Number(this.route.snapshot.queryParamMap.get('year'));
  private readonly month = Number(this.route.snapshot.queryParamMap.get('month'));

  ionViewWillEnter(): void {
    this.loadDetail();
  }

  private loadDetail(): void {
    this.loading.set(true);
    this.error.set('');

    if (
      (this.kind !== 'MOVEMENT' && this.kind !== 'MONTHLY_INCOME') ||
      !this.itemId ||
      !Number.isInteger(this.year) ||
      !Number.isInteger(this.month)
    ) {
      this.error.set('El detalle solicitado no es válido.');
      this.loading.set(false);
      return;
    }

    this.householdService.getHouseholds().subscribe({
      next: (response) => {
        const household = response.households[0];

        if (!household) {
          this.error.set('No se encontró un hogar asociado.');
          this.loading.set(false);
          return;
        }

        forkJoin({
          movements: this.movementService.getMovements(
            household.id,
            this.year,
            this.month,
          ),
          monthlyIncomes: this.monthlyIncomeService.getMonthlyIncomes(
            household.id,
            this.year,
            this.month,
          ),
          catalogs: this.movementService.getCatalogs(household.id),
        }).subscribe({
          next: ({ movements, monthlyIncomes }) => {
            if (this.kind === 'MOVEMENT') {
              const movement = movements.movements.find(
                (item) => item.id === this.itemId,
              );

              if (!movement) {
                this.error.set('No se encontró el movimiento.');
                this.loading.set(false);
                return;
              }

              this.detail.set({
                kind: 'MOVEMENT',
                movement,
              });
            }

            if (this.kind === 'MONTHLY_INCOME') {
              const income = monthlyIncomes.entries.find(
                (item) => item.id === this.itemId,
              );

              if (!income) {
                this.error.set('No se encontró el ingreso mensual.');
                this.loading.set(false);
                return;
              }

              this.detail.set({
                kind: 'MONTHLY_INCOME',
                income,
              });
            }

            this.loading.set(false);
          },
          error: (error) => {
            console.error('Error consultando detalle:', error);
            this.error.set('No fue posible consultar el detalle.');
            this.loading.set(false);
          },
        });
      },
      error: (error) => {
        console.error('Error consultando hogar:', error);
        this.error.set('No fue posible consultar el hogar.');
        this.loading.set(false);
      },
    });
  }

  goBack(): void {
    this.router.navigate(['/tabs/movements']);
  }

  isOwnMovement(movement: Movement): boolean {
    return movement.member.id === this.currentMemberId;
  }

  editMovement(movement: Movement): void {
    this.router.navigate(['/tabs/register'], {
      queryParams: {
        movementId: movement.id,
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

  formatDate(value: string): string {
    return new Intl.DateTimeFormat('es-CO', {
      dateStyle: 'long',
      timeStyle: 'short',
    }).format(new Date(value));
  }

  getSourceLabel(source: Movement['source'] | MonthlyIncomeEntry['source']): string {
    const labels: Record<Movement['source'], string> = {
      APP: 'App',
      TELEGRAM: 'Telegram',
      EXCEL: 'Excel',
      MIGRATION: 'Histórico',
    };

    return labels[source];
  }
}