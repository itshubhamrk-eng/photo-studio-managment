import { Component, OnInit } from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ToastrService } from 'ngx-toastr';
import { Observable, finalize } from 'rxjs';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { WorkflowStatus, WorkflowStage, WorkflowTask, OrderSummary, TeamMember } from '../../shared/models/order.models';
import { DueBadgeComponent } from '../../shared/components/due-badge/due-badge.component';
import { HumanizePipe } from '../../shared/pipes/humanize.pipe';

@Component({
  selector: 'app-workflow-list',
  standalone: true,
  imports: [CommonModule, DatePipe, CurrencyPipe, RouterLink, FormsModule, MatIconModule, MatTooltipModule, HumanizePipe, DueBadgeComponent],
  template: `
    <div class="page-wrapper">
      <div class="page-header">
        <div>
          <h1 class="page-title">Workflow</h1>
          <p class="page-subtitle">From booking to delivery: what is next, who does it, and by when</p>
        </div>
        @if (orderId) {
          <button class="btn-secondary btn-sm" (click)="backToList()"><mat-icon>arrow_back</mat-icon> All bookings</button>
        }
      </div>

      <!-- Order picker -->
      @if (!orderId) {
        <div class="card picker-card animate-fade-up">
          <div class="picker-head">
            <mat-icon>assignment</mat-icon>
            <div>
              <div class="heading-sm">Select a booking</div>
              <div class="muted text-sm mt-1">See and update its next step</div>
            </div>
          </div>
          <div class="picker-list">
            @for (o of orders; track o.id) {
              <button type="button" class="pick-row" (click)="selectOrder(o.id)">
                <div class="pick-icon" [class]="'et-' + o.eventType.toLowerCase()">
                  <mat-icon>{{ eventIcon(o.eventType) }}</mat-icon>
                </div>
                <div class="pick-info">
                  <div class="pick-order">{{ o.orderNumber }} — {{ o.clientName }}</div>
                  <div class="pick-meta">{{ o.eventType | humanize }} · {{ o.eventDate | date:'d MMM y' }}</div>
                  @if (tasks.get(o.id); as t) {
                    <div class="pick-next">Next: {{ t.task }} <app-due-badge [dueDate]="t.dueDate" [daysLate]="t.daysLate" /></div>
                  }
                </div>
                <span class="badge" [class]="'status-' + o.status.toLowerCase()">{{ o.status | humanize }}</span>
                <mat-icon class="pick-arrow">chevron_right</mat-icon>
              </button>
            } @empty {
              <div class="empty-state">
                <h3>{{ ordersLoaded ? 'No bookings yet' : 'Loading bookings…' }}</h3>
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
                <div class="heading-sm">{{ workflow?.clientName || 'Booking' }}</div>
                <div class="muted text-sm mt-1">
                  @if (workflow; as w) { {{ w.orderNumber }} · {{ w.eventType | humanize }}, {{ w.eventDate | date:'d MMM y' }} }
                </div>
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
              @for (stage of visibleStages; track stage.value; let i = $index; let last = $last) {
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
                        <span style="font-size:11px;font-weight:700">{{ i + 1 }}</span>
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

            @if (workflow; as w) {
              <!-- Next step -->
              <div class="card side-card">
                @if (w.orderStatus === 'CANCELLED') {
                  <div class="heading-sm">This booking is cancelled</div>
                } @else if (!w.task) {
                  <div class="done-state">
                    <div class="done-icon"><mat-icon>check_circle</mat-icon></div>
                    <div>
                      <div class="heading-xs">All steps complete</div>
                      <div class="muted text-sm mt-1">Delivered {{ w.deliveredAt | date:'d MMM y' }}</div>
                    </div>
                  </div>
                } @else {
                  <div class="label">Next step</div>
                  <div class="next-task">{{ w.task }}</div>
                  <div class="next-meta">
                    <app-due-badge [dueDate]="w.dueDate" [daysLate]="w.daysLate" />
                    <span class="next-owner"><mat-icon>person</mat-icon>{{ w.ownerName || 'Nobody assigned' }}</span>
                  </div>

                  @if (canAct) {
                    @if (w.nextStage === 'PHOTOS_COPIED') {
                      <label class="check"><input type="checkbox" [(ngModel)]="backupConfirmed">
                        <span>Photos are in two separate places and the photo count matches. Cards must not be formatted before this.</span></label>
                    }
                    @if (blocker) {
                      <div class="blocker"><mat-icon>lock</mat-icon>
                        <div>{{ blocker }} <a routerLink="/payments">Open Payments</a></div>
                      </div>
                      @if (isOwner) {
                        <label class="check"><input type="checkbox" [(ngModel)]="override">
                          <span>Allow anyway. Write the reason below.</span></label>
                      }
                    }
                    <label class="field-label" for="wf-note">Note{{ override ? '' : ' (optional)' }}</label>
                    <textarea id="wf-note" class="textarea-premium" [(ngModel)]="noteText" rows="2"></textarea>
                    <button class="btn-primary w-full" [disabled]="busy || !canSubmit" (click)="advance()">
                      <mat-icon>check</mat-icon> {{ actionLabel }}
                    </button>
                  } @else if (w.nextStage === 'DELIVERED') {
                    <p class="muted text-sm">The owner or a manager marks this delivered.</p>
                  }
                }
              </div>

              @if (w.warnings.length) {
                <div class="card side-card">
                  <div class="label">Needs attention</div>
                  @for (warning of w.warnings; track warning) {
                    <div class="warn"><mat-icon>warning_amber</mat-icon>{{ warning }}</div>
                  }
                  @if (canWork && w.currentStep >= 3 && !w.backupConfirmedAt) {
                    <button class="btn-secondary btn-sm" [disabled]="busy" (click)="confirmBackup()">Two copies exist</button>
                  }
                </div>
              }

              <!-- Money (finance roles only) -->
              @if (w.paidAmount !== undefined && w.paidAmount !== null) {
                <div class="card side-card">
                  <div class="label">Payment</div>
                  <div class="money"><span>Total</span><strong>{{ w.totalAmount ? (w.totalAmount | currency:'INR':'symbol':'1.0-2') : 'Not set' }}</strong></div>
                  <div class="money"><span>Paid</span><strong>{{ w.paidAmount | currency:'INR':'symbol':'1.0-2' }}</strong></div>
                  @if (w.totalAmount) {
                    <div class="money total"><span>Balance</span><strong>{{ w.balanceAmount | currency:'INR':'symbol':'1.0-2' }}</strong></div>
                  }
                </div>
              }

              <!-- Plan and corrections -->
              @if (canManage && w.orderStatus !== 'CANCELLED') {
                @if (w.task) {
                  <div class="card side-card">
                    <div class="label">Plan this step</div>
                    <label class="field-label" for="wf-owner">Who does it</label>
                    <select id="wf-owner" class="input-premium" [(ngModel)]="planOwnerId">
                      @for (m of team; track m.id) {
                        <option [ngValue]="m.id">{{ m.name }}{{ m.role ? ' (' + (m.role | humanize) + ')' : '' }}</option>
                      }
                    </select>
                    <label class="field-label" for="wf-due">Due date</label>
                    <input id="wf-due" type="date" class="input-premium" [(ngModel)]="planDueDate">
                    @if (w.currentStep < 8) {
                      <label class="check"><input type="checkbox" [(ngModel)]="planAlbum"><span>This booking includes an album</span></label>
                    }
                    <button class="btn-secondary w-full" [disabled]="busy || !planChanged" (click)="savePlan()">Save plan</button>
                  </div>
                }
                @if (w.currentStep > 1) {
                  <details class="card side-card">
                    <summary class="label">Move back to an earlier step</summary>
                    <label class="field-label" for="wf-back">Step</label>
                    <select id="wf-back" class="input-premium" [(ngModel)]="backStage">
                      @for (st of earlierStages; track st.value) { <option [ngValue]="st.value">{{ st.label }}</option> }
                    </select>
                    <label class="field-label" for="wf-why">Reason</label>
                    <textarea id="wf-why" class="textarea-premium" [(ngModel)]="backReason" rows="2"></textarea>
                    <button class="btn-secondary w-full" [disabled]="busy || !backStage || !backReason.trim()" (click)="moveBack()">Move back</button>
                  </details>
                }
              }
            }

            <!-- Stage notes -->
            @if (workflow?.notes?.length) {
              <div class="card notes-card">
                <div class="label" style="margin-bottom:14px">History and notes</div>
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
      width: 100%; background: none; font: inherit; color: inherit; text-align: left;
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
    .pick-next  { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; font-size: 12px; font-weight: 600; color: var(--c-text); margin-top: 5px; }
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
    .wf-right { display: flex; flex-direction: column; gap: 14px; @media (max-width: 900px) { order: -1; } }

    /* Side cards */
    .side-card { padding: 20px; display: flex; flex-direction: column; gap: 10px; }
    details.side-card { display: block; }
    details.side-card[open] > * { margin-top: 10px; }
    details.side-card > summary { cursor: pointer; margin-top: 0; }
    .next-task { font-size: 18px; font-weight: 800; color: var(--c-text); line-height: 1.3; }
    .next-meta { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
    .next-owner { display: flex; align-items: center; gap: 4px; font-size: 13px; color: var(--c-text-2); mat-icon { font-size: 16px; width: 16px; height: 16px; } }
    .side-card .textarea-premium { min-height: 64px; }
    .field-label { font-size: 13px; font-weight: 600; color: var(--c-text); display: block; }
    .check { display: flex; gap: 10px; align-items: flex-start; font-size: 13px; line-height: 1.5; color: var(--c-text); cursor: pointer; }
    .check input { width: 18px; height: 18px; margin: 1px 0 0; accent-color: var(--brand); flex-shrink: 0; }
    .blocker { display: flex; gap: 10px; padding: 12px; border-radius: var(--r-md); background: rgba(239,68,68,0.08); border: 1px solid rgba(239,68,68,0.2); font-size: 13px; line-height: 1.5; color: var(--c-text);
      mat-icon { font-size: 18px; width: 18px; height: 18px; color: var(--danger-text); flex-shrink: 0; }
      a { color: var(--brand-text); font-weight: 700; } }
    .warn { display: flex; align-items: center; gap: 8px; font-size: 13px; font-weight: 600; color: var(--warning-text); mat-icon { font-size: 17px; width: 17px; height: 17px; flex-shrink: 0; } }
    .money { display: flex; justify-content: space-between; font-size: 13px; color: var(--c-text-2); strong { color: var(--c-text); } }
    .money.total { border-top: 1px solid var(--c-border); padding-top: 10px; }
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
  workflow?: WorkflowStatus;
  orders: OrderSummary[] = [];
  ordersLoaded = false;
  tasks = new Map<number, WorkflowTask>();
  team: TeamMember[] = [];
  busy = false;

  noteText = '';
  backupConfirmed = false;
  override = false;
  planOwnerId?: number;
  planDueDate?: string;
  planAlbum = true;
  backStage: WorkflowStage | null = null;
  backReason = '';

  readonly isOwner = this.auth.isSystemAdmin() || this.auth.isStudioAdmin();
  readonly canManage = this.isOwner || this.auth.isManager();
  readonly canWork = this.canManage || this.auth.hasAnyRole(
    ['ROLE_PHOTOGRAPHER', 'ROLE_VIDEOGRAPHER', 'ROLE_EDITOR', 'ROLE_ALBUM_DESIGNER', 'ROLE_FREELANCER']);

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

  /** What the button says for reaching each stage. */
  private readonly actions: Record<WorkflowStage, string> = {
    BOOKING_CONFIRMED:      'Confirm booking',
    SHOOT_COMPLETED:        'Shoot is done',
    PHOTOS_COPIED:          'Photos are backed up',
    UPLOADED_FOR_SELECTION: 'Previews are uploaded',
    CLIENT_SELECTED_PHOTOS: 'Customer has selected',
    SENT_FOR_EDITING:       'Sent for editing',
    EDITING_COMPLETED:      'Editing is done and checked',
    ALBUM_DESIGNING:        'Start album design',
    PRINTING:               'Design approved, send to print',
    DELIVERED:              'Mark delivered'
  };

  constructor(private api: ApiService, private auth: AuthService, private route: ActivatedRoute,
              private router: Router, private toastr: ToastrService) {}

  get isEnquiry()         { return this.workflow?.orderStatus === 'INQUIRY'; }
  get currentStep()       { return this.workflow ? (this.isEnquiry ? 0 : this.workflow.currentStep) : 0; }
  get currentStageLabel() { return this.workflow?.currentStageLabel || ''; }
  get visibleStages()     { return this.workflow?.albumIncluded === false ? this.allStages.filter(s => s.value !== 'ALBUM_DESIGNING' && s.value !== 'PRINTING') : this.allStages; }
  get earlierStages()     { return this.visibleStages.filter(s => s.step < this.currentStep); }
  get progressPct() {
    const i = this.visibleStages.findIndex(s => s.step === this.currentStep);
    return i <= 0 ? 0 : (i / (this.visibleStages.length - 1)) * 100;
  }

  get canAct(): boolean {
    const next = this.workflow?.nextStage;
    return next === 'DELIVERED' || this.isEnquiry ? this.canManage : this.canWork;
  }
  get actionLabel(): string { return this.workflow?.nextStage ? this.actions[this.workflow.nextStage] : ''; }

  /** Why this step can't be finished yet because of money; empty when it can. */
  get blocker(): string {
    const w = this.workflow;
    if (!w) return '';
    if (this.isEnquiry) return (w.paidAmount ?? 0) > 0 ? '' : 'No advance payment is recorded for this booking.';
    if (w.nextStage !== 'DELIVERED') return '';
    if (!w.totalAmount) return 'No price is set for this booking, so the balance can’t be checked.';
    return (w.balanceAmount ?? 0) > 0 ? `₹${w.balanceAmount!.toLocaleString('en-IN')} is still to be paid.` : '';
  }
  get canSubmit(): boolean {
    if (this.workflow?.nextStage === 'PHOTOS_COPIED' && !this.backupConfirmed) return false;
    return !this.blocker || (this.override && !!this.noteText.trim());
  }
  get planChanged(): boolean {
    const w = this.workflow;
    return !!w && (this.planOwnerId !== w.ownerId || (!!this.planDueDate && this.planDueDate !== w.dueDate) || this.planAlbum !== w.albumIncluded);
  }

  ngOnInit() {
    // Follows the address, so browser back and links from other pages work.
    this.route.queryParams.subscribe(qp => {
      const id = qp['orderId'] ? +qp['orderId'] : undefined;
      this.orderId = id;
      this.workflow = undefined;
      if (id) this.loadWorkflow(id); else this.loadOrders();
    });
    if (this.canManage) this.api.getWorkflowTeam().subscribe(t => this.team = t);
  }

  selectOrder(id: number) {
    this.router.navigate([], { relativeTo: this.route, queryParams: { orderId: id } });
  }

  backToList() {
    this.router.navigate([], { relativeTo: this.route, queryParams: {} });
  }

  private loadOrders() {
    this.api.getOrders({ page: 0, size: 50 }).subscribe(r => { this.orders = r.content; this.ordersLoaded = true; });
    this.api.getWorkflowTasks().subscribe(l => this.tasks = new Map(l.open.map(t => [t.orderId, t])));
  }

  private loadWorkflow(id: number) {
    this.api.getWorkflow(id).subscribe(w => { if (this.orderId === id) this.show(w); });
  }

  private show(w: WorkflowStatus) {
    this.workflow = w;
    this.noteText = '';
    this.backupConfirmed = false;
    this.override = false;
    this.planOwnerId = w.ownerId;
    this.planDueDate = w.dueDate;
    this.planAlbum = w.albumIncluded;
    this.backStage = null;
    this.backReason = '';
  }

  private run(request: Observable<WorkflowStatus>, message: string) {
    this.busy = true;
    request.pipe(finalize(() => this.busy = false)).subscribe({
      next: w => { this.show(w); this.toastr.success(message); },
      error: () => { /* the interceptor shows the reason */ }
    });
  }

  advance() {
    const w = this.workflow;
    if (!w?.nextStage) return;
    const note = this.noteText.trim() || undefined;
    const label = this.allStages.find(s => s.value === w.nextStage)!.label;
    this.run(this.isEnquiry
      ? this.api.confirmBooking(w.orderId, { note, override: this.override })
      : this.api.advanceWorkflow(w.orderId, { stage: w.nextStage, note, backupConfirmed: this.backupConfirmed, override: this.override }),
      `Moved to: ${label}`);
  }

  confirmBackup() {
    this.run(this.api.confirmBackup(this.workflow!.orderId), 'Backup confirmed');
  }

  savePlan() {
    const w = this.workflow!;
    this.run(this.api.updateWorkflowPlan(w.orderId, {
      ownerId: this.planOwnerId !== w.ownerId ? this.planOwnerId : undefined,
      dueDate: this.planDueDate && this.planDueDate !== w.dueDate ? this.planDueDate : undefined,
      albumIncluded: this.planAlbum !== w.albumIncluded ? this.planAlbum : undefined
    }), 'Plan saved');
  }

  moveBack() {
    this.run(this.api.moveWorkflowBack(this.workflow!.orderId, this.backStage!, this.backReason.trim()), 'Moved back');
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
