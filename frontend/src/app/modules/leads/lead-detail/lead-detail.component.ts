import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { LeadService } from '../../../core/services/lead.service';
import {
  Lead, LeadStatus, STATUS_LABELS, STATUS_COLORS, SOURCE_LABELS, EVENT_LABELS
} from '../../../shared/models/lead.models';

@Component({
  selector: 'app-lead-detail',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, MatIconModule, MatTooltipModule],
  template: `
    <div class="detail-wrap">

      <!-- Back -->
      <a routerLink="/leads" class="back-link">
        <mat-icon>arrow_back</mat-icon> Back to Leads
      </a>

      @if (loading) {
        <div class="skeleton" style="height:400px;border-radius:var(--r-lg)"></div>
      } @else if (lead) {

        <!-- Header -->
        <div class="lead-header card">
          <div class="lead-avatar">{{ lead.name.charAt(0).toUpperCase() }}</div>
          <div class="lead-meta">
            <h1 class="lead-name">{{ lead.name }}</h1>
            <div class="lead-contacts">
              <a [href]="'tel:'+lead.mobile" class="contact-chip">
                <mat-icon>phone</mat-icon> {{ lead.mobile }}
              </a>
              @if (lead.email) {
                <a [href]="'mailto:'+lead.email" class="contact-chip">
                  <mat-icon>email</mat-icon> {{ lead.email }}
                </a>
              }
              @if (lead.mobile) {
                <a [href]="'https://wa.me/91'+lead.mobile" target="_blank" class="contact-chip whatsapp">
                  <mat-icon>chat</mat-icon> WhatsApp
                </a>
              }
            </div>
            <div class="lead-tags">
              <span class="source-tag">{{ sourceLabels[lead.source] }}</span>
              @if (lead.eventType) {
                <span class="badge">{{ eventLabels[lead.eventType] }}</span>
              }
              @if (lead.location) {
                <span class="loc-tag"><mat-icon>place</mat-icon>{{ lead.location }}</span>
              }
            </div>
          </div>
          <div class="lead-actions">
            <!-- Status Selector -->
            <div class="status-wrap">
              <span class="status-pill" [style.background]="statusColor(lead.status)+'18'"
                [style.color]="statusColor(lead.status)">
                {{ statusLabels[lead.status] }}
              </span>
              <select class="status-select" [(ngModel)]="selectedStatus" (change)="onStatusChange()">
                @for (s of statuses; track s.value) {
                  <option [value]="s.value">{{ s.label }}</option>
                }
              </select>
            </div>
            @if (lead.status !== 'CONVERTED' && lead.status !== 'LOST') {
              <button class="btn-primary convert-btn" (click)="showConvertConfirm=true">
                <mat-icon>sync_alt</mat-icon> Convert to Booking
              </button>
            }
            @if (lead.convertedOrderId) {
              <a [routerLink]="['/orders', lead.convertedOrderId]" class="btn-secondary">
                <mat-icon>open_in_new</mat-icon> View Booking
              </a>
            }
          </div>
        </div>

        <div class="detail-grid">

          <!-- Left Column -->
          <div class="detail-left">

            <!-- Event Details -->
            <div class="card detail-section">
              <h3 class="section-title"><mat-icon>event</mat-icon> Event Details</h3>
              <div class="info-grid">
                <div class="info-item">
                  <span class="info-label">Event Type</span>
                  <span class="info-val">{{ lead.eventType ? eventLabels[lead.eventType] : '—' }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">Event Date</span>
                  <span class="info-val">{{ lead.eventDate ? (lead.eventDate | date:'dd MMM yyyy') : '—' }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">Location</span>
                  <span class="info-val">{{ lead.location || '—' }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">Budget</span>
                  <span class="info-val">{{ lead.budget ? ('₹' + (lead.budget | number)) : '—' }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">Received</span>
                  <span class="info-val">{{ lead.createdAt | date:'dd MMM yyyy, h:mm a' }}</span>
                </div>
                <div class="info-item">
                  <span class="info-label">Lead Source</span>
                  <span class="info-val">{{ sourceLabels[lead.source] }}</span>
                </div>
              </div>
              @if (lead.message) {
                <div class="message-box">
                  <div class="info-label" style="margin-bottom:6px">Message from client</div>
                  <p class="message-text">{{ lead.message }}</p>
                </div>
              }
            </div>

            <!-- Assignment -->
            <div class="card detail-section">
              <h3 class="section-title"><mat-icon>person_pin</mat-icon> Assignment</h3>
              @if (lead.assignedToName) {
                <div class="assigned-row">
                  <div class="user-avatar avatar-gradient" style="width:36px;height:36px;font-size:14px">
                    {{ lead.assignedToName.charAt(0) }}
                  </div>
                  <div>
                    <div class="info-val">{{ lead.assignedToName }}</div>
                    <div class="info-label">Assigned {{ lead.assignedAt | date:'dd MMM' }}</div>
                  </div>
                  <button class="icon-btn" (click)="lead.assignedToName=''">
                    <mat-icon>close</mat-icon>
                  </button>
                </div>
              } @else {
                <p class="info-label">Not assigned yet</p>
              }
            </div>

          </div>

          <!-- Right Column: Follow-up Timeline -->
          <div class="detail-right">
            <div class="card detail-section follow-section">
              <div class="follow-header">
                <h3 class="section-title"><mat-icon>timeline</mat-icon> Follow-Up History</h3>
                <button class="btn-secondary btn-sm" (click)="showFollowUp=true">
                  <mat-icon>add</mat-icon> Add Follow-Up
                </button>
              </div>

              @if (lead.followUps?.length) {
                <div class="timeline-v">
                  @for (f of lead.followUps; track f.id) {
                    <div class="tl-item">
                      <div class="tl-dot"></div>
                      <div class="tl-body">
                        <div class="tl-header">
                          <span class="tl-by">{{ f.createdByName }}</span>
                          <span class="tl-date">{{ f.createdAt | date:'dd MMM, h:mm a' }}</span>
                        </div>
                        <p class="tl-notes">{{ f.notes }}</p>
                        @if (f.statusAfter) {
                          <span class="status-pill sm" [style.background]="statusColor(f.statusAfter)+'18'"
                            [style.color]="statusColor(f.statusAfter)">
                            → {{ statusLabels[f.statusAfter] }}
                          </span>
                        }
                        @if (f.nextFollowUpDate) {
                          <div class="tl-next">
                            <mat-icon>schedule</mat-icon>
                            Next follow-up: {{ f.nextFollowUpDate | date:'dd MMM yyyy' }}
                          </div>
                        }
                      </div>
                    </div>
                  }
                </div>
              } @else {
                <div class="empty-state" style="padding:var(--sp-4)">
                  <mat-icon>forum</mat-icon>
                  <p>No follow-ups yet</p>
                </div>
              }
            </div>
          </div>
        </div>
      }

    </div>

    <!-- Follow-up modal -->
    @if (showFollowUp) {
      <div class="modal-overlay" (click)="showFollowUp=false">
        <div class="modal-panel" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3>Add Follow-Up</h3>
            <button class="icon-btn" (click)="showFollowUp=false"><mat-icon>close</mat-icon></button>
          </div>
          <div class="modal-body">
            <div class="form-group">
              <label>Notes *</label>
              <textarea class="form-control" rows="4" [(ngModel)]="followUp.notes"
                placeholder="What happened? What was discussed?"></textarea>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label>Update Status</label>
                <select class="form-control" [(ngModel)]="followUp.statusAfter">
                  <option value="">Keep current status</option>
                  @for (s of statuses; track s.value) {
                    <option [value]="s.value">{{ s.label }}</option>
                  }
                </select>
              </div>
              <div class="form-group">
                <label>Next Follow-Up Date</label>
                <input class="form-control" type="date" [(ngModel)]="followUp.nextFollowUpDate">
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn-secondary" (click)="showFollowUp=false">Cancel</button>
            <button class="btn-primary" (click)="addFollowUp()" [disabled]="saving">
              {{ saving ? 'Saving…' : 'Add Follow-Up' }}
            </button>
          </div>
        </div>
      </div>
    }

    <!-- Convert confirm -->
    @if (showConvertConfirm) {
      <div class="modal-overlay" (click)="showConvertConfirm=false">
        <div class="modal-panel confirm-panel" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3>Convert to Booking</h3>
            <button class="icon-btn" (click)="showConvertConfirm=false"><mat-icon>close</mat-icon></button>
          </div>
          <div class="modal-body">
            <div class="confirm-info">
              <mat-icon class="confirm-icon">sync_alt</mat-icon>
              <p>This will automatically create:</p>
              <ul>
                <li>A <strong>Client record</strong> for {{ lead?.name }}</li>
                <li>A new <strong>Order (Booking)</strong> linked to this client</li>
                <li>A <strong>Workflow</strong> starting at "Booking Confirmed"</li>
              </ul>
              <p class="confirm-note">The lead status will be marked as <strong>Converted</strong>.</p>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn-secondary" (click)="showConvertConfirm=false">Cancel</button>
            <button class="btn-primary" (click)="convertToBooking()" [disabled]="converting">
              {{ converting ? 'Converting…' : 'Confirm & Convert' }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
  styles: [`
    .detail-wrap { padding:var(--sp-4); max-width:1200px; margin:0 auto; }
    .back-link { display:inline-flex; align-items:center; gap:4px; color:var(--c-text-3); text-decoration:none; font-size:13px; font-weight:600; margin-bottom:var(--sp-3); &:hover { color:var(--brand); } mat-icon { font-size:18px; } }

    .lead-header { display:flex; align-items:flex-start; gap:var(--sp-3); padding:var(--sp-4); margin-bottom:var(--sp-3); flex-wrap:wrap; }
    .lead-avatar { width:64px; height:64px; border-radius:50%; background:var(--grad-brand); display:flex; align-items:center; justify-content:center; font-size:26px; font-weight:800; color:white; flex-shrink:0; }
    .lead-meta { flex:1; min-width:200px; }
    .lead-name { font-size:22px; font-weight:800; color:var(--c-text); margin:0 0 8px; }
    .lead-contacts { display:flex; gap:8px; flex-wrap:wrap; margin-bottom:8px; }
    .contact-chip { display:inline-flex; align-items:center; gap:4px; padding:5px 12px; border-radius:var(--r-full); background:var(--c-surface-2); border:1px solid var(--c-border); font-size:12px; font-weight:600; color:var(--c-text-2); text-decoration:none; &:hover { border-color:var(--brand); color:var(--brand); } mat-icon { font-size:14px; width:14px; height:14px; } }
    .contact-chip.whatsapp:hover { border-color:#25d366; color:#25d366; }
    .lead-tags { display:flex; gap:6px; flex-wrap:wrap; margin-top:6px; }
    .source-tag { font-size:11px; font-weight:600; padding:3px 10px; border-radius:var(--r-full); background:var(--c-surface-2); color:var(--c-text-2); border:1px solid var(--c-border); }
    .badge { font-size:11px; font-weight:700; padding:3px 10px; border-radius:var(--r-full); background:var(--brand-alpha); color:var(--brand); }
    .loc-tag { display:inline-flex; align-items:center; gap:2px; font-size:11px; color:var(--c-text-3); mat-icon { font-size:13px; } }
    .lead-actions { display:flex; align-items:center; gap:var(--sp-2); flex-wrap:wrap; }
    .status-wrap { display:flex; flex-direction:column; align-items:flex-end; gap:4px; }
    .status-pill { font-size:11px; font-weight:700; padding:4px 12px; border-radius:var(--r-full); }
    .status-pill.sm { font-size:10px; padding:2px 8px; }
    .status-select { padding:6px 10px; border:1px solid var(--c-border); border-radius:var(--r-md); background:var(--c-surface-2); color:var(--c-text); font-size:12px; cursor:pointer; }
    .convert-btn { background:linear-gradient(135deg,#10b981,#059669) !important; }

    .detail-grid { display:grid; grid-template-columns:1fr 1fr; gap:var(--sp-3); }
    .detail-section { padding:var(--sp-3); }
    .section-title { display:flex; align-items:center; gap:8px; font-size:14px; font-weight:700; color:var(--c-text); margin:0 0 var(--sp-3); mat-icon { font-size:18px; color:var(--brand); } }

    .info-grid { display:grid; grid-template-columns:1fr 1fr; gap:var(--sp-2); }
    .info-item { display:flex; flex-direction:column; gap:3px; }
    .info-label { font-size:11px; font-weight:700; color:var(--c-text-3); text-transform:uppercase; letter-spacing:0.5px; }
    .info-val { font-size:13px; font-weight:600; color:var(--c-text); }
    .message-box { margin-top:var(--sp-3); padding:var(--sp-2); background:var(--c-surface-2); border-radius:var(--r-md); border-left:3px solid var(--brand); }
    .message-text { font-size:13px; color:var(--c-text-2); margin:0; line-height:1.6; }

    .assigned-row { display:flex; align-items:center; gap:var(--sp-2); }
    .user-avatar { border-radius:50%; background:var(--grad-brand); display:flex; align-items:center; justify-content:center; font-weight:700; color:white; }

    .follow-section { height:100%; }
    .follow-header { display:flex; align-items:center; justify-content:space-between; margin-bottom:var(--sp-3); }
    .timeline-v { display:flex; flex-direction:column; gap:0; padding-left:16px; border-left:2px solid var(--c-border); }
    .tl-item { position:relative; padding:0 0 var(--sp-3) var(--sp-3); }
    .tl-dot { position:absolute; left:-9px; top:4px; width:14px; height:14px; border-radius:50%; background:var(--brand); border:2px solid var(--c-surface); }
    .tl-header { display:flex; align-items:center; justify-content:space-between; margin-bottom:6px; }
    .tl-by { font-size:12px; font-weight:700; color:var(--c-text); }
    .tl-date { font-size:11px; color:var(--c-text-3); }
    .tl-notes { font-size:13px; color:var(--c-text-2); margin:0 0 6px; line-height:1.5; }
    .tl-next { display:flex; align-items:center; gap:4px; font-size:11px; color:var(--c-text-3); margin-top:6px; mat-icon { font-size:13px; } }

    .modal-overlay { position:fixed; inset:0; background:rgba(0,0,0,0.5); z-index:1000; display:flex; align-items:center; justify-content:center; padding:var(--sp-4); }
    .modal-panel { background:var(--c-surface); border:1px solid var(--c-border); border-radius:var(--r-xl); width:100%; max-width:540px; max-height:90vh; overflow-y:auto; }
    .modal-header { display:flex; align-items:center; justify-content:space-between; padding:var(--sp-3) var(--sp-4); border-bottom:1px solid var(--c-border); h3 { font-size:16px; font-weight:700; margin:0; } }
    .modal-body { padding:var(--sp-4); display:flex; flex-direction:column; gap:var(--sp-3); }
    .modal-footer { display:flex; justify-content:flex-end; gap:var(--sp-2); padding:var(--sp-3) var(--sp-4); border-top:1px solid var(--c-border); }

    .form-row { display:grid; grid-template-columns:1fr 1fr; gap:var(--sp-2); }
    .form-group { display:flex; flex-direction:column; gap:6px; label { font-size:12px; font-weight:700; color:var(--c-text-2); text-transform:uppercase; letter-spacing:0.5px; } }
    .form-control { padding:9px 12px; border:1px solid var(--c-border); border-radius:var(--r-md); background:var(--c-surface-2); color:var(--c-text); font-size:13px; outline:none; width:100%; box-sizing:border-box; &:focus { border-color:var(--brand); } }

    .confirm-panel { max-width:420px; }
    .confirm-info { text-align:center; }
    .confirm-icon { font-size:48px; width:48px; height:48px; color:var(--brand); margin-bottom:var(--sp-2); }
    .confirm-info p { font-size:14px; color:var(--c-text-2); }
    .confirm-info ul { text-align:left; font-size:13px; color:var(--c-text-2); line-height:1.8; }
    .confirm-note { font-size:12px; color:var(--c-text-3); margin-top:var(--sp-2); }

    .empty-state { display:flex; flex-direction:column; align-items:center; gap:var(--sp-2); mat-icon { font-size:36px; color:var(--c-text-3); opacity:0.5; } p { font-size:13px; color:var(--c-text-3); margin:0; } }
    .icon-btn { background:none; border:none; cursor:pointer; color:var(--c-text-3); display:flex; align-items:center; padding:4px; border-radius:var(--r-md); &:hover { background:var(--c-surface-2); color:var(--c-text); } }

    @media (max-width: 768px) {
      .detail-grid { grid-template-columns: 1fr; }
      .info-grid { grid-template-columns: 1fr; }
    }
  `]
})
export class LeadDetailComponent implements OnInit {
  private route  = inject(ActivatedRoute);
  private router = inject(Router);
  private svc    = inject(LeadService);

  lead: Lead | null = null;
  loading = false;
  saving = false;
  converting = false;
  showFollowUp = false;
  showConvertConfirm = false;
  selectedStatus = '';
  followUp: any = {};

  sourceLabels = SOURCE_LABELS;
  statusLabels  = STATUS_LABELS;
  eventLabels   = EVENT_LABELS;
  statuses = Object.entries(STATUS_LABELS).map(([value, label]) => ({ value, label }));

  ngOnInit() {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.loading = true;
    this.svc.getById(id).subscribe({
      next: l => { this.lead = l; this.selectedStatus = l.status; this.loading = false; },
      error: () => { this.loading = false; this.router.navigate(['/leads']); }
    });
  }

  onStatusChange() {
    if (!this.lead || this.selectedStatus === this.lead.status) return;
    this.svc.updateStatus(this.lead.id, this.selectedStatus as LeadStatus).subscribe(l => {
      this.lead = l;
      this.selectedStatus = l.status;
    });
  }

  addFollowUp() {
    if (!this.lead || !this.followUp.notes) return;
    this.saving = true;
    this.svc.addFollowUp(this.lead.id, this.followUp).subscribe({
      next: f => {
        this.lead!.followUps = [...(this.lead!.followUps || []), f];
        if (this.followUp.statusAfter) {
          this.lead!.status = this.followUp.statusAfter;
          this.selectedStatus = this.followUp.statusAfter;
        }
        this.followUp = {};
        this.showFollowUp = false;
        this.saving = false;
      },
      error: () => { this.saving = false; }
    });
  }

  convertToBooking() {
    if (!this.lead) return;
    this.converting = true;
    this.svc.convertToBooking(this.lead.id).subscribe({
      next: res => {
        this.converting = false;
        this.showConvertConfirm = false;
        this.router.navigate(['/orders', res.orderId]);
      },
      error: () => { this.converting = false; }
    });
  }

  statusColor(s: LeadStatus) { return STATUS_COLORS[s] ?? '#6366f1'; }
}
