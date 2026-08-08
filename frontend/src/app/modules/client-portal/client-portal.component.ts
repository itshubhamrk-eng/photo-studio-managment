import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { ApiService } from '../../core/services/api.service';
import { Photo, WorkflowStatus } from '../../shared/models/order.models';

@Component({
  selector: 'app-client-portal',
  standalone: true,
  imports: [CommonModule, MatCardModule, MatButtonModule, MatIconModule, MatChipsModule, MatProgressBarModule],
  template: `
    <div class="portal-header">
      <div class="portal-brand">📷 Photography Studio — Client Portal</div>
    </div>

    <div class="portal-container">
      @if (orderId) {
        <!-- Progress Bar -->
        @if (workflow) {
          <mat-card style="margin-bottom:24px">
            <mat-card-header>
              <mat-card-title>Your Order Progress</mat-card-title>
            </mat-card-header>
            <mat-card-content>
              <div class="progress-steps">
                @for (stage of stages; track stage.step) {
                  <div class="progress-step"
                    [class.done]="stage.step < workflow.currentStep"
                    [class.active]="stage.step === workflow.currentStep">
                    <div class="step-dot">
                      @if (stage.step < workflow.currentStep) { <mat-icon>check</mat-icon> }
                      @else { {{ stage.step }} }
                    </div>
                    <div class="step-lbl">{{ stage.label }}</div>
                  </div>
                }
              </div>
              <mat-progress-bar mode="determinate" [value]="(workflow.currentStep / 10) * 100" />
            </mat-card-content>
          </mat-card>
        }

        <!-- Photo Selection Gallery -->
        <mat-card>
          <mat-card-header>
            <mat-card-title>Your Preview Photos</mat-card-title>
            <mat-card-subtitle>Click photos to select your favorites. Selected: {{ selectedCount }} / {{ photos.length }}</mat-card-subtitle>
          </mat-card-header>
          <mat-card-content>
            @if (photos.length > 0) {
              <div class="photo-grid">
                @for (photo of photos; track photo.id) {
                  <div class="photo-item"
                    [class.selected]="photo.selectedByClient"
                    [class.album]="photo.markedForAlbum"
                    (click)="toggleSelect(photo)">
                    <img [src]="photo.previewUrl || photo.watermarkedUrl"
                      [alt]="photo.fileName" loading="lazy">
                    <div class="photo-overlay">
                      @if (photo.selectedByClient) {
                        <mat-icon class="select-icon">favorite</mat-icon>
                      }
                    </div>
                  </div>
                }
              </div>
              <div class="selection-actions">
                <button mat-raised-button color="primary" (click)="saveSelection()" [disabled]="selectedCount === 0">
                  <mat-icon>save</mat-icon> Save My Selection ({{ selectedCount }} photos)
                </button>
              </div>
            } @else {
              <div class="empty-state">
                <mat-icon>hourglass_empty</mat-icon>
                <p>Your preview photos are not ready yet. We'll notify you when they're uploaded!</p>
              </div>
            }
          </mat-card-content>
        </mat-card>
      } @else {
        <mat-card>
          <mat-card-content class="empty-state">
            <mat-icon>link_off</mat-icon>
            <p>Invalid access link. Please use the link sent to you by the studio.</p>
          </mat-card-content>
        </mat-card>
      }
    </div>
  `,
  styles: [`
    .portal-header { background: linear-gradient(135deg,#3f51b5,#1a237e); color: white; padding: 16px 24px; }
    .portal-brand { font-size: 18px; font-weight: 700; }
    .portal-container { max-width: 1200px; margin: 24px auto; padding: 0 24px; }
    .progress-steps { display: flex; justify-content: space-between; margin-bottom: 12px; overflow-x: auto; }
    .progress-step { display: flex; flex-direction: column; align-items: center; gap: 4px; min-width: 80px; }
    .step-dot { width: 32px; height: 32px; border-radius: 50%; border: 2px solid #e0e0e0; display: flex; align-items: center; justify-content: center; font-size: 13px; }
    .progress-step.done .step-dot { background: #4caf50; border-color: #4caf50; color: white; }
    .progress-step.active .step-dot { background: #3f51b5; border-color: #3f51b5; color: white; }
    .step-lbl { font-size: 11px; text-align: center; opacity: 0.7; }
    .select-icon { color: #f44336; position: absolute; top: 8px; right: 8px; }
    .selection-actions { display: flex; justify-content: center; margin-top: 24px; }
    .empty-state { text-align: center; padding: 48px; }
    .empty-state mat-icon { font-size: 64px; width: 64px; height: 64px; display: block; margin: 0 auto 16px; opacity: 0.3; }
  `]
})
export class ClientPortalComponent implements OnInit {
  orderId?: number;
  photos: Photo[] = [];
  workflow?: WorkflowStatus;

  stages = [
    { step: 1, label: 'Confirmed' }, { step: 2, label: 'Shoot Done' },
    { step: 3, label: 'Photos Ready' }, { step: 4, label: 'Selection' },
    { step: 5, label: 'Editing' }, { step: 6, label: 'Album' },
    { step: 7, label: 'Printing' }, { step: 8, label: 'Delivered' }
  ];

  get selectedCount(): number { return this.photos.filter(p => p.selectedByClient).length; }

  constructor(private api: ApiService, private route: ActivatedRoute) {}

  ngOnInit(): void {
    this.orderId = this.route.snapshot.queryParams['orderId'];
    if (this.orderId) {
      this.api.getPhotos(this.orderId, 'PREVIEW').subscribe(p => this.photos = p);
      this.api.getWorkflow(this.orderId).subscribe(w => this.workflow = w);
    }
  }

  toggleSelect(photo: Photo): void {
    photo.selectedByClient = !photo.selectedByClient;
  }

  saveSelection(): void {
    if (!this.orderId) return;
    const selected = this.photos.filter(p => p.selectedByClient).map(p => p.id);
    this.api.selectPhotos(this.orderId, selected, []).subscribe(() => {
      alert('Your photo selection has been saved! The studio team will proceed with editing.');
    });
  }
}
