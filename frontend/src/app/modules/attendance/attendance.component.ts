import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import {
  AttendanceRecord, AttendanceRosterEntry, AttendanceStats, AttendanceStatus,
  ATTENDANCE_STATUS_LABEL, ATTENDANCE_STATUS_COLOR
} from '../../shared/models/attendance.models';

const STATUS_ORDER: AttendanceStatus[] = ['PRESENT', 'ABSENT', 'HALF_DAY', 'LEAVE', 'HOLIDAY'];

function toIso(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function todayIso(): string {
  return toIso(new Date());
}

@Component({
  selector: 'app-attendance',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule],
  template: `
    <div class="attendance-wrap">

      <div class="page-header">
        <div class="header-left">
          <div class="header-icon" style="background:linear-gradient(135deg,#3b82f6,#10b981)">
            <mat-icon>fact_check</mat-icon>
          </div>
          <div>
            <h1 class="page-title">Attendance</h1>
            <p class="page-sub">{{ canManage ? 'Mark and track daily staff attendance' : 'Your attendance record' }}</p>
          </div>
        </div>
        @if (canManage) {
          <div class="tab-switch">
            <button class="tab-btn" [class.active]="view === 'roster'" (click)="view = 'roster'">Team Roster</button>
            <button class="tab-btn" [class.active]="view === 'my'" (click)="view = 'my'; loadMy()">My Attendance</button>
          </div>
        }
      </div>

      <!-- ══════════ TEAM ROSTER (MANAGER+) ══════════ -->
      @if (canManage && view === 'roster') {

        <div class="date-bar card">
          <button class="icon-btn" (click)="shiftDate(-1)"><mat-icon>chevron_left</mat-icon></button>
          <input type="date" class="form-control date-input" [(ngModel)]="selectedDate" (change)="loadRoster()">
          <button class="icon-btn" (click)="shiftDate(1)"><mat-icon>chevron_right</mat-icon></button>
          <button class="btn-secondary btn-sm" (click)="goToday()">Today</button>
        </div>

        @if (stats) {
          <div class="stats-grid">
            <div class="stat-card">
              <div class="stat-icon" style="background:linear-gradient(135deg,#10b981,#059669)"><mat-icon>check_circle</mat-icon></div>
              <div class="stat-body"><div class="stat-num">{{ stats.present }}</div><div class="stat-label">Present</div></div>
            </div>
            <div class="stat-card">
              <div class="stat-icon" style="background:linear-gradient(135deg,#ef4444,#dc2626)"><mat-icon>cancel</mat-icon></div>
              <div class="stat-body"><div class="stat-num">{{ stats.absent }}</div><div class="stat-label">Absent</div></div>
            </div>
            <div class="stat-card">
              <div class="stat-icon" style="background:linear-gradient(135deg,#f59e0b,#f97316)"><mat-icon>schedule</mat-icon></div>
              <div class="stat-body"><div class="stat-num">{{ stats.halfDay }}</div><div class="stat-label">Half Day</div></div>
            </div>
            <div class="stat-card">
              <div class="stat-icon" style="background:linear-gradient(135deg,#6366f1,#8b5cf6)"><mat-icon>beach_access</mat-icon></div>
              <div class="stat-body"><div class="stat-num">{{ stats.leave }}</div><div class="stat-label">Leave</div></div>
            </div>
            <div class="stat-card">
              <div class="stat-icon" style="background:linear-gradient(135deg,#64748b,#94a3b8)"><mat-icon>help_outline</mat-icon></div>
              <div class="stat-body"><div class="stat-num">{{ stats.unmarked }}</div><div class="stat-label">Unmarked</div></div>
            </div>
          </div>
        }

        <div class="roster-list card">
          @if (loadingRoster) {
            <div class="empty-state"><div class="skeleton" style="height:300px"></div></div>
          } @else if (roster.length === 0) {
            <div class="empty-state">
              <mat-icon>groups</mat-icon>
              <p>No active employees found for this studio.</p>
            </div>
          } @else {
            <table class="data-table">
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Mark</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                @for (row of roster; track row.employeeId) {
                  <tr>
                    <td>
                      <div class="emp-name">{{ row.employeeName }}</div>
                      <div class="emp-sub">{{ row.employeeCode }}</div>
                    </td>
                    <td>{{ row.role }}</td>
                    <td>
                      @if (row.status) {
                        <span class="status-pill" [style.background]="statusColor(row.status)+'18'" [style.color]="statusColor(row.status)">
                          {{ statusLabel(row.status) }}
                        </span>
                      } @else {
                        <span class="status-pill unmarked">Not marked</span>
                      }
                    </td>
                    <td>
                      <div class="mark-buttons">
                        @for (s of statusOptions; track s.value) {
                          <button class="mark-btn" [class.active]="row.status === s.value"
                                  [style.--mc]="s.color" [disabled]="marking === row.employeeId"
                                  [title]="s.label" (click)="quickMark(row, s.value)">
                            {{ s.short }}
                          </button>
                        }
                      </div>
                    </td>
                    <td>
                      <button class="icon-btn" (click)="openDetail(row)" title="Details / times / notes">
                        <mat-icon>edit_note</mat-icon>
                      </button>
                      @if (row.attendanceId && canDelete) {
                        <button class="icon-btn danger" (click)="unmark(row)" title="Unmark">
                          <mat-icon>delete_outline</mat-icon>
                        </button>
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          }
        </div>
      }

      <!-- ══════════ MY ATTENDANCE ══════════ -->
      @if (view === 'my') {

        <div class="date-bar card">
          <button class="icon-btn" (click)="shiftMonth(-1)"><mat-icon>chevron_left</mat-icon></button>
          <div class="month-label">{{ monthLabel }}</div>
          <button class="icon-btn" (click)="shiftMonth(1)"><mat-icon>chevron_right</mat-icon></button>
        </div>

        <div class="stats-grid stats-grid-4">
          <div class="stat-card">
            <div class="stat-icon" style="background:linear-gradient(135deg,#10b981,#059669)"><mat-icon>check_circle</mat-icon></div>
            <div class="stat-body"><div class="stat-num">{{ myCount('PRESENT') }}</div><div class="stat-label">Present</div></div>
          </div>
          <div class="stat-card">
            <div class="stat-icon" style="background:linear-gradient(135deg,#ef4444,#dc2626)"><mat-icon>cancel</mat-icon></div>
            <div class="stat-body"><div class="stat-num">{{ myCount('ABSENT') }}</div><div class="stat-label">Absent</div></div>
          </div>
          <div class="stat-card">
            <div class="stat-icon" style="background:linear-gradient(135deg,#f59e0b,#f97316)"><mat-icon>schedule</mat-icon></div>
            <div class="stat-body"><div class="stat-num">{{ myCount('HALF_DAY') }}</div><div class="stat-label">Half Day</div></div>
          </div>
          <div class="stat-card">
            <div class="stat-icon" style="background:linear-gradient(135deg,#6366f1,#8b5cf6)"><mat-icon>beach_access</mat-icon></div>
            <div class="stat-body"><div class="stat-num">{{ myCount('LEAVE') }}</div><div class="stat-label">Leave</div></div>
          </div>
        </div>

        <div class="roster-list card">
          @if (loadingMy) {
            <div class="empty-state"><div class="skeleton" style="height:300px"></div></div>
          } @else if (myRecords.length === 0) {
            <div class="empty-state">
              <mat-icon>event_busy</mat-icon>
              <p>No attendance recorded for this month yet.</p>
            </div>
          } @else {
            <table class="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Status</th>
                  <th>Check In</th>
                  <th>Check Out</th>
                  <th>Notes</th>
                </tr>
              </thead>
              <tbody>
                @for (r of myRecords; track r.id) {
                  <tr>
                    <td>{{ r.date | date:'EEE, dd MMM' }}</td>
                    <td>
                      <span class="status-pill" [style.background]="statusColor(r.status)+'18'" [style.color]="statusColor(r.status)">
                        {{ statusLabel(r.status) }}
                      </span>
                    </td>
                    <td>{{ r.checkInTime || '—' }}</td>
                    <td>{{ r.checkOutTime || '—' }}</td>
                    <td class="emp-sub">{{ r.notes || '—' }}</td>
                  </tr>
                }
              </tbody>
            </table>
          }
        </div>
      }
    </div>

    <!-- Detail modal: check-in/out + notes for one roster row -->
    @if (detailRow) {
      <div class="modal-overlay" (click)="closeDetail()">
        <div class="modal-panel" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3>{{ detailRow.employeeName }} — {{ selectedDate | date:'dd MMM yyyy' }}</h3>
            <button class="icon-btn" (click)="closeDetail()"><mat-icon>close</mat-icon></button>
          </div>
          <div class="modal-body">
            <div class="form-group">
              <label>Status</label>
              <select class="form-control" [(ngModel)]="detailForm.status">
                @for (s of statusOptions; track s.value) {
                  <option [value]="s.value">{{ s.label }}</option>
                }
              </select>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label>Check In</label>
                <input type="time" class="form-control" [(ngModel)]="detailForm.checkInTime">
              </div>
              <div class="form-group">
                <label>Check Out</label>
                <input type="time" class="form-control" [(ngModel)]="detailForm.checkOutTime">
              </div>
            </div>
            <div class="form-group">
              <label>Notes</label>
              <textarea class="form-control" rows="3" [(ngModel)]="detailForm.notes" placeholder="Optional notes..."></textarea>
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn-secondary" (click)="closeDetail()">Cancel</button>
            <button class="btn-primary" (click)="saveDetail()" [disabled]="saving">
              {{ saving ? 'Saving…' : 'Save' }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
  styles: [`
    .attendance-wrap { padding: var(--sp-4); max-width: 1400px; margin: 0 auto; }

    .page-header { display:flex; align-items:center; justify-content:space-between; margin-bottom:var(--sp-4); flex-wrap:wrap; gap:var(--sp-3); }
    .header-left { display:flex; align-items:center; gap:14px; }
    .header-icon { width:48px; height:48px; border-radius:var(--r-lg); display:flex; align-items:center; justify-content:center; mat-icon { color:white; font-size:24px; } }
    .page-title { font-size:22px; font-weight:800; color:var(--c-text); margin:0; }
    .page-sub { font-size:13px; color:var(--c-text-3); margin:2px 0 0; }

    .tab-switch { display:flex; gap:4px; background:var(--c-surface-2); border:1px solid var(--c-border); border-radius:var(--r-lg); padding:3px; }
    .tab-btn { padding:7px 14px; border:none; background:transparent; border-radius:var(--r-md); font-size:12.5px; font-weight:700; color:var(--c-text-3); cursor:pointer; transition:all var(--t-fast); &.active { background:var(--brand); color:white; } }

    .date-bar { display:flex; align-items:center; gap:10px; padding:var(--sp-2) var(--sp-3); margin-bottom:var(--sp-3); }
    .date-input { max-width:180px; }
    .month-label { font-size:14px; font-weight:700; color:var(--c-text); min-width:140px; text-align:center; }
    .btn-sm { padding:6px 12px; font-size:12px; }

    .stats-grid { display:grid; grid-template-columns:repeat(5,1fr); gap:var(--sp-3); margin-bottom:var(--sp-3); }
    .stats-grid-4 { grid-template-columns:repeat(4,1fr); }
    .stat-card { display:flex; align-items:center; gap:12px; padding:var(--sp-3); background:var(--c-surface); border:1px solid var(--c-border); border-radius:var(--r-lg); }
    .stat-icon { width:44px; height:44px; border-radius:var(--r-md); display:flex; align-items:center; justify-content:center; flex-shrink:0; mat-icon { color:white; font-size:22px; } }
    .stat-num { font-size:24px; font-weight:800; color:var(--c-text); line-height:1; }
    .stat-label { font-size:12px; color:var(--c-text-3); margin-top:3px; }

    .data-table { width:100%; border-collapse:collapse; }
    .data-table th { font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:0.8px; color:var(--c-text-3); padding:10px 12px; border-bottom:1px solid var(--c-border); text-align:left; }
    .data-table td { padding:10px 12px; border-bottom:1px solid var(--c-border); font-size:13px; color:var(--c-text); vertical-align:middle; }
    .emp-name { font-weight:600; color:var(--c-text); }
    .emp-sub { font-size:11px; color:var(--c-text-3); margin-top:2px; }

    .status-pill { font-size:11px; font-weight:700; padding:3px 10px; border-radius:var(--r-full); white-space:nowrap; }
    .status-pill.unmarked { background:var(--c-surface-2); color:var(--c-text-3); }

    .mark-buttons { display:flex; gap:4px; }
    .mark-btn { width:30px; height:26px; border-radius:var(--r-md); border:1.5px solid var(--c-border); background:var(--c-surface); font-size:10.5px; font-weight:800; color:var(--c-text-3); cursor:pointer; transition:all var(--t-fast); &:hover { border-color:var(--mc); color:var(--mc); } &.active { background:var(--mc); border-color:var(--mc); color:white; } &:disabled { opacity:0.5; cursor:not-allowed; } }

    .icon-btn { background:none; border:none; cursor:pointer; color:var(--c-text-3); display:inline-flex; align-items:center; padding:4px; border-radius:var(--r-md); &:hover { background:var(--c-surface-2); color:var(--c-text); } &.danger:hover { color:var(--danger); } }

    .modal-overlay { position:fixed; inset:0; background:rgba(0,0,0,0.5); z-index:1000; display:flex; align-items:center; justify-content:center; padding:var(--sp-4); }
    .modal-panel { background:var(--c-surface); border:1px solid var(--c-border); border-radius:var(--r-xl); width:100%; max-width:480px; max-height:90vh; overflow-y:auto; }
    .modal-header { display:flex; align-items:center; justify-content:space-between; padding:var(--sp-3) var(--sp-4); border-bottom:1px solid var(--c-border); h3 { font-size:15px; font-weight:700; margin:0; } }
    .modal-body { padding:var(--sp-4); display:flex; flex-direction:column; gap:var(--sp-3); }
    .modal-footer { display:flex; justify-content:flex-end; gap:var(--sp-2); padding:var(--sp-3) var(--sp-4); border-top:1px solid var(--c-border); }

    .form-row { display:grid; grid-template-columns:1fr 1fr; gap:var(--sp-3); }
    .form-group { display:flex; flex-direction:column; gap:6px; label { font-size:12px; font-weight:700; color:var(--c-text-2); text-transform:uppercase; letter-spacing:0.5px; } }
    .form-control { padding:9px 12px; border:1px solid var(--c-border); border-radius:var(--r-md); background:var(--c-surface-2); color:var(--c-text); font-size:13px; outline:none; width:100%; box-sizing:border-box; transition:border-color var(--t-fast); &:focus { border-color:var(--brand); } }

    @media (max-width: 900px) {
      .stats-grid, .stats-grid-4 { grid-template-columns: 1fr 1fr; }
      .data-table { display:block; overflow-x:auto; }
    }
  `]
})
export class AttendanceComponent implements OnInit {
  canManage = false;
  canDelete = false;
  view: 'roster' | 'my' = 'roster';

  selectedDate = todayIso();
  roster: AttendanceRosterEntry[] = [];
  stats: AttendanceStats | null = null;
  loadingRoster = false;
  marking: number | null = null;

  selectedYear = new Date().getFullYear();
  selectedMonth = new Date().getMonth() + 1;
  myRecords: AttendanceRecord[] = [];
  loadingMy = false;

  detailRow: AttendanceRosterEntry | null = null;
  detailForm: { status: AttendanceStatus; checkInTime?: string; checkOutTime?: string; notes?: string } =
    { status: 'PRESENT' };
  saving = false;

  statusOptions = STATUS_ORDER.map(value => ({
    value,
    label: ATTENDANCE_STATUS_LABEL[value],
    color: ATTENDANCE_STATUS_COLOR[value],
    short: value === 'HALF_DAY' ? 'HD' : ATTENDANCE_STATUS_LABEL[value][0]
  }));

  constructor(private api: ApiService, private auth: AuthService, private toastr: ToastrService) {}

  ngOnInit(): void {
    this.canManage = this.auth.isSystemAdmin() || this.auth.isStudioAdmin() || this.auth.isManager();
    this.canDelete = this.auth.isSystemAdmin() || this.auth.isStudioAdmin();
    this.view = this.canManage ? 'roster' : 'my';

    if (this.view === 'roster') {
      this.loadRoster();
    } else {
      this.loadMy();
    }
  }

  statusLabel(s: AttendanceStatus): string { return ATTENDANCE_STATUS_LABEL[s]; }
  statusColor(s: AttendanceStatus): string { return ATTENDANCE_STATUS_COLOR[s]; }

  // ── Team roster ──────────────────────────────
  loadRoster(): void {
    this.loadingRoster = true;
    this.api.getAttendanceRoster(this.selectedDate).subscribe({
      next: r => { this.roster = r; this.loadingRoster = false; },
      error: () => { this.loadingRoster = false; }
    });
    this.api.getAttendanceStats(this.selectedDate).subscribe(s => this.stats = s);
  }

  shiftDate(days: number): void {
    const [y, m, d] = this.selectedDate.split('-').map(Number);
    const date = new Date(y, m - 1, d + days);
    this.selectedDate = toIso(date);
    this.loadRoster();
  }

  goToday(): void {
    this.selectedDate = todayIso();
    this.loadRoster();
  }

  quickMark(row: AttendanceRosterEntry, status: AttendanceStatus): void {
    this.marking = row.employeeId;
    this.api.markAttendance({
      employeeId: row.employeeId,
      date: this.selectedDate,
      status,
      checkInTime: row.checkInTime,
      checkOutTime: row.checkOutTime,
      notes: row.notes
    }).subscribe({
      next: () => {
        this.marking = null;
        this.toastr.success(`Marked ${row.employeeName} as ${this.statusLabel(status)}`);
        this.loadRoster();
      },
      error: () => { this.marking = null; }
    });
  }

  openDetail(row: AttendanceRosterEntry): void {
    this.detailRow = row;
    this.detailForm = {
      status: row.status || 'PRESENT',
      checkInTime: row.checkInTime,
      checkOutTime: row.checkOutTime,
      notes: row.notes
    };
  }

  closeDetail(): void {
    this.detailRow = null;
  }

  saveDetail(): void {
    if (!this.detailRow) return;
    this.saving = true;
    this.api.markAttendance({
      employeeId: this.detailRow.employeeId,
      date: this.selectedDate,
      status: this.detailForm.status,
      checkInTime: this.detailForm.checkInTime,
      checkOutTime: this.detailForm.checkOutTime,
      notes: this.detailForm.notes
    }).subscribe({
      next: () => {
        this.saving = false;
        this.toastr.success('Attendance saved');
        this.closeDetail();
        this.loadRoster();
      },
      error: () => { this.saving = false; }
    });
  }

  unmark(row: AttendanceRosterEntry): void {
    if (!row.attendanceId) return;
    if (!confirm(`Unmark attendance for ${row.employeeName} on this date?`)) return;
    this.api.deleteAttendance(row.attendanceId).subscribe(() => {
      this.toastr.success('Attendance unmarked');
      this.loadRoster();
    });
  }

  // ── My attendance ────────────────────────────
  get monthLabel(): string {
    return new Date(this.selectedYear, this.selectedMonth - 1, 1)
      .toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  }

  loadMy(): void {
    this.loadingMy = true;
    this.api.getMyAttendance(this.selectedYear, this.selectedMonth).subscribe({
      next: r => { this.myRecords = r; this.loadingMy = false; },
      error: () => { this.loadingMy = false; }
    });
  }

  shiftMonth(delta: number): void {
    let m = this.selectedMonth + delta;
    let y = this.selectedYear;
    if (m < 1) { m = 12; y--; } else if (m > 12) { m = 1; y++; }
    this.selectedMonth = m;
    this.selectedYear = y;
    this.loadMy();
  }

  myCount(status: AttendanceStatus): number {
    return this.myRecords.filter(r => r.status === status).length;
  }
}
