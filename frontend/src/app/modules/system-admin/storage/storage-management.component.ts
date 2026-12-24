import { Component } from '@angular/core';
import { ComingSoonComponent } from '../../../shared/components/coming-soon/coming-soon.component';

@Component({
  selector: 'app-storage-management',
  standalone: true,
  imports: [ComingSoonComponent],
  template: `
    <app-coming-soon heading="Storage Management" subtitle="Storage used by each studio" icon="storage" home="/system-admin/dashboard"
      message="Usage per studio will appear here. The storage limit can be changed on each studio today." />
  `
})
export class StorageManagementComponent {}
