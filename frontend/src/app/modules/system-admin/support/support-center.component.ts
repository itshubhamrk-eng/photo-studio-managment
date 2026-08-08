import { Component, OnInit, inject, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ToastrService } from 'ngx-toastr';
import { SupportTicketService } from '../../../core/services/support-ticket.service';
import { AuthService } from '../../../core/services/auth.service';
import {
  TicketSummary, TicketDetail, TicketStats, TicketAttachment,
  TicketStatus, TicketPriority, TicketCategory, CATEGORY_LABELS, PRIORITY_COLORS, STATUS_COLORS
} from '../../../shared/models/ticket.models';

@Component({
  selector: 'app-support-center',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, MatIconModule, MatTooltipModule],
  template: `
    <div class="admin-support-wrap">

      <!-- Header -->
      <div class="page-header">
        <div class="header-left">
          <div class="header-icon"><mat-icon>support_agent</mat-icon></div>
          <div>
            <h1 class="page-title">Support Tickets</h1>
            <p class="page-sub">Manage and respond to studio support requests</p>
          </div>
        </div>
      </div>

      <!-- Stats Row -->
      @if (stats) {
        <div class="stats-grid">
          <div class="stat-card" [class.active-filter]="filterStatus === ''" (click)="setFilter('')">
            <div class="stat-icon" style="background:linear-gradient(135deg,#6366f1,#8b5cf6)"><mat-icon>confirmation_number</mat-icon></div>
            <div class="stat-body"><div class="stat-num">{{ stats.total }}</div><div class="stat-label">Total</div></div>
          </div>
          <div class="stat-card" [class.active-filter]="filterStatus === 'NEW'" (click)="setFilter('NEW')">
            <div class="stat-icon" style="background:linear-gradient(135deg,#3b82f6,#6366f1)"><mat-icon>fiber_new</mat-icon></div>
            <div class="stat-body"><div class="stat-num">{{ stats.newCount }}</div><div class="stat-label">New</div></div>
          </div>
          <div class="stat-card" [class.active-filter]="filterStatus === 'IN_PROGRESS'" (click)="setFilter('IN_PROGRESS')">
            <div class="stat-icon" style="background:linear-gradient(135deg,#f59e0b,#f97316)"><mat-icon>pending</mat-icon></div>
            <div class="stat-body"><div class="stat-num">{{ stats.inProgressCount }}</div><div class="stat-label">In Progress</div></div>
          </div>
          <div class="stat-card alert-card">
            <div class="stat-icon" style="background:linear-gradient(135deg,#ef4444,#f97316)"><mat-icon>priority_high</mat-icon></div>
            <div class="stat-body"><div class="stat-num">{{ stats.criticalCount }}</div><div class="stat-label">Critical Open</div></div>
          </div>
          <div class="stat-card" [class.active-filter]="filterStatus === 'RESOLVED'" (click)="setFilter('RESOLVED')">
            <div class="stat-icon" style="background:linear-gradient(135deg,#10b981,#059669)"><mat-icon>check_circle</mat-icon></div>
            <div class="stat-body"><div class="stat-num">{{ stats.resolvedCount }}</div><div class="stat-label">Resolved</div></div>
          </div>
        </div>
      }

      <div class="content-grid" [class.panel-open]="!!selected">

        <!-- Left: Ticket List -->
        <div class="list-panel">
          <div class="filter-bar card">
            <select class="filter-select" [(ngModel)]="filterStatus" (change)="loadTickets()">
              <option value="">All Status</option>
              <option value="NEW">New</option>
              <option value="OPEN">Open</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="WAITING_FOR_CUSTOMER">Waiting</option>
              <option value="RESOLVED">Resolved</option>
              <option value="CLOSED">Closed</option>
              <option value="REOPENED">Reopened</option>
            </select>
            <select class="filter-select" [(ngModel)]="filterPriority" (change)="loadTickets()">
              <option value="">All Priority</option>
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
              <option value="CRITICAL">Critical</option>
            </select>
            <select class="filter-select" [(ngModel)]="filterCategory" (change)="loadTickets()">
              <option value="">All Categories</option>
              @for (cat of categories; track cat.value) {
                <option [value]="cat.value">{{ cat.label }}</option>
              }
            </select>
          </div>

          @if (loading) {
            <div class="skeleton-list">
              @for (i of [1,2,3,4,5]; track i) {
                <div class="skeleton" style="height:72px;border-radius:12px"></div>
              }
            </div>
          } @else if (tickets.length === 0) {
            <div class="empty-state">
              <mat-icon>inbox</mat-icon>
              <p>No tickets match your filters</p>
            </div>
          } @else {
            <div class="ticket-list">
              @for (ticket of tickets; track ticket.id) {
                <div class="ticket-row card" [class.selected-row]="selected?.id === ticket.id" (click)="openTicket(ticket)">
                  <div class="tr-left">
                    <div class="ticket-num">{{ ticket.ticketNumber }}</div>
                    <div class="ticket-info">
                      <div class="ticket-subject">{{ ticket.subject }}</div>
                      <div class="ticket-meta">
                        <span class="studio-tag">{{ ticket.studioName }}</span>
                        <span>{{ ticket.createdAt | date:'dd MMM' }}</span>
                        @if (ticket.replyCount > 0) {
                          <span><mat-icon style="font-size:12px;vertical-align:middle">chat</mat-icon> {{ ticket.replyCount }}</span>
                        }
                      </div>
                    </div>
                  </div>
                  <div class="tr-right">
                    <span class="priority-dot" [style.background]="priorityColor(ticket.priority)"
                      [matTooltip]="ticket.priority"></span>
                    <span class="status-badge-sm" [style.color]="statusColor(ticket.status)" [style.background]="statusColor(ticket.status) + '18'">
                      {{ statusLabel(ticket.status) }}
                    </span>
                  </div>
                </div>
              }
            </div>
            @if (totalPages > 1) {
              <div class="pagination">
                <button class="btn-page" [disabled]="currentPage === 0" (click)="goPage(currentPage - 1)">
                  <mat-icon>chevron_left</mat-icon>
                </button>
                <span class="page-info">{{ currentPage + 1 }} / {{ totalPages }}</span>
                <button class="btn-page" [disabled]="currentPage >= totalPages - 1" (click)="goPage(currentPage + 1)">
                  <mat-icon>chevron_right</mat-icon>
                </button>
              </div>
            }
          }
        </div>

        <!-- Right: Detail Panel -->
        @if (selected) {
          <div class="detail-panel card">
            <div class="dp-header">
              <div class="dp-title-row">
                <span class="ticket-num-sm">{{ selected.ticketNumber }}</span>
                <button class="close-panel-btn" (click)="selected = null">
                  <mat-icon>close</mat-icon>
                </button>
              </div>
              <h3 class="dp-subject">{{ selected.subject }}</h3>
              <div class="dp-badges">
                <span class="priority-badge" [style.color]="priorityColor(selected.priority)" [style.background]="priorityColor(selected.priority) + '18'">
                  <span class="dot" [style.background]="priorityColor(selected.priority)"></span>
                  {{ selected.priority }}
                </span>
                <span class="status-badge-lg" [style.color]="statusColor(selected.status)" [style.background]="statusColor(selected.status) + '18'">
                  {{ statusLabel(selected.status) }}
                </span>
              </div>
            </div>

            <div class="dp-meta">
              <div class="meta-item"><span class="meta-lbl">Studio</span><span class="meta-val">{{ selected.studioName }}</span></div>
              <div class="meta-item"><span class="meta-lbl">Category</span><span class="meta-val">{{ categoryLabel(selected.category) }}</span></div>
              <div class="meta-item"><span class="meta-lbl">Raised By</span><span class="meta-val">{{ selected.createdByName }}</span></div>
              <div class="meta-item"><span class="meta-lbl">Created</span><span class="meta-val">{{ selected.createdAt | date:'dd MMM yyyy, HH:mm' }}</span></div>
              @if (selected.firstResponseAt) {
                <div class="meta-item"><span class="meta-lbl">First Response</span><span class="meta-val">{{ selected.firstResponseAt | date:'dd MMM, HH:mm' }}</span></div>
              }
            </div>

            <div class="dp-description">
              <div class="desc-label">Description</div>
              <div class="desc-text">{{ selected.description }}</div>
            </div>

            <!-- Admin Actions -->
            <div class="admin-actions">
              <div class="action-row">
                <label class="action-label">Status</label>
                <select class="action-select" [(ngModel)]="newStatus">
                  <option value="NEW">New</option>
                  <option value="OPEN">Open</option>
                  <option value="IN_PROGRESS">In Progress</option>
                  <option value="WAITING_FOR_CUSTOMER">Waiting for Customer</option>
                  <option value="RESOLVED">Resolved</option>
                  <option value="CLOSED">Closed</option>
                </select>
                <button class="btn-primary btn-xs" (click)="updateStatus()" [disabled]="actioning">Update</button>
              </div>
              <div class="action-row">
                <label class="action-label">Actions</label>
                <button class="btn-secondary btn-xs" (click)="reopenTicket()" [disabled]="actioning">
                  <mat-icon>refresh</mat-icon> Reopen
                </button>
              </div>
            </div>

            <!-- Conversation -->
            <div class="conv-section">
              <div class="conv-label">
                <mat-icon>chat</mat-icon> Conversation
                <span class="reply-count-sm">{{ selected.replies.length }}</span>
              </div>
              <div class="chat-area">
                @for (reply of selected.replies; track reply.id) {
                  <div class="msg-wrap" [class.msg-mine]="reply.systemAdmin" [class.msg-theirs]="!reply.systemAdmin">
                    <div class="msg-av" [class.av-mine]="reply.systemAdmin" [class.av-theirs]="!reply.systemAdmin">{{ initials(reply.repliedByName) }}</div>
                    <div class="msg-bbl" [class.bbl-mine]="reply.systemAdmin" [class.bbl-theirs]="!reply.systemAdmin">
                      <div class="msg-hdr" [class.hdr-mine]="reply.systemAdmin">
                        <span class="msg-author">{{ reply.repliedByName }}</span>
                        @if (reply.systemAdmin) { <span class="admin-tag">Support</span> }
                        @if (reply.internal) { <span class="internal-tag">Internal</span> }
                        <span class="msg-time">{{ reply.createdAt | date:'dd MMM, HH:mm' }}</span>
                      </div>
                      @if (reply.message && reply.message !== '📎 Attachment') {
                        <div class="msg-txt" [class.admin-txt]="reply.systemAdmin" [class.internal-txt]="reply.internal">{{ reply.message }}</div>
                      }
                      @if (reply.attachments?.length) {
                        <div class="attach-row">
                          @for (att of reply.attachments; track att.id) {
                            @if (att.image) {
                              <a [href]="att.fileUrl" target="_blank" class="att-thumb">
                                <img [src]="att.fileUrl" [alt]="att.fileName" loading="lazy">
                              </a>
                            } @else if (att.video) {
                              <video [src]="att.fileUrl" controls preload="metadata" class="att-video"></video>
                            } @else {
                              <a [href]="att.fileUrl" target="_blank" class="att-file">
                                <mat-icon>attach_file</mat-icon> {{ att.fileName }}
                              </a>
                            }
                          }
                        </div>
                      }
                    </div>
                  </div>
                }
                @if (selected.replies.length === 0) {
                  <div class="no-replies-sm">No replies yet</div>
                }
              </div>

              <div class="reply-area">
                <textarea class="reply-input" [formControl]="replyCtrl" rows="3"
                  placeholder="Type your reply..." (keydown.control.enter)="sendReply()"></textarea>
                @if (stagedFiles.length) {
                  <div class="staged-row">
                    @for (f of stagedFiles; track f.name; let i = $index) {
                      <div class="staged-chip">
                        <mat-icon>{{ f.type.startsWith('image/') ? 'image' : f.type.startsWith('video/') ? 'videocam' : 'attach_file' }}</mat-icon>
                        <span>{{ f.name }}</span>
                        <button (click)="removeFile(i)"><mat-icon>close</mat-icon></button>
                      </div>
                    }
                  </div>
                }
                <div class="reply-row">
                  <label class="internal-toggle">
                    <input type="checkbox" [(ngModel)]="internalNote" />
                    <span>Internal note</span>
                  </label>
                  <div class="reply-actions">
                    <button class="attach-btn-sm" (click)="adminFileInput.click()" type="button" matTooltip="Attach photo/video">
                      <mat-icon>attach_file</mat-icon>
                    </button>
                    <input #adminFileInput type="file" multiple accept="image/*,video/*,.pdf"
                      style="display:none" (change)="onFilesSelected($event)">
                    <button class="btn-primary btn-xs" (click)="sendReply()"
                      [disabled]="(replyCtrl.invalid && !stagedFiles.length) || sending">
                      @if (sending) { <span class="spinner-sm"></span> } @else { <mat-icon>send</mat-icon> }
                      Reply
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        }
      </div>
    </div>
  `,
  styles: [`
    .admin-support-wrap { padding:24px; display:flex; flex-direction:column; gap:20px; }
    .page-header { display:flex; align-items:center; justify-content:space-between; }
    .header-left { display:flex; align-items:center; gap:14px; }
    .header-icon { width:48px; height:48px; border-radius:14px; background:linear-gradient(135deg,#f59e0b,#f97316); display:flex; align-items:center; justify-content:center; box-shadow:0 4px 14px rgba(245,158,11,0.3); mat-icon { color:white; font-size:24px; } }
    .page-title { font-size:22px; font-weight:800; color:var(--c-text); margin:0; }
    .page-sub { font-size:13px; color:var(--c-text-3); margin:2px 0 0; }

    .stats-grid { display:grid; grid-template-columns:repeat(5,1fr); gap:12px; }
    .stat-card { background:var(--c-surface); border:1px solid var(--c-border); border-radius:14px; padding:14px 16px; display:flex; align-items:center; gap:12px; cursor:pointer; transition:all var(--t-fast); &:hover { border-color:var(--brand); transform:translateY(-2px); } &.active-filter { border-color:var(--brand); background:rgba(99,102,241,0.06); } }
    .stat-icon { width:40px; height:40px; border-radius:10px; display:flex; align-items:center; justify-content:center; flex-shrink:0; mat-icon { color:white; font-size:20px; } }
    .stat-num { font-size:22px; font-weight:800; color:var(--c-text); line-height:1; }
    .stat-label { font-size:11px; color:var(--c-text-3); font-weight:500; margin-top:2px; }

    .content-grid { display:grid; grid-template-columns:1fr; gap:16px; transition:grid-template-columns var(--t-base); &.panel-open { grid-template-columns:45% 1fr; } }

    .list-panel { display:flex; flex-direction:column; gap:10px; min-width:0; }
    .filter-bar { display:flex; gap:8px; padding:12px 14px; flex-wrap:wrap; }
    .filter-select { background:var(--c-surface-2); border:1px solid var(--c-border); border-radius:8px; padding:6px 10px; font-size:12px; color:var(--c-text); outline:none; flex:1; min-width:90px; &:focus { border-color:var(--brand); } }
    .skeleton-list { display:flex; flex-direction:column; gap:8px; }
    .empty-state { text-align:center; padding:40px; color:var(--c-text-3); mat-icon { font-size:40px; display:block; } p { margin:8px 0 0; } }
    .ticket-list { display:flex; flex-direction:column; gap:6px; }
    .ticket-row { display:flex; align-items:center; justify-content:space-between; padding:11px 13px; cursor:pointer; border-radius:10px; transition:all var(--t-fast); gap:8px; &:hover { border-color:var(--brand); } &.selected-row { border-color:var(--brand); background:rgba(99,102,241,0.05); } }
    .tr-left { display:flex; align-items:center; gap:10px; flex:1; min-width:0; }
    .ticket-num { font-size:11px; font-weight:700; color:var(--brand); font-family:monospace; white-space:nowrap; }
    .ticket-info { flex:1; min-width:0; }
    .ticket-subject { font-size:13px; font-weight:600; color:var(--c-text); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .ticket-meta { display:flex; align-items:center; gap:8px; margin-top:3px; font-size:11px; color:var(--c-text-3); }
    .studio-tag { background:var(--c-surface-2); padding:1px 6px; border-radius:4px; font-weight:600; }
    .tr-right { display:flex; align-items:center; gap:6px; flex-shrink:0; }
    .priority-dot { width:8px; height:8px; border-radius:50%; flex-shrink:0; }
    .status-badge-sm { font-size:10px; font-weight:700; padding:3px 8px; border-radius:var(--r-full); white-space:nowrap; }
    .pagination { display:flex; align-items:center; justify-content:center; gap:10px; padding:8px 0; }
    .btn-page { background:var(--c-surface); border:1px solid var(--c-border); border-radius:7px; width:32px; height:32px; display:flex; align-items:center; justify-content:center; cursor:pointer; color:var(--c-text-2); transition:all var(--t-fast); &:hover:not(:disabled) { border-color:var(--brand); color:var(--brand); } &:disabled { opacity:0.4; cursor:not-allowed; } }
    .page-info { font-size:12px; color:var(--c-text-2); font-weight:600; }

    .detail-panel { padding:20px; display:flex; flex-direction:column; gap:14px; overflow-y:auto; max-height:calc(100vh - 200px); position:sticky; top:20px; }
    .dp-header { display:flex; flex-direction:column; gap:8px; }
    .dp-title-row { display:flex; align-items:center; justify-content:space-between; }
    .ticket-num-sm { font-size:12px; font-weight:700; color:var(--brand); font-family:monospace; }
    .close-panel-btn { background:transparent; border:none; cursor:pointer; color:var(--c-text-3); width:28px; height:28px; display:flex; align-items:center; justify-content:center; border-radius:6px; &:hover { background:var(--c-surface-2); } }
    .dp-subject { font-size:16px; font-weight:800; color:var(--c-text); margin:0; }
    .dp-badges { display:flex; gap:8px; flex-wrap:wrap; }
    .priority-badge, .status-badge-lg { font-size:11px; font-weight:700; padding:4px 10px; border-radius:var(--r-full); display:flex; align-items:center; gap:4px; }
    .dot { width:6px; height:6px; border-radius:50%; }
    .dp-meta { display:grid; grid-template-columns:1fr 1fr; gap:10px; }
    .meta-item { display:flex; flex-direction:column; gap:2px; }
    .meta-lbl { font-size:10px; font-weight:700; text-transform:uppercase; letter-spacing:.6px; color:var(--c-text-3); }
    .meta-val { font-size:12px; font-weight:600; color:var(--c-text); }
    .dp-description { background:var(--c-surface-2); border-radius:8px; padding:12px; }
    .desc-label { font-size:10px; font-weight:700; text-transform:uppercase; letter-spacing:.6px; color:var(--c-text-3); margin-bottom:6px; }
    .desc-text { font-size:13px; color:var(--c-text); line-height:1.6; white-space:pre-wrap; }

    .admin-actions { background:rgba(99,102,241,0.04); border:1px solid var(--c-border); border-radius:10px; padding:12px 14px; display:flex; flex-direction:column; gap:10px; }
    .action-row { display:flex; align-items:center; gap:8px; }
    .action-label { font-size:12px; font-weight:700; color:var(--c-text-2); white-space:nowrap; min-width:70px; }
    .action-select { flex:1; background:var(--c-surface); border:1px solid var(--c-border); border-radius:7px; padding:6px 10px; font-size:12px; color:var(--c-text); outline:none; &:focus { border-color:var(--brand); } }

    .conv-section { display:flex; flex-direction:column; gap:10px; border-top:1px solid var(--c-border); padding-top:12px; }
    .conv-label { display:flex; align-items:center; gap:6px; font-size:13px; font-weight:700; color:var(--c-text); mat-icon { font-size:16px; color:var(--brand); } }
    .reply-count-sm { background:var(--brand-alpha); color:var(--brand); font-size:11px; padding:2px 7px; border-radius:var(--r-full); font-weight:700; }
    .chat-area { display:flex; flex-direction:column; gap:10px; max-height:280px; overflow-y:auto; }
    .no-replies-sm { text-align:center; font-size:12px; color:var(--c-text-3); padding:12px; }
    .msg-wrap { display:flex; align-items:flex-start; gap:8px; }
    .msg-wrap.msg-mine   { flex-direction:row-reverse; }
    .msg-av { width:28px; height:28px; border-radius:50%; display:flex; align-items:center; justify-content:center; font-size:11px; font-weight:700; color:white; flex-shrink:0; }
    .av-mine   { background:linear-gradient(135deg,#1e1b4b,#6366f1); }
    .av-theirs { background:var(--grad-brand); }
    .msg-bbl { max-width:80%; display:flex; flex-direction:column; gap:3px; }
    .bbl-mine   { align-items:flex-end; }
    .bbl-theirs { align-items:flex-start; }
    .msg-hdr { display:flex; align-items:center; gap:4px; }
    .hdr-mine { flex-direction:row-reverse; }
    .msg-author { font-size:11px; font-weight:700; color:var(--c-text); }
    .admin-tag { font-size:9px; font-weight:700; background:var(--grad-brand); color:white; padding:1px 5px; border-radius:var(--r-full); }
    .internal-tag { font-size:9px; font-weight:700; background:rgba(168,85,247,0.15); color:#a855f7; padding:1px 5px; border-radius:var(--r-full); }
    .msg-time { font-size:10px; color:var(--c-text-3); }
    .msg-txt { border:1px solid var(--c-border); border-radius:8px; padding:8px 10px; font-size:12px; color:var(--c-text); line-height:1.5; white-space:pre-wrap; }
    .bbl-mine   .msg-txt { background:rgba(99,102,241,0.08); border-color:rgba(99,102,241,0.2); border-radius:8px 2px 8px 8px; }
    .bbl-theirs .msg-txt { background:var(--c-surface-2); border-radius:2px 8px 8px 8px; }
    .msg-txt.internal-txt { background:rgba(168,85,247,0.06); border-color:rgba(168,85,247,0.2); border-style:dashed; }
    .reply-area { display:flex; flex-direction:column; gap:8px; }
    .reply-input { background:var(--c-surface-2); border:1.5px solid var(--c-border); border-radius:8px; padding:8px 12px; font-size:13px; color:var(--c-text); font-family:'Plus Jakarta Sans',sans-serif; width:100%; box-sizing:border-box; resize:vertical; &:focus { outline:none; border-color:var(--brand); } }
    .reply-row { display:flex; align-items:center; justify-content:space-between; gap:8px; }
    .reply-actions { display:flex; align-items:center; gap:6px; }
    .internal-toggle { display:flex; align-items:center; gap:6px; font-size:11px; color:var(--c-text-2); cursor:pointer; input { accent-color:var(--brand); } }
    .attach-btn-sm { background:var(--c-surface); border:1px solid var(--c-border); border-radius:6px; width:30px; height:30px; display:flex; align-items:center; justify-content:center; cursor:pointer; color:var(--c-text-2); &:hover { border-color:var(--brand); color:var(--brand); } mat-icon { font-size:16px; } }
    .btn-xs { padding:6px 12px; font-size:12px; }

    .staged-row { display:flex; gap:5px; flex-wrap:wrap; padding:4px 0; }
    .staged-chip { display:flex; align-items:center; gap:4px; background:var(--c-surface-2); border:1px solid var(--c-border); border-radius:6px; padding:3px 7px; font-size:11px; color:var(--c-text-2); mat-icon { font-size:13px; color:var(--brand); } button { background:none; border:none; cursor:pointer; padding:0; display:flex; color:var(--c-text-3); &:hover { color:var(--danger); } mat-icon { font-size:13px; } } }

    .attach-row { display:flex; flex-wrap:wrap; gap:6px; margin-top:5px; }
    .att-thumb { img { width:100px; height:75px; object-fit:cover; border-radius:6px; border:1px solid var(--c-border); transition:opacity var(--t-fast); &:hover { opacity:0.85; } } }
    .att-video { max-width:220px; border-radius:6px; border:1px solid var(--c-border); }
    .att-file { display:inline-flex; align-items:center; gap:4px; padding:4px 8px; background:var(--c-surface-2); border:1px solid var(--c-border); border-radius:6px; font-size:11px; color:var(--c-text-2); text-decoration:none; &:hover { color:var(--brand); } mat-icon { font-size:14px; } }

    @media (max-width: 1200px) {
      .stats-grid { grid-template-columns:repeat(3,1fr); }
      .content-grid.panel-open { grid-template-columns:1fr; }
    }
    @media (max-width: 700px) {
      .stats-grid { grid-template-columns:repeat(2,1fr); }
    }
  `]
})
export class SupportCenterComponent implements OnInit {
  private readonly svc    = inject(SupportTicketService);
  private readonly auth   = inject(AuthService);
  private readonly toastr = inject(ToastrService);

  @ViewChild('adminFileInput') adminFileInputRef?: ElementRef<HTMLInputElement>;

  tickets: TicketSummary[] = [];
  stats: TicketStats | null = null;
  selected: TicketDetail | null = null;
  loading = true;
  actioning = false;
  sending = false;
  currentPage = 0;
  totalPages = 1;
  filterStatus: TicketStatus | '' = '';
  filterPriority: TicketPriority | '' = '';
  filterCategory: TicketCategory | '' = '';
  newStatus: TicketStatus = 'OPEN';
  internalNote = false;
  stagedFiles: File[] = [];

  replyCtrl = new FormControl('', [Validators.minLength(2)]);

  readonly categories = Object.entries(CATEGORY_LABELS)
    .map(([value, label]) => ({ value: value as TicketCategory, label }));

  ngOnInit(): void {
    this.loadTickets();
    this.svc.getStats().subscribe(s => this.stats = s);
  }

  loadTickets(): void {
    this.loading = true;
    this.svc.getAll({
      page:     this.currentPage,
      status:   this.filterStatus   || undefined,
      priority: this.filterPriority || undefined,
      category: this.filterCategory || undefined,
    }).subscribe({
      next: r => { this.tickets = r.content; this.totalPages = r.totalPages; this.loading = false; },
      error: () => this.loading = false
    });
  }

  setFilter(status: TicketStatus | ''): void {
    this.filterStatus = status;
    this.currentPage = 0;
    this.loadTickets();
  }

  goPage(p: number): void {
    this.currentPage = p;
    this.loadTickets();
  }

  openTicket(summary: TicketSummary): void {
    this.svc.getById(summary.id).subscribe(t => {
      this.selected = t;
      this.newStatus = t.status;
      this.replyCtrl.reset();
    });
  }

  updateStatus(): void {
    if (!this.selected) return;
    this.actioning = true;
    this.svc.updateStatus(this.selected.id, { status: this.newStatus }).subscribe({
      next: t => {
        this.selected = t;
        this.patchRow(t);
        this.toastr.success('Status updated');
        this.actioning = false;
        this.refreshStats();
      },
      error: () => { this.toastr.error('Failed to update status'); this.actioning = false; }
    });
  }

  reopenTicket(): void {
    if (!this.selected) return;
    this.actioning = true;
    this.svc.reopen(this.selected.id).subscribe({
      next: t => { this.selected = t; this.patchRow(t); this.toastr.success('Ticket reopened'); this.actioning = false; },
      error: () => { this.toastr.error('Failed to reopen ticket'); this.actioning = false; }
    });
  }

  onFilesSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files) {
      this.stagedFiles = [...this.stagedFiles, ...Array.from(input.files)];
      input.value = '';
    }
  }

  removeFile(index: number): void {
    this.stagedFiles = this.stagedFiles.filter((_, i) => i !== index);
  }

  sendReply(): void {
    const msg = this.replyCtrl.value?.trim() ?? '';
    if (!msg && !this.stagedFiles.length) return;
    if (!this.selected) return;

    this.sending = true;
    const replyMessage = msg || '📎 Attachment';
    this.svc.addReply(this.selected.id, { message: replyMessage, internal: this.internalNote }).subscribe({
      next: reply => {
        reply.attachments = [];
        const uploads = this.stagedFiles.map(f =>
          this.svc.uploadAttachment(this.selected!.id, reply.id, f).toPromise()
        );
        Promise.all(uploads).then(attachments => {
          reply.attachments = attachments.filter(Boolean) as TicketAttachment[];
          this.selected!.replies.push(reply);
          this.selected!.replyCount++;
          this.replyCtrl.reset();
          this.internalNote = false;
          this.stagedFiles = [];
          this.sending = false;
          this.toastr.success('Reply sent');
          this.refreshStats();
        }).catch(() => {
          this.selected!.replies.push(reply);
          this.selected!.replyCount++;
          this.replyCtrl.reset();
          this.internalNote = false;
          this.stagedFiles = [];
          this.sending = false;
          this.toastr.warning('Reply sent but some attachments failed');
          this.refreshStats();
        });
      },
      error: () => { this.toastr.error('Failed to send reply'); this.sending = false; }
    });
  }

  private patchRow(updated: TicketDetail): void {
    const idx = this.tickets.findIndex(t => t.id === updated.id);
    if (idx >= 0) this.tickets[idx] = { ...this.tickets[idx], status: updated.status };
  }

  private refreshStats(): void {
    this.svc.getStats().subscribe(s => this.stats = s);
  }

  initials(name: string): string {
    return (name || 'U').split(' ').map((w: string) => w[0]).join('').toUpperCase().slice(0, 2);
  }

  categoryLabel(c: TicketCategory): string { return CATEGORY_LABELS[c] ?? c; }
  priorityColor(p: TicketPriority): string  { return PRIORITY_COLORS[p]; }
  statusColor(s: TicketStatus): string      { return STATUS_COLORS[s]; }
  statusLabel(s: TicketStatus): string      { return s.replace(/_/g, ' '); }
}
