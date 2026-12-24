import { Component, OnInit } from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from '../../core/services/api.service';
import { Expense, ExpenseCategory } from '../../shared/models/order.models';
import { HumanizePipe } from '../../shared/pipes/humanize.pipe';
import { FieldErrorComponent } from '../../shared/components/field-error/field-error.component';

const CATEGORY_META: Record<string, { icon: string; color: string }> = {
  TRAVEL:      { icon: 'directions_car',  color: 'linear-gradient(135deg,#06b6d4,#3b82f6)' },
  FOOD:        { icon: 'restaurant',      color: 'linear-gradient(135deg,#f59e0b,#f97316)' },
  PRINTING:    { icon: 'print',           color: 'linear-gradient(135deg,#8b5cf6,#a855f7)' },
  EDITING:     { icon: 'auto_fix_high',   color: 'linear-gradient(135deg,#6366f1,#8b5cf6)' },
  EQUIPMENT:   { icon: 'camera_alt',      color: 'linear-gradient(135deg,#10b981,#059669)' },
  SALARY:      { icon: 'people',          color: 'linear-gradient(135deg,#3b82f6,#6366f1)' },
  MARKETING:   { icon: 'campaign',        color: 'linear-gradient(135deg,#f43f5e,#ec4899)' },
  FUEL:        { icon: 'local_gas_station',color:'linear-gradient(135deg,#f97316,#eab308)' },
  STUDIO_RENT: { icon: 'home',            color: 'linear-gradient(135deg,#14b8a6,#06b6d4)' },
  UTILITIES:   { icon: 'bolt',            color: 'linear-gradient(135deg,#eab308,#f59e0b)' },
  SOFTWARE:    { icon: 'computer',        color: 'linear-gradient(135deg,#6366f1,#06b6d4)' },
  OTHER:       { icon: 'category',        color: 'linear-gradient(135deg,#64748b,#94a3b8)' },
};

@Component({
  selector: 'app-expenses',
  standalone: true,
  imports: [FieldErrorComponent, HumanizePipe, CommonModule, CurrencyPipe, DatePipe, ReactiveFormsModule,
    MatButtonModule, MatIconModule, MatFormFieldModule, MatInputModule,
    MatSelectModule, MatDatepickerModule, MatNativeDateModule],
  template: `
    <div class="page-wrapper">

      <!-- Header -->
      <div class="page-header">
        <div>
          <h1 class="page-title">Expenses</h1>
          <p class="page-subtitle">{{ totalElements }} total records</p>
        </div>
        <button class="btn-primary" (click)="showForm = !showForm">
          <mat-icon>{{ showForm ? 'close' : 'add' }}</mat-icon>
          {{ showForm ? 'Cancel' : 'Add Expense' }}
        </button>
      </div>

      <!-- Add form -->
      @if (showForm) {
        <div class="card add-form-card animate-fade-down">
          <div class="heading-sm" style="margin-bottom:20px">
            <mat-icon style="vertical-align:middle;margin-right:6px;color:var(--brand-text)">add_circle</mat-icon>
            New Expense
          </div>
          <form [formGroup]="form" (ngSubmit)="submit()">
            <div class="form-grid">
              <div class="field-group">
                <label class="field-label">Category *</label>
                <mat-form-field appearance="outline" style="width:100%">
                  <mat-select aria-label="Category" formControlName="category" placeholder="Select category">
                    @for (c of categories; track c) {
                      <mat-option [value]="c">{{ c | humanize }}</mat-option>
                    }
                  </mat-select>
                </mat-form-field>
              </div>

              <div class="field-group">
                <label class="field-label">Amount (₹) *</label>
                <div class="amt-wrap">
                  <span class="amt-prefix">₹</span>
                  <input aria-label="Amount" class="input-premium" style="padding-left:32px"
                    formControlName="amount" type="number" min="0" placeholder="0">
                </div>
                <app-field-error [field]="form.get('amount')" label="Amount" />
              </div>

              <div class="field-group">
                <label class="field-label">Date *</label>
                <mat-form-field appearance="outline" style="width:100%">
                  <input matInput aria-label="Date" [matDatepicker]="picker" formControlName="expenseDate">
                  <mat-datepicker-toggle matSuffix [for]="picker" />
                  <mat-datepicker #picker />
                </mat-form-field>
              </div>
            </div>

            <div class="field-group" style="margin-top:4px">
              <label class="field-label" for="expenses-notes">Notes</label>
              <input id="expenses-notes" class="input-premium" formControlName="notes" placeholder="Optional notes…">
            </div>

            <div class="form-actions">
              <button type="button" class="btn-ghost" (click)="showForm=false">Cancel</button>
              <button type="submit" class="btn-primary" [disabled]="form.invalid">
                <mat-icon>save</mat-icon> Save Expense
              </button>
            </div>
          </form>
        </div>
      }

      <!-- Summary row -->
      @if (expenses.length > 0) {
        <div class="expense-summary animate-fade-up">
          @for (cat of topCategories; track cat.category) {
            <div class="summary-chip">
              <div class="sc-dot" [style.background]="getCatMeta(cat.category).color"></div>
              <span class="sc-name">{{ cat.category | titlecase }}</span>
              <span class="sc-amt">{{ cat.total | currency:'INR':'₹':'1.0-0' }}</span>
            </div>
          }
        </div>
      }

      <!-- Expense list -->
      @if (loading) {
        <div style="display:flex;flex-direction:column;gap:10px">
          @for (s of [1,2,3,4,5]; track s) {
            <div class="card" style="padding:18px;display:flex;gap:14px;align-items:center">
              <div class="skeleton" style="width:44px;height:44px;border-radius:var(--r-lg);flex-shrink:0"></div>
              <div style="flex:1">
                <div class="skeleton" style="height:14px;width:30%;margin-bottom:8px"></div>
                <div class="skeleton" style="height:11px;width:50%"></div>
              </div>
              <div class="skeleton" style="height:20px;width:80px"></div>
            </div>
          }
        </div>
      } @else if (expenses.length === 0) {
        <div class="empty-state animate-fade-up">
          <div class="empty-icon"><mat-icon>receipt_long</mat-icon></div>
          <h3>No expenses yet</h3>
          <p>Start tracking your studio expenses to see financial insights.</p>
          <button class="btn-primary" style="margin-top:12px" (click)="showForm=true">
            <mat-icon>add</mat-icon> Add First Expense
          </button>
        </div>
      } @else {
        <div class="expense-list stagger-children animate-fade-up">
          @for (e of expenses; track e.id) {
            <div class="expense-card animate-fade-up">
              <div class="ec-icon" [style.background]="getCatMeta(e.category).color">
                <mat-icon>{{ getCatMeta(e.category).icon }}</mat-icon>
              </div>
              <div class="ec-info">
                <div class="ec-category">{{ formatCategory(e.category) }}</div>
                <div class="ec-meta">
                  <mat-icon>calendar_today</mat-icon>
                  {{ e.expenseDate | date:'d MMM y' }}
                  @if (e.orderNumber) {
                    <span class="ec-order">· {{ e.orderNumber }}</span>
                  }
                </div>
                @if (e.notes) {
                  <div class="ec-notes truncate">{{ e.notes }}</div>
                }
              </div>
              <div class="ec-right">
                <div class="ec-amount">{{ e.amount | currency:'INR':'₹':'1.0-0' }}</div>
                <button class="ec-del" (click)="delete(e)" title="Delete" aria-label="Delete">
                  <mat-icon>delete_outline</mat-icon>
                </button>
              </div>
            </div>
          }
        </div>

        @if (totalPages > 1) {
          <div class="pagination">
            <button class="pg-btn" (click)="onPage(page-1)" [disabled]="page===0" aria-label="Previous">
              <mat-icon>chevron_left</mat-icon>
            </button>
            @for (p of pageRange; track p) {
              <button class="pg-btn" [class.active]="p===page" (click)="onPage(p)">{{ p+1 }}</button>
            }
            <button class="pg-btn" (click)="onPage(page+1)" [disabled]="page===totalPages-1" aria-label="Next">
              <mat-icon>chevron_right</mat-icon>
            </button>
          </div>
        }
      }
    </div>
  `,
  styles: [`
    /* Add form */
    .add-form-card { padding: var(--card-pad); max-width: 740px; margin-bottom: var(--sp-4); }
    .form-grid {
      display: grid; grid-template-columns: repeat(3, 1fr); gap: 0 var(--sp-2);
      @media (max-width: 700px) { grid-template-columns: 1fr; }
    }
    .amt-wrap { position: relative; }
    .amt-prefix { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: var(--c-text-2); font-weight: 600; font-size: 14px; }

    /* Summary */
    .expense-summary {
      display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 20px;
    }
    .summary-chip {
      display: flex; align-items: center; gap: 7px;
      padding: 5px 12px; background: var(--c-surface); border: 1px solid var(--c-border);
      border-radius: var(--r-full); font-size: 12px;
    }
    .sc-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; }
    .sc-name { color: var(--c-text-2); font-weight: 500; }
    .sc-amt { color: var(--c-text); font-weight: 700; }

    /* Expense cards */
    .expense-list { display: flex; flex-direction: column; gap: 8px; }
    .expense-card {
      background: var(--c-surface); border: 1px solid var(--c-border);
      border-radius: var(--card-radius); padding: var(--sp-2) var(--card-pad);
      display: flex; align-items: center; gap: var(--sp-2);
      transition: all var(--t-fast); min-height: 68px;
      &:hover { box-shadow: var(--shadow-md); transform: translateY(-1px); border-color: var(--c-border-2); }
    }
    .ec-icon {
      width: 44px; height: 44px; border-radius: var(--r-lg);
      display: flex; align-items: center; justify-content: center; flex-shrink: 0;
      mat-icon { font-size: 22px; width: 22px; height: 22px; color: white; }
    }
    .ec-info { flex: 1; min-width: 0; }
    .ec-category { font-size: 14px; font-weight: 700; color: var(--c-text); }
    .ec-meta {
      flex-wrap: wrap;
      display: flex; align-items: center; gap: 4px;
      font-size: 12px; color: var(--c-text-2); margin-top: 3px;
      mat-icon { font-size: 12px; width: 12px; height: 12px; }
    }
    .ec-order { white-space: nowrap; color: var(--brand-text); font-weight: 500; }
    .ec-notes { font-size: 12px; color: var(--c-text-3); margin-top: 2px; }
    .ec-right { display: flex; align-items: center; gap: 10px; flex-shrink: 0; }
    .ec-amount { font-size: 16px; font-weight: 800; color: var(--c-text); letter-spacing: -0.3px; }
    .ec-del {
      width: 30px; height: 30px; border-radius: var(--r-md);
      background: transparent; border: none; cursor: pointer; color: var(--c-text-3);
      display: flex; align-items: center; justify-content: center;
      transition: all var(--t-fast); opacity: 0;
      mat-icon { font-size: 18px; width: 18px; height: 18px; }
    }
    .expense-card:hover .ec-del { opacity: 1; }
    .ec-del:hover { background: rgba(239,68,68,0.1); color: var(--danger-text); }
  `]
})
export class ExpensesComponent implements OnInit {
  expenses: Expense[] = [];
  totalElements = 0;
  totalPages = 1;
  page = 0;
  showForm = false;
  loading = true;
  form!: FormGroup;

  categories: ExpenseCategory[] = [
    'TRAVEL', 'FOOD', 'PRINTING', 'EDITING', 'EQUIPMENT',
    'SALARY', 'MARKETING', 'FUEL', 'STUDIO_RENT', 'UTILITIES', 'SOFTWARE', 'OTHER'
  ];

  constructor(private api: ApiService, private fb: FormBuilder, private toastr: ToastrService) {}

  ngOnInit(): void {
    this.form = this.fb.group({
      category:    ['', Validators.required],
      amount:      [null, [Validators.required, Validators.min(1)]],
      expenseDate: [new Date(), Validators.required],
      notes:       ['']
    });
    this.load();
  }

  load(): void {
    this.loading = true;
    this.api.getExpenses({ page: this.page, size: 20 })
      .subscribe(r => {
        this.expenses = r.content;
        this.totalElements = r.totalElements;
        this.totalPages = r.totalPages;
        this.loading = false;
      });
  }

  submit(): void {
    if (this.form.invalid) return;
    const payload = { ...this.form.value, expenseDate: this.formatDate(this.form.value.expenseDate) };
    this.api.createExpense(payload).subscribe(() => {
      this.toastr.success('Expense added');
      this.form.reset({ expenseDate: new Date() }); this.showForm = false; this.load();
    });
  }

  private formatDate(d: Date | string): string {
    return d instanceof Date
      ? `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`
      : d;
  }

  delete(e: Expense): void {
    if (!confirm('Delete this expense?')) return;
    this.api.deleteExpense(e.id).subscribe(() => {
      this.toastr.success('Expense deleted'); this.load();
    });
  }

  onPage(p: number): void { this.page = p; this.load(); }

  get pageRange() { return Array.from({ length: Math.min(this.totalPages, 5) }, (_, i) => i); }

  get topCategories() {
    const totals = this.expenses.reduce((acc, e) => {
      acc[e.category] = (acc[e.category] || 0) + e.amount;
      return acc;
    }, {} as Record<string, number>);
    return Object.entries(totals)
      .map(([category, total]) => ({ category, total }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 5);
  }

  getCatMeta(category: string) {
    return CATEGORY_META[category] || CATEGORY_META['OTHER'];
  }

  formatCategory(c: string): string {
    return c.replace('_', ' ').toLowerCase().replace(/\b\w/g, l => l.toUpperCase());
  }
}
