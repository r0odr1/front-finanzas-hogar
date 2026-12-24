import { Component, inject, signal } from '@angular/core';
import { forkJoin } from 'rxjs';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import {
  AlertController,
  IonContent,
  IonItem,
  IonSelect,
  IonSelectOption,
} from '@ionic/angular';
import { HouseholdService } from '../../../../core/services/household.service';
import { Movement, MovementCatalogsResponse, MovementService } from '../../../../core/services/movement.service';
import { MonthlyIncome, MonthlyIncomeEntry, MonthlyIncomeService } from '../../../../core/services/monthly-income.service';
import { CentyaLoaderComponent } from '../../../../shared/components/centya-loader/centya-loader.component';

type ActivityItem =
  | {
      kind: 'MOVEMENT';
      date: string;
      movement: Movement;
    }
  | {
      kind: 'MONTHLY_INCOME';
      date: string;
      income: MonthlyIncomeEntry;
    };

@Component({
  selector: 'app-movements',
  templateUrl: './movements.component.html',
  styleUrls: ['./movements.component.scss'],
  imports: [
    FormsModule,
    IonContent,
    IonItem,
    IonSelect,
    IonSelectOption,
    CentyaLoaderComponent,
  ],
})
export class MovementsComponent {
  private readonly householdService = inject(HouseholdService);
  private readonly movementService = inject(MovementService);
  private readonly router = inject(Router);
  private readonly alertController = inject(AlertController);
  private readonly monthlyIncomeService = inject(MonthlyIncomeService);

  movements = signal<Movement[]>([]);
  monthlyIncomes = signal<MonthlyIncome[]>([]);
  monthlyIncomeEntries = signal<MonthlyIncomeEntry[]>([]);
  loading = signal(true);
  error = signal('');
  noHousehold = signal(false);
  filtersOpen = signal(false);

  catalogs = signal<MovementCatalogsResponse | null>(null);
  availableMembers = signal<{ id: string; displayName: string }[]>([]);

  readonly months = [
    { value: 1, name: 'Enero' },
    { value: 2, name: 'Febrero' },
    { value: 3, name: 'Marzo' },
    { value: 4, name: 'Abril' },
    { value: 5, name: 'Mayo' },
    { value: 6, name: 'Junio' },
    { value: 7, name: 'Julio' },
    { value: 8, name: 'Agosto' },
    { value: 9, name: 'Septiembre' },
    { value: 10, name: 'Octubre' },
    { value: 11, name: 'Noviembre' },
    { value: 12, name: 'Diciembre' },
  ];

  readonly currentYear = new Date().getFullYear();

  selectedMonth = new Date().getMonth() + 1;
  selectedType: '' | 'EXPENSE' | 'INCOME' = '';
  selectedMemberId = '';
  selectedAccountId = '';
  selectedCategoryId = '';

  householdId = '';

  ionViewWillEnter(): void {
    this.loadMovements();
  }

  loadMovements(): void {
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

        this.householdId = household.id;

        this.movementService.getCatalogs(household.id).subscribe({
          next: (catalogs) => {
            this.catalogs.set(catalogs);
            this.loadFilteredMovements();
          },
          error: (error) => {
            console.error('Error consultando catálogos:', error);
            this.error.set('No fue posible cargar los filtros.');
            this.loading.set(false);
          },
        });
      },
      error: (error) => {
        console.error('Error consultando el hogar:', error);
        this.error.set('No fue posible consultar el hogar.');
        this.loading.set(false);
      },
    });
  }

  private loadFilteredMovements(): void {
    if (!this.householdId) {
      return;
    }

    this.loading.set(true);
    this.error.set('');

    forkJoin({
      movements: this.movementService.getMovements(
        this.householdId,
        this.currentYear,
        this.selectedMonth,
        {
          type: this.selectedType || undefined,
          memberId: this.selectedMemberId || undefined,
          accountId: this.selectedAccountId || undefined,
          categoryId: this.selectedCategoryId || undefined,
        },
      ),
      monthlyIncomes: this.monthlyIncomeService.getMonthlyIncomes(
        this.householdId,
        this.currentYear,
        this.selectedMonth,
      ),
    }).subscribe({
      next: ({ movements, monthlyIncomes }) => {
        this.movements.set(movements.movements);

        if (!this.selectedMemberId) {
          const membersMap = new Map<string, { id: string; displayName: string }>();

          movements.movements.forEach((movement) => {
            membersMap.set(movement.member.id, {
              id: movement.member.id,
              displayName: movement.member.displayName,
            });
          });

          this.availableMembers.set(
            Array.from(membersMap.values()).sort((a, b) =>
              a.displayName.localeCompare(b.displayName),
            ),
          );
        }

        const filteredMonthlyIncomes = monthlyIncomes.incomes.filter((income) => {
          if (this.selectedType === 'EXPENSE') {
            return false;
          }

          if (this.selectedCategoryId) {
            return false;
          }

          if (this.selectedMemberId && income.member.id !== this.selectedMemberId) {
            return false;
          }

          if (this.selectedAccountId && income.account.id !== this.selectedAccountId) {
            return false;
          }

          return income.amount > 0;
        });

        const filteredMonthlyIncomeEntries = monthlyIncomes.entries.filter((income) => {
          if (this.selectedType === 'EXPENSE') {
            return false;
          }

          if (this.selectedCategoryId) {
            return false;
          }

          if (this.selectedMemberId && income.member.id !== this.selectedMemberId) {
            return false;
          }

          if (this.selectedAccountId && income.account.id !== this.selectedAccountId) {
            return false;
          }

          return income.amount > 0;
        });

        this.monthlyIncomes.set(filteredMonthlyIncomes);
        this.monthlyIncomeEntries.set(filteredMonthlyIncomeEntries);

        this.loading.set(false);
      },
      error: (error) => {
        console.error('Error consultando movimientos:', error);
        this.error.set('No fue posible consultar los movimientos.');
        this.loading.set(false);
      },
    });
  }

  applyFilters(): void {
    this.filtersOpen.set(false);
    this.loadFilteredMovements();
  }

  clearFilters(): void {
    this.selectedMonth = new Date().getMonth() + 1;
    this.selectedType = '';
    this.selectedMemberId = '';
    this.selectedAccountId = '';
    this.selectedCategoryId = '';
    this.filtersOpen.set(false);

    this.loadFilteredMovements();
  }

  toggleFilters(): void {
    this.filtersOpen.update((value) => !value);
  }

  getSelectedMonthName(): string {
    return this.months.find((month) => month.value === this.selectedMonth)?.name ?? '';
  }

  getTotalExpenses(): number {
    return this.movements()
      .filter((movement) => movement.type === 'EXPENSE')
      .reduce((total, movement) => total + movement.amount, 0);
  }

  getTotalIncome(): number {
    const movementsIncome = this.movements()
      .filter((movement) => movement.type === 'INCOME')
      .reduce((total, movement) => total + movement.amount, 0);

    const monthlyIncome = this.monthlyIncomes()
      .reduce((total, income) => total + income.amount, 0);

    return movementsIncome + monthlyIncome;
  }

  getActivityItems(): ActivityItem[] {
    const movementItems: ActivityItem[] = this.movements().map((movement) => ({
      kind: 'MOVEMENT',
      date: movement.occurredAt,
      movement,
    }));

    const monthlyIncomeItems: ActivityItem[] = this.monthlyIncomeEntries().map((income) => ({
      kind: 'MONTHLY_INCOME',
      date: income.occurredAt,
      income,
    }));

    return [...movementItems, ...monthlyIncomeItems]
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }

  getVisibleMovementsCount(): number {
    return this.getActivityItems().length;
  }

  getActiveFiltersCount(): number {
    let total = 0;

    if (this.selectedType) total++;
    if (this.selectedMemberId) total++;
    if (this.selectedAccountId) total++;
    if (this.selectedCategoryId) total++;

    return total;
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
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(new Date(value));
  }

  getSourceLabel(source: Movement['source']): string {
    const labels: Record<Movement['source'], string> = {
      APP: 'App',
      TELEGRAM: 'Telegram',
      EXCEL: 'Excel',
      MIGRATION: 'Histórico',
    };

    return labels[source];
  }

  getMonthlyIncomeSourceLabel(source: MonthlyIncomeEntry['source']): string {
    const labels: Record<MonthlyIncomeEntry['source'], string> = {
      APP: 'App',
      TELEGRAM: 'Telegram',
      EXCEL: 'Excel',
      MIGRATION: 'Histórico',
    };

    return labels[source];
  }

  viewActivity(item: ActivityItem): void {
    const id = item.kind === 'MOVEMENT'
      ? item.movement.id
      : item.income.id;

    this.router.navigate(['/tabs/movements/detail'], {
      queryParams: {
        kind: item.kind,
        id,
        year: this.currentYear,
        month: this.selectedMonth,
      },
    });
  }

  isOwnMovement(movement: Movement): boolean {
    const currentMemberId = this.catalogs()?.members[0]?.id;

    return !!currentMemberId && movement.member.id === currentMemberId;
  }

  editMovement(movement: Movement): void {
    this.router.navigate(['/tabs/register'], {
      queryParams: {
        movementId: movement.id,
      },
    });
  }

  async confirmDelete(movement: Movement): Promise<void> {
    const alert = await this.alertController.create({
      header: 'Eliminar movimiento',
      message: `¿Seguro que deseas eliminar "${movement.description}"?`,
      buttons: [
        {
          text: 'Cancelar',
          role: 'cancel',
        },
        {
          text: 'Eliminar',
          role: 'destructive',
          handler: () => {
            this.deleteMovement(movement);
          },
        },
      ],
    });

    await alert.present();
  }

  private deleteMovement(movement: Movement): void {
    if (!this.householdId) {
      this.error.set('No se encontró el hogar.');
      return;
    }

    this.movementService.deleteMovement(this.householdId, movement.id).subscribe({
      next: () => {
        this.movements.update((movements) =>
          movements.filter((item) => item.id !== movement.id),
        );
      },
      error: (error) => {
        console.error('Error eliminando movimiento:', error);
        this.error.set(error?.error?.message || 'No fue posible eliminar el movimiento.');
      },
    });
  }
}