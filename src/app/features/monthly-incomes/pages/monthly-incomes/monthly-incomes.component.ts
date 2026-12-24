import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import {
  IonContent,
  IonInput,
  IonItem,
  IonSelect,
  IonSelectOption,
} from '@ionic/angular';
import { HouseholdService } from '../../../../core/services/household.service';
import { MovementCatalogsResponse, MovementService, } from '../../../../core/services/movement.service';
import { MonthlyIncome, MonthlyIncomeService, } from '../../../../core/services/monthly-income.service';
import { CentyaLoaderComponent } from '../../../../shared/components/centya-loader/centya-loader.component';

@Component({
  selector: 'app-monthly-incomes',
  templateUrl: './monthly-incomes.component.html',
  styleUrls: ['./monthly-incomes.component.scss'],
  imports: [
    FormsModule,
    IonContent,
    IonInput,
    IonItem,
    IonSelect,
    IonSelectOption,
    CentyaLoaderComponent,
  ],
})
export class MonthlyIncomesComponent {
  private readonly householdService = inject(HouseholdService);
  private readonly movementService = inject(MovementService);
  private readonly monthlyIncomeService = inject(MonthlyIncomeService);
  private readonly router = inject(Router);

  loadFailed = signal(false);

  catalogs = signal<MovementCatalogsResponse | null>(null);
  incomes = signal<MonthlyIncome[]>([]);
  total = signal(0);

  loading = signal(true);
  saving = signal(false);
  error = signal('');
  success = signal('');

  householdId = '';

  editingIncomeId = '';
  editing = false;

  readonly currentYear = new Date().getFullYear();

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

  selectedMonth = new Date().getMonth() + 1;
  memberId = '';
  accountId = '';
  amount: number | null = null;

  ionViewWillEnter(): void {
    this.loadData();
  }

  private loadData(): void {
    this.loading.set(true);
    this.error.set('');
    this.success.set('');
    this.loadFailed.set(false);
    this.catalogs.set(null);
    this.incomes.set([]);
    this.total.set(0);
    this.householdId = '';

    this.householdService.getHouseholds().subscribe({
      next: (response) => {
        const household = response.households[0];

        if (!household) {
          this.error.set('No tienes un hogar configurado.');
          this.loading.set(false);
          this.loadFailed.set(true);
          return;
        }

        this.householdId = household.id;

        this.movementService.getCatalogs(household.id).subscribe({
          next: (catalogs) => {
            this.catalogs.set(catalogs);

            this.cancelEdit();
            this.loadMonthlyIncomes();
          },
          error: (error) => {
            console.error('Error consultando catálogos:', error);
            this.error.set('No fue posible cargar los datos.');
            this.loading.set(false);
            this.loadFailed.set(true);
          },
        });
      },
      error: (error) => {
        console.error('Error consultando hogar:', error);
        this.error.set('No fue posible consultar el hogar.');
        this.loading.set(false);
        this.loadFailed.set(true);
      },
    });
  }

  loadMonthlyIncomes(): void {
    if (!this.householdId) {
      return;
    }

    this.loadFailed.set(false);
    this.loading.set(true);
    this.error.set('');

    this.monthlyIncomeService
      .getMonthlyIncomes(
        this.householdId,
        this.currentYear,
        this.selectedMonth,
      )
      .subscribe({
        next: (response) => {
          this.incomes.set(response.incomes);
          this.total.set(response.total);
          this.loading.set(false);
          this.loadFailed.set(false);
        },
        error: (error) => {
          console.error('Error consultando ingresos mensuales:', error, );

          this.error.set('No fue posible consultar los ingresos mensuales.', );

          this.loadFailed.set(true);
          this.loading.set(false);
        },
      });
  }

  save(): void {
    if (this.loading() || this.saving() || this.loadFailed()) {
      return;
    }
    
    this.error.set('');
    this.success.set('');
    
    if (!this.householdId) {
      this.error.set('No se encontró el hogar.');
      return;
    }

    if (!this.memberId) {
      this.error.set('No fue posible identificar al usuario.');
      return;
    }

    if (!this.accountId) {
      this.error.set('Debes seleccionar una cuenta.');
      return;
    }

    if (!this.amount || this.amount <= 0) {
      this.error.set('Debes indicar un valor válido.');
      return;
    }

    this.saving.set(true);

    this.monthlyIncomeService
      .saveMonthlyIncome(this.householdId, {
        memberId: this.memberId,
        accountId: this.accountId,
        year: this.currentYear,
        month: this.selectedMonth,
        amount: this.amount,
      })
      .subscribe({
        next: (response) => {
          this.success.set(
            this.editing
              ? 'Ingreso mensual actualizado correctamente.'
              : response.message,
          );

          this.saving.set(false);
          this.amount = null;
          this.editingIncomeId = '';
          this.editing = false;

          this.loadMonthlyIncomes();
        },
        error: (error) => {
          console.error('Error guardando ingreso mensual:', error);
          this.error.set(
            error?.error?.message ||
              'No fue posible guardar el ingreso mensual.',
          );
          this.saving.set(false);
        },
      });
  }

  onMonthChange(): void {
    this.cancelEdit();
    this.success.set('');
    this.loadMonthlyIncomes();
  }

  editIncome(income: MonthlyIncome): void {
    this.editingIncomeId = income.id;
    this.editing = true;

    this.memberId = income.member.id;
    this.accountId = income.account.id;
    this.amount = income.amount;

    this.error.set('');
    this.success.set('');
  }

  cancelEdit(): void {
    this.editingIncomeId = '';
    this.editing = false;
    this.amount = null;

    const catalogs = this.catalogs();

    this.memberId = catalogs?.members[0]?.id ?? '';
    this.accountId = catalogs?.accounts[0]?.id ?? '';
  }

  formatCurrency(value: number): string {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      maximumFractionDigits: 0,
    }).format(value);
  }

  goBack(): void {
    this.router.navigate(['/tabs/more']);
  }

  getSelectedMonthName(): string {
    return this.months.find(
      (month) => month.value === this.selectedMonth,
    )?.name ?? '';
  }

  retryLoad(): void {
    if (this.catalogs()) {
      this.loadMonthlyIncomes();
    } else {
      this.loadData();
    }
  }
}