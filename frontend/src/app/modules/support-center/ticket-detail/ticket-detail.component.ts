import { Component, OnInit, inject, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { ToastrService } from 'ngx-toastr';
import { SupportTicketService } from '../../../core/services/support-ticket.service';
import { AuthService } from '../../../core/services/auth.service';
import {
  TicketDetail, TicketAttachment, CATEGORY_LABELS, PRIORITY_COLORS, STATUS_COLORS, TicketPriority, TicketStatus
} from '../../../shared/models/ticket.models';

@Component({
  selector: 'app-ticket-detail',
  standalone: true,
  imports: [CommonModule, RouterLink, ReactiveFormsModule, MatIconModule],
  template: `
    <div class="detail-wrap">

      <!-- Back -->
      <a routerLink="/support-center" class="back-btn">
        <mat-icon>arrow_back</mat-icon> Back to Support Center
      </a>

      @if (loading) {
        <div class="skeleton" style="height:200px;border-radius:16px"></div>
        <div class="skeleton" style="height:400px;border-radius:16px"></div>
      } @else if (ticket) {

        <!-- Ticket Header Card -->
        <div class="ticket-header-card card">
          <div class="th-top">
            <div class="th-left">
              <div class="ticket-num-badge">{{ ticket.ticketNumber }}</div>
              <h2 class="ticket-subject">{{ ticket.subject }}</h2>
            </div>
            <div class="th-badges">
              <span class="priority-badge tone" [style.--tone]="priorityColor(ticket.priority)">
                <span class="dot" [style.background]="priorityColor(ticket.priority)"></span>
                {{ ticket.priority }}
              </span>
              <span class="status-badge tone" [style.--tone]="statusColor(ticket.status)">
                {{ statusLabel(ticket.status) }}
              </span>
            </div>
          </div>

          <div class="ticket-meta-grid">
            <div class="meta-item">
              <span class="meta-lbl">Category</span>
              <span class="meta-val">{{ categoryLabel(ticket.category) }}</span>
            </div>
            <div class="meta-item">
              <span class="meta-lbl">Created</span>
              <span class="meta-val">{{ ticket.createdAt | date:'d MMM y, h:mm a' }}</span>
            </div>
            <div class="meta-item">
              <span class="meta-lbl">Assigned To</span>
              <span class="meta-val">{{ ticket.assignedToName || 'Unassigned' }}</span>
            </div>
            @if (ticket.firstResponseAt) {
              <div class="meta-item">
                <span class="meta-lbl">First Response</span>
                <span class="meta-val">{{ ticket.firstResponseAt | date:'d MMM, h:mm a' }}</span>
              </div>
            }
          </div>

          <div class="ticket-description">
            <div class="desc-label">Description</div>
            <div class="desc-text">{{ ticket.description }}</div>
          </div>

          <!-- Actions -->
          @if (canClose) {
            <div class="ticket-actions">
              <button class="btn-secondary btn-sm" (click)="closeTicket()" [disabled]="actioning">
                <mat-icon>lock</mat-icon> Close Ticket
              </button>
            </div>
          }
        </div>

        <!-- Conversation -->
        <div class="conversation-card card">
          <div class="conv-header">
            <mat-icon>chat</mat-icon>
            <h3>Conversation</h3>
            <span class="reply-count">{{ ticket.replies.length }} {{ ticket.replies.length === 1 ? 'reply' : 'replies' }}</span>
          </div>

          <div class="chat-area" #chatArea>
            @if (ticket.replies.length === 0) {
              <div class="no-replies">
                <mat-icon>chat_bubble_outline</mat-icon>
                <p>No replies yet. Add a message below.</p>
              </div>
            }
            @for (reply of ticket.replies; track reply.id) {
              <div class="message-wrap" [class.msg-mine]="!reply.systemAdmin" [class.msg-theirs]="reply.systemAdmin">
                <div class="msg-avatar" [class.avatar-mine]="!reply.systemAdmin" [class.avatar-theirs]="reply.systemAdmin">
                  {{ initials(reply.repliedByName) }}
                </div>
                <div class="msg-bubble" [class.bubble-mine]="!reply.systemAdmin" [class.bubble-theirs]="reply.systemAdmin">
                  <div class="msg-header" [class.header-mine]="!reply.systemAdmin">
                    <span class="msg-author">{{ reply.repliedByName }}</span>
                    @if (reply.systemAdmin) { <span class="admin-tag">Support Team</span> }
                    <span class="msg-time">{{ reply.createdAt | date:'d MMM, h:mm a' }}</span>
                  </div>
                  @if (reply.message) {
                    <div class="msg-text">{{ reply.message }}</div>
                  }
                  @if (reply.attachments?.length) {
                    <div class="attach-grid">
                      @for (att of reply.attachments; track att.id) {
                        @if (att.image) {
                          <a [href]="att.fileUrl" target="_blank" class="attach-thumb">
                            <img [src]="att.fileUrl" [alt]="att.fileName" loading="lazy">
                            <span class="attach-name">{{ att.fileName }}</span>
                          </a>
                        } @else if (att.video) {
                          <div class="attach-video">
                            <video [src]="att.fileUrl" controls preload="metadata" class="video-player"></video>
                            <span class="attach-name">{{ att.fileName }}</span>
                          </div>
                        } @else {
                          <a [href]="att.fileUrl" target="_blank" class="attach-file">
                            <mat-icon>attach_file</mat-icon>
                            <span>{{ att.fileName }}</span>
                          </a>
                        }
                      }
                    </div>
                  }
                </div>
              </div>
            }
          </div>

          <!-- Reply Box -->
          @if (canReply) {
            <div class="reply-box">
              <div class="reply-avatar">{{ myInitials }}</div>
              <div class="reply-input-wrap">
                <textarea aria-label="Your reply" class="reply-input" [formControl]="replyCtrl" rows="3"
                  placeholder="Type your reply..." (keydown.control.enter)="sendReply()"></textarea>

                <!-- Staged file previews -->
                @if (stagedFiles.length) {
                  <div class="staged-files">
                    @for (f of stagedFiles; track f.name; let i = $index) {
                      <div class="staged-chip">
                        <mat-icon>{{ isImageFile(f) ? 'image' : isVideoFile(f) ? 'videocam' : 'attach_file' }}</mat-icon>
                        <span class="staged-name">{{ f.name }}</span>
                        <span class="staged-size">({{ (f.size/1024/1024).toFixed(1) }} MB)</span>
                        <button class="remove-chip" (click)="removeFile(i)" aria-label="Close"><mat-icon>close</mat-icon></button>
                      </div>
                    }
                  </div>
                }

                <div class="reply-footer">
                  <div class="reply-left">
                    <button class="attach-btn" (click)="fileInput.click()" type="button"
                      matTooltip="Attach photos or videos" aria-label="Attach photos or videos">
                      <mat-icon>attach_file</mat-icon>
                    </button>
                    <input #fileInput type="file" multiple accept="image/*,video/*,.pdf"
                      style="display:none" (change)="onFilesSelected($event)">
                    <span class="reply-hint"><mat-icon>keyboard</mat-icon> Ctrl+Enter to send</span>
                  </div>
                  <button class="btn-primary btn-sm" (click)="sendReply()"
                    [disabled]="(replyCtrl.invalid && !stagedFiles.length) || sending">
                    @if (sending) { <span class="spinner-sm"></span> }
                    @else { <mat-icon>send</mat-icon> }
                    {{ sending ? 'Sending…' : 'Send Reply' }}
                  </button>
                </div>
              </div>
            </div>
          } @else {
            <div class="closed-notice">
              <mat-icon>lock</mat-icon>
              This ticket is {{ ticket.status === 'CLOSED' ? 'closed' : 'resolved' }}. No further replies can be added.
            </div>
          }
        </div>

      }
    </div>
  `,
  styles: [`
    .detail-wrap { max-width:800px; margin:0 auto; padding:24px 16px; display:flex; flex-direction:column; gap:20px; }
    .back-btn { display:inline-flex; align-items:center; gap:6px; color:var(--c-text-2); font-size:14px; font-weight:600; text-decoration:none; transition:color var(--t-fast); &:hover { color:var(--brand-text); } mat-icon { font-size:18px; } }

    /* Header card */
    .ticket-header-card { padding:24px; display:flex; flex-direction:column; gap:18px; }
    .th-top { display:flex; align-items:flex-start; gap:12px; justify-content:space-between; flex-wrap:wrap; }
    .th-left { display:flex; flex-direction:column; gap:6px; flex:1; }
    .ticket-num-badge { font-size:12px; font-weight:700; color:var(--brand-text); font-family:monospace; }
    .ticket-subject { font-size:18px; font-weight:800; color:var(--c-text); margin:0; }
    .th-badges { display:flex; gap:8px; align-items:center; flex-shrink:0; flex-wrap:wrap; }
    .priority-badge, .status-badge { font-size:12px; font-weight:700; padding:5px 12px; border-radius:var(--r-full); display:flex; align-items:center; gap:5px; }
    .dot { width:7px; height:7px; border-radius:50%; flex-shrink:0; }

    .ticket-meta-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(180px,1fr)); gap:12px; }
    .meta-item { display:flex; flex-direction:column; gap:2px; }
    .meta-lbl { font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:.6px; color:var(--c-text-3); }
    .meta-val { font-size:13px; font-weight:600; color:var(--c-text); }

    .ticket-description { background:var(--c-surface-2); border-radius:10px; padding:14px 16px; }
    .desc-label { font-size:12px; font-weight:700; text-transform:uppercase; letter-spacing:.6px; color:var(--c-text-3); margin-bottom:8px; }
    .desc-text { font-size:14px; color:var(--c-text); line-height:1.65; white-space:pre-wrap; }

    .ticket-actions { display:flex; justify-content:flex-end; gap:10px; }

    /* Conversation */
    .conversation-card { padding:24px; display:flex; flex-direction:column; gap:0; }
    .conv-header { display:flex; align-items:center; gap:8px; margin-bottom:20px; mat-icon { color:var(--brand-text); } h3 { font-size:16px; font-weight:700; color:var(--c-text); margin:0; flex:1; } }
    .reply-count { font-size:12px; font-weight:600; color:var(--c-text-3); background:var(--c-surface-2); padding:3px 9px; border-radius:var(--r-full); }

    .chat-area { display:flex; flex-direction:column; gap:16px; min-height:80px; margin-bottom:20px; }
    .no-replies { display:flex; flex-direction:column; align-items:center; padding:32px; gap:8px; color:var(--c-text-3); mat-icon { font-size:36px; } p { font-size:14px; margin:0; } }

    .message-wrap { display:flex; align-items:flex-start; gap:10px; }
    .message-wrap.msg-mine { flex-direction:row-reverse; }
    .msg-avatar { width:36px; height:36px; border-radius:50%; display:flex; align-items:center; justify-content:center; flex-shrink:0; font-size:13px; font-weight:700; color:white; }
    .avatar-mine   { background:var(--grad-brand); }
    .avatar-theirs { background:linear-gradient(135deg,#1e1b4b,#6366f1); }
    .msg-bubble { max-width:72%; display:flex; flex-direction:column; gap:4px; }
    .bubble-mine   { align-items:flex-end; }
    .bubble-theirs { align-items:flex-start; }
    .msg-header { display:flex; align-items:center; gap:6px; flex-wrap:wrap; }
    .header-mine { flex-direction:row-reverse; }
    .msg-author { font-size:12px; font-weight:700; color:var(--c-text); }
    .admin-tag { font-size:10px; font-weight:700; background:linear-gradient(135deg,#6366f1,#8b5cf6); color:white; padding:2px 7px; border-radius:var(--r-full); }
    .msg-time { font-size:11px; color:var(--c-text-3); }
    .msg-text { border-radius:12px; padding:10px 14px; font-size:14px; color:var(--c-text); line-height:1.55; white-space:pre-wrap; border:1px solid var(--c-border); }
    .bubble-mine   .msg-text { background:rgba(99,102,241,0.1); border-color:rgba(99,102,241,0.25); border-radius:12px 2px 12px 12px; }
    .bubble-theirs .msg-text { background:var(--c-surface-2); border-radius:2px 12px 12px 12px; }

    .reply-box { display:flex; align-items:flex-start; gap:10px; border-top:1px solid var(--c-border); padding-top:18px; }
    .reply-avatar { width:36px; height:36px; border-radius:50%; background:var(--grad-brand); display:flex; align-items:center; justify-content:center; flex-shrink:0; font-size:13px; font-weight:700; color:white; }
    .reply-input-wrap { flex:1; display:flex; flex-direction:column; gap:8px; }
    .reply-input { background:var(--c-surface-2); border:1.5px solid var(--c-border); border-radius:10px; padding:10px 14px; font-size:14px; color:var(--c-text); font-family:'Plus Jakarta Sans',sans-serif; width:100%; box-sizing:border-box; resize:vertical; &:focus { outline:none; border-color:var(--brand); } }
    @media (max-width:600px) { .reply-hint, .reply-avatar { display:none !important; } }
    .reply-footer { display:flex; align-items:center; justify-content:space-between; gap:8px; }
    .reply-left { display:flex; align-items:center; gap:8px; }
    .reply-hint { font-size:11px; color:var(--c-text-3); display:flex; align-items:center; gap:4px; mat-icon { font-size:13px; } }
    .attach-btn { background:var(--c-surface-2); border:1px solid var(--c-border); border-radius:8px; width:34px; height:34px; display:flex; align-items:center; justify-content:center; cursor:pointer; color:var(--c-text-2); transition:all var(--t-fast); &:hover { border-color:var(--brand); color:var(--brand-text); } mat-icon { font-size:18px; } }

    .staged-files { display:flex; gap:6px; flex-wrap:wrap; padding:6px 0; }
    .staged-chip { display:flex; align-items:center; gap:5px; background:var(--c-surface-2); border:1px solid var(--c-border); border-radius:8px; padding:4px 8px; font-size:12px; color:var(--c-text-2); mat-icon { font-size:14px; color:var(--brand-text); } }
    .staged-name { max-width:120px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
    .staged-size { color:var(--c-text-3); font-size:10px; }
    .remove-chip { background:none; border:none; cursor:pointer; padding:1px; display:flex; color:var(--c-text-3); &:hover { color:var(--danger-text); } mat-icon { font-size:14px; } }

    .attach-grid { display:flex; flex-wrap:wrap; gap:8px; margin-top:6px; }
    .attach-thumb { display:flex; flex-direction:column; align-items:center; gap:3px; text-decoration:none; img { width:120px; height:90px; object-fit:cover; border-radius:8px; border:1px solid var(--c-border); transition:opacity var(--t-fast); &:hover { opacity:0.85; } } }
    .attach-video { display:flex; flex-direction:column; gap:3px; }
    .video-player { max-width:280px; border-radius:8px; border:1px solid var(--c-border); }
    .attach-file { display:inline-flex; align-items:center; gap:6px; padding:6px 10px; background:var(--c-surface-2); border:1px solid var(--c-border); border-radius:8px; font-size:12px; color:var(--c-text-2); text-decoration:none; &:hover { border-color:var(--brand); color:var(--brand-text); } mat-icon { font-size:16px; } }
    .attach-name { font-size:10px; color:var(--c-text-3); max-width:120px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }

    .closed-notice { display:flex; align-items:center; gap:8px; background:var(--c-surface-2); border-radius:10px; padding:14px 16px; font-size:13px; color:var(--c-text-3); border-top:1px solid var(--c-border); mat-icon { color:var(--c-text-3); } }

    .btn-sm { padding:7px 14px; font-size:13px; }

    @media (max-width: 600px) {
      .msg-bubble { max-width:90%; }
      .ticket-meta-grid { grid-template-columns:1fr 1fr; }
    }
  `]
})
export class TicketDetailComponent implements OnInit {
  private readonly route  = inject(ActivatedRoute);
  private readonly svc    = inject(SupportTicketService);
  private readonly auth   = inject(AuthService);
  private readonly toastr = inject(ToastrService);

  @ViewChild('chatArea') chatArea?: ElementRef<HTMLDivElement>;

  @ViewChild('fileInput') fileInputRef?: ElementRef<HTMLInputElement>;

  ticket: TicketDetail | null = null;
  loading = true;
  actioning = false;
  sending = false;
  stagedFiles: File[] = [];

  replyCtrl = new FormControl('', [Validators.minLength(2)]);

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.loadTicket(id);
  }

  loadTicket(id: number): void {
    this.svc.getById(id).subscribe({
      next: t => { this.ticket = t; this.loading = false; this.scrollChat(); },
      error: () => this.loading = false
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

  isImageFile(f: File): boolean { return f.type.startsWith('image/'); }
  isVideoFile(f: File): boolean { return f.type.startsWith('video/'); }

  sendReply(): void {
    const msg = this.replyCtrl.value?.trim() ?? '';
    if (!msg && !this.stagedFiles.length) return;
    if (!this.ticket) return;

    this.sending = true;
    const replyMessage = msg || '📎 Attachment';
    this.svc.addReply(this.ticket.id, { message: replyMessage, internal: false }).subscribe({
      next: reply => {
        reply.attachments = [];
        const uploads = this.stagedFiles.map(f =>
          this.svc.uploadAttachment(this.ticket!.id, reply.id, f).toPromise()
        );
        Promise.all(uploads).then(attachments => {
          reply.attachments = attachments.filter(Boolean) as TicketAttachment[];
          this.ticket!.replies.push(reply);
          this.replyCtrl.reset();
          this.stagedFiles = [];
          this.sending = false;
          this.scrollChat();
        }).catch(() => {
          this.ticket!.replies.push(reply);
          this.replyCtrl.reset();
          this.stagedFiles = [];
          this.sending = false;
          this.toastr.warning('Reply sent but some attachments failed to upload');
          this.scrollChat();
        });
      },
      error: () => { this.toastr.error('Failed to send reply'); this.sending = false; }
    });
  }

  closeTicket(): void {
    if (!this.ticket) return;
    this.actioning = true;
    this.svc.close(this.ticket.id).subscribe({
      next: t => { this.ticket = t; this.actioning = false; this.toastr.success('Ticket closed'); },
      error: () => { this.toastr.error('Failed to close ticket'); this.actioning = false; }
    });
  }

  private scrollChat(): void {
    setTimeout(() => {
      if (this.chatArea?.nativeElement) {
        this.chatArea.nativeElement.scrollTop = this.chatArea.nativeElement.scrollHeight;
      }
    }, 50);
  }

  get canClose(): boolean {
    return !!this.ticket && !['CLOSED', 'RESOLVED'].includes(this.ticket.status);
  }

  get canReply(): boolean {
    return !!this.ticket && !['CLOSED'].includes(this.ticket.status);
  }

  get myInitials(): string {
    return (this.auth.currentUser()?.fullName || 'U')
      .split(' ').map((w: string) => w[0]).join('').toUpperCase().slice(0, 2);
  }

  initials(name: string): string {
    return (name || 'U').split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
  }

  categoryLabel(c: any): string { return CATEGORY_LABELS[c as keyof typeof CATEGORY_LABELS] ?? c; }
  priorityColor(p: TicketPriority): string { return PRIORITY_COLORS[p]; }
  statusColor(s: TicketStatus): string { return STATUS_COLORS[s]; }
  statusLabel(s: TicketStatus): string { return s.replace(/_/g, ' '); }
}
