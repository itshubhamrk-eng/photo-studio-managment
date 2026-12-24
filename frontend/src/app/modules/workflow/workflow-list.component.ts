import { Component, OnInit } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from '../../core/services/api.service';
import { WorkflowStatus, WorkflowStage, OrderSummary } from '../../shared/models/order.models';
import { HumanizePipe } from '../../shared/pipes/humanize.pipe';

@Component({
  selector: 'app-workflow-list',
  standalone: true,
  imports: [CommonModule, DatePipe, RouterLink, ReactiveFormsModule, FormsModule,
    MatIconModule, MatSelectModule, MatFormFieldModule, MatTooltipModule, HumanizePipe],
  template: `
    <div class="page-wrapper">
      <div class="page-header">
        <div>
          <h1 class="page-title">Workflow</h1>
          <p class="page-subtitle">Photo production pipeline tracker</p>
        </div>
      </div>

      <!-- Order picker -->
      @if (!orderId) {
        <div class="card picker-card animate-fade-up">
          <div class="picker-head">
            <mat-icon>assignment</mat-icon>
            <div>
              <div class="heading-sm">Select a Booking</div>
              <div class="muted text-sm mt-1">Track the production pipeline</div>
            </div>
          </div>
          <div class="picker-list">
            @for (o of orders; track o.id) {
              <div class="pick-row" role="button" tabindex="0" (keydown.enter)="selectOrder(o.id)" (click)="selectOrder(o.id)">
                <div class="pick-icon" [class]="'et-' + o.eventType.toLowerCase()">
                  <mat-icon>{{ eventIcon(o.eventType) }}</mat-icon>
                </div>
                <div class="pick-info">
                  <div class="pick-order">{{ o.orderNumber }} — {{ o.clientName }}</div>
                  <div class="pick-meta">{{ o.eventType | humanize }} · {{ o.eventDate | date:'d MMM y' }}</div>
                </div>
                <span class="badge" [class]="'status-' + o.status.toLowerCase()">{{ o.status | humanize }}</span>
                <mat-icon class="pick-arrow">chevron_right</mat-icon>
              </div>
            }
          </div>
        </div>
      }

      <!-- Workflow view -->
      @if (orderId) {
        <div class="wf-layout">

          <!-- Timeline panel -->
          <div class="card wf-timeline-card animate-fade-up">

            <!-- Header -->
            <div class="wf-header">
              <div class="wf-order-info">
                <div class="heading-sm">Production Pipeline</div>
                <div class="muted text-sm mt-1">{{ orderLabel }}</div>
              </div>
              <a [routerLink]="['/orders', orderId]" class="btn-icon" matTooltip="View order" aria-label="View order">
                <mat-icon>open_in_new</mat-icon>
              </a>
            </div>

            <!-- Progress bar -->
            <div class="wf-progress-wrap">
              <div class="wf-progress-bg">
                <div class="wf-progress-fill" [style.width.%]="progressPct"></div>
              </div>
              <div class="wf-progress-info">
                <span class="wf-step-label">{{ currentStageLabel }}</span>
                <span class="wf-pct">{{ progressPct | number:'1.0-0' }}%</span>
              </div>
            </div>

            <!-- Timeline steps -->
            <div class="timeline-v" style="margin-top:8px">
              @for (stage of allStages; track stage.value; let i = $index; let last = $last) {
                <div class="tl-item">
                  <div class="tl-marker">
                    <div class="tl-dot"
                      [class.done]="stage.step < currentStep"
                      [class.active]="stage.step === currentStep"
                      [class.pending]="stage.step > currentStep">
                      @if (stage.step < currentStep) {
                        <mat-icon>check</mat-icon>
                      } @else if (stage.step === currentStep) {
                        <div class="tl-pulse"></div>
                      } @else {
                        <span style="font-size:11px;font-weight:700">{{ stage.step }}</span>
                      }
                    </div>
                    @if (!last) {
                      <div class="tl-line" [class.done]="stage.step < currentStep"></div>
                    }
                  </div>

                  <div class="tl-content">
                    <div class="tl-stage-name"
                      [class.done-text]="stage.step < currentStep"
                      [class.active-text]="stage.step === currentStep"
                      [class.pending-text]="stage.step > currentStep">
                      {{ stage.label }}
                    </div>
                    @if (getStageDate(stage.value)) {
                      <div class="tl-date">{{ getStageDate(stage.value) | date:'d MMM y, h:mm a' }}</div>
                    }
                  </div>
                </div>
              }
            </div>
          </div>

          <!-- Advance panel -->
          <div class="wf-right animate-fade-up">

            <!-- Advance stage -->
            <div class="card advance-card">
              <div class="heading-sm" style="margin-bottom:16px">Advance Stage</div>

              @if (nextStages.length > 0) {
                <mat-form-field appearance="outline" style="width:100%">
                  <mat-label>Move to stage</mat-label>
                  <mat-select [formControl]="stageCtrl">
                    @for (s of nextStages; track s.value) {
                      <mat-option [value]="s.value">{{ s.label }}</mat-option>
                    }
                  </mat-select>
                </mat-form-field>

                <textarea aria-label="Note for this stage" class="textarea-premium" [(ngModel)]="noteText"
                  placeholder="Add a note for this stage (optional)…" rows="3"
                  style="margin-top:4px"></textarea>

                <button class="btn-primary w-full" style="margin-top:12px"
                  [disabled]="!stageCtrl.value" (click)="advance()">
                  <mat-icon>arrow_forward</mat-icon>
                  Advance to {{ getNextLabel() || 'next stage' }}
                </button>
              } @else {
                <div class="done-state">
                  <div class="done-icon"><mat-icon>check_circle</mat-icon></div>
                  <div class="done-text-block">
                    <div class="heading-xs" style="color:var(--success-text)">All stages complete!</div>
                    <div class="muted text-sm mt-1">This booking has been delivered.</div>
                  </div>
                </div>
              }
            </div>

            <!-- Stage notes -->
            @if (workflow?.notes?.length) {
              <div class="card notes-card">
                <div class="label" style="margin-bottom:14px">Stage Notes</div>
                @for (n of workflow!.notes; track n.id) {
                  <div class="note-item">
                    <div class="note-stage-tag">{{ formatStage(n.stage) }}</div>
                    <div class="note-body">{{ n.note }}</div>
                    <div class="note-meta">{{ n.createdBy }} · {{ n.createdAt | date:'d MMM' }}</div>
                  </div>
                }
              </div>
            }

          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    /* Picker */
    .picker-card { padding: 24px; }
    .picker-head {
      display: flex; align-items: center; gap: 14px; margin-bottom: 20px;
      mat-icon { font-size: 28px; width: 28px; height: 28px; color: var(--brand-text); flex-shrink: 0; }
    }
    .picker-list { display: flex; flex-direction: column; gap: 4px; }
    .pick-row {
      display: flex; align-items: center; gap: 12px; padding: 12px;
      border-radius: var(--r-lg); cursor: pointer; transition: all var(--t-fast);
      border: 1px solid transparent;
      &:hover { background: var(--c-surface-2); border-color: var(--c-border); }
    }
    .pick-icon {
      width: 42px; height: 42px; border-radius: var(--r-lg);
      display: flex; align-items: center; justify-content: center; flex-shrink: 0;
      mat-icon { font-size: 20px; width: 20px; height: 20px; color: white; }
    }
    .et-wedding    { background: var(--grad-rose); }
    .et-engagement { background: var(--grad-brand); }
    .et-pre_wedding{ background: var(--grad-cool); }
    .et-birthday   { background: var(--grad-amber); }
    .et-maternity  { background: var(--grad-green); }
    .et-corporate  { background: var(--grad-blue); }
    .et-portrait   { background: var(--grad-teal, linear-gradient(135deg,#0d9488,#0e7490)); }
    .et-other      { background: linear-gradient(135deg,#64748b,#94a3b8); }
    .pick-info  { flex: 1; min-width: 0; }
    .pick-order { font-size: 14px; font-weight: 700; color: var(--c-text); overflow-wrap: anywhere; }
    .pick-meta  { font-size: 12px; color: var(--c-text-2); margin-top: 2px; }
    .pick-arrow { color: var(--c-text-3); font-size: 20px; flex-shrink: 0; }

    @media (max-width: 600px) {
      .picker-card { padding: 16px; }
      .pick-row { padding: 10px 0; flex-wrap: wrap; }
      .pick-info { flex-basis: calc(100% - 90px); }
      .pick-row .badge { order: 1; margin-left: 54px; }
    }

    /* Workflow layout */
    .wf-layout {
      display: grid;
      grid-template-columns: 1fr 340px;
      gap: var(--sp-4); align-items: flex-start;
      @media (max-width: 900px) { grid-template-columns: 1fr; }
    }

    /* Timeline card */
    .wf-timeline-card { padding: 24px; }
    .wf-header { display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 20px; }

    /* Progress */
    .wf-progress-wrap { margin-bottom: 24px; }
    .wf-progress-bg {
      height: 8px; background: var(--c-surface-2); border-radius: var(--r-full);
      overflow: hidden; margin-bottom: 8px;
    }
    .wf-progress-fill {
      height: 100%; background: var(--grad-brand); border-radius: var(--r-full);
      transition: width 0.8s var(--ease);
    }
    .wf-progress-info { display: flex; align-items: center; justify-content: space-between; }
    .wf-step-label { font-size: 12px; font-weight: 600; color: var(--c-text-2); }
    .wf-pct { font-size: 12px; font-weight: 700; color: var(--brand-text); }

    /* Timeline node text */
    .tl-stage-name { font-size: 13px; font-weight: 600; }
    .done-text    { color: var(--success-text); }
    .active-text  { color: var(--brand-text); font-weight: 700; }
    .pending-text { color: var(--c-text-3); font-weight: 500; }
    .tl-date { font-size: 11px; color: var(--c-text-3); margin-top: 3px; font-weight: 500; }

    /* Right panel */
    .wf-right { display: flex; flex-direction: column; gap: 14px; }

    /* Advance card */
    .advance-card { padding: 22px; }
    .done-state { display: flex; align-items: center; gap: 14px; padding: 16px; background: rgba(16,185,129,0.06); border-radius: var(--r-lg); border: 1px solid rgba(16,185,129,0.2); }
    .done-icon { mat-icon { font-size: 32px; width: 32px; height: 32px; color: var(--success-text); } }

    /* Notes */
    .notes-card { padding: 20px; }
    .note-item { padding: 12px; background: var(--c-surface-2); border-radius: var(--r-lg); margin-bottom: 8px; border: 1px solid var(--c-border); &:last-child { margin-bottom: 0; } }
    .note-stage-tag { display: inline-block; font-size: 11px; font-weight: 700; padding: 2px 8px; background: var(--brand-alpha); color: var(--brand-text); border-radius: var(--r-full); margin-bottom: 6px; text-transform: uppercase; letter-spacing: 0.5px; }
    .note-body { font-size: 13px; color: var(--c-text); line-height: 1.5; margin-bottom: 5px; }
    .note-meta { font-size: 11px; color: var(--c-text-3); font-weight: 500; }
  `]
})
export class WorkflowListComponent implements OnInit {
  orderId?: number;
  orderLabel = '';
  workflow?: WorkflowStatus;
  orders: OrderSummary[] = [];
  stageCtrl = new FormControl<WorkflowStage | null>(null);
  noteText = '';

  allStages = [
    { value: 'BOOKING_CONFIRMED'      as WorkflowStage, label: 'Booking Confirmed',      step: 1  },
    { value: 'SHOOT_COMPLETED'        as WorkflowStage, label: 'Shoot Completed',         step: 2  },
    { value: 'PHOTOS_COPIED'          as WorkflowStage, label: 'Photos Copied',           step: 3  },
    { value: 'UPLOADED_FOR_SELECTION' as WorkflowStage, label: 'Uploaded for Selection',  step: 4  },
    { value: 'CLIENT_SELECTED_PHOTOS' as WorkflowStage, label: 'Client Selected Photos',  step: 5  },
    { value: 'SENT_FOR_EDITING'       as WorkflowStage, label: 'Sent for Editing',        step: 6  },
    { value: 'EDITING_COMPLETED'      as WorkflowStage, label: 'Editing Completed',       step: 7  },
    { value: 'ALBUM_DESIGNING'        as WorkflowStage, label: 'Album Designing',         step: 8  },
    { value: 'PRINTING'               as WorkflowStage, label: 'Printing',                step: 9  },
    { value: 'DELIVERED'              as WorkflowStage, label: 'Delivered',               step: 10 }
  ];

  get nextStages()       { if (!this.workflow) return this.allStages.slice(1); return this.allStages.filter(s => s.step === this.workflow!.currentStep + 1); }
  get currentStep()      { return this.workflow?.currentStep || 1; }
  get progressPct()      { return ((this.currentStep - 1) / (this.allStages.length - 1)) * 100; }
  get currentStageLabel(){ return this.allStages.find(s => s.step === this.currentStep)?.label || ''; }

  constructor(private api: ApiService, private route: ActivatedRoute, private router: Router, private toastr: ToastrService) {}

  ngOnInit() {
    const qp = this.route.snapshot.queryParams;
    if (qp['orderId']) {
      this.orderId = +qp['orderId'];
      this.orderLabel = qp['orderLabel'] || '';
      if (!this.orderLabel) this.api.getOrder(this.orderId).subscribe(o => this.orderLabel = `${o.orderNumber} — ${o.client.name}`);
      this.loadWorkflow();
    } else {
      this.api.getOrders({ page: 0, size: 50 }).subscribe(r => this.orders = r.content);
    }
  }

  selectOrder(id: number) {
    const o = this.orders.find(x => x.id === id);
    this.orderId = id;
    this.orderLabel = o ? `${o.orderNumber} — ${o.clientName}` : `#${id}`;
    this.router.navigate([], { relativeTo: this.route, queryParams: { orderId: id, orderLabel: this.orderLabel } });
    this.loadWorkflow();
  }

  loadWorkflow() {
    if (!this.orderId) return;
    this.api.getWorkflow(this.orderId).subscribe(w => this.workflow = w);
  }

  advance() {
    const stage = this.stageCtrl.value;
    if (!this.orderId || !stage) return;
    this.api.advanceWorkflow(this.orderId, stage, this.noteText || undefined).subscribe(w => {
      this.workflow = w;
      this.stageCtrl.setValue(null);
      this.noteText = '';
      this.toastr.success(`Advanced to: ${this.allStages.find(s => s.value === stage)?.label}`);
    });
  }

  getNextLabel() {
    const s = this.stageCtrl.value;
    return s ? this.allStages.find(x => x.value === s)?.label : '';
  }

  getStageDate(stage: WorkflowStage): string | null {
    if (!this.workflow) return null;
    const m: Partial<Record<WorkflowStage, string | undefined>> = {
      SHOOT_COMPLETED:        this.workflow.shootCompletedAt,
      PHOTOS_COPIED:          this.workflow.photosCopiedAt,
      UPLOADED_FOR_SELECTION: this.workflow.uploadedForSelectionAt,
      CLIENT_SELECTED_PHOTOS: this.workflow.clientSelectedAt,
      SENT_FOR_EDITING:       this.workflow.sentForEditingAt,
      EDITING_COMPLETED:      this.workflow.editingCompletedAt,
      ALBUM_DESIGNING:        this.workflow.albumDesigningAt,
      PRINTING:               this.workflow.printingAt,
      DELIVERED:              this.workflow.deliveredAt
    };
    return m[stage] ?? null;
  }

  formatStage(s: WorkflowStage): string {
    return this.allStages.find(x => x.value === s)?.label || s;
  }

  eventIcon(type: string): string {
    const m: Record<string, string> = {
      WEDDING: 'favorite', ENGAGEMENT: 'diamond', PRE_WEDDING: 'photo_camera',
      BIRTHDAY: 'cake', MATERNITY: 'pregnant_woman', CORPORATE: 'business', PORTRAIT: 'portrait', OTHER: 'event'
    };
    return m[type] || 'assignment';
  }
}
