import { Component } from '@angular/core';
import { ComingSoonComponent } from '../../../shared/components/coming-soon/coming-soon.component';

@Component({
  selector: 'app-system-reports',
  standalone: true,
  imports: [ComingSoonComponent],
  template: `
    <app-coming-soon heading="Platform Reports" subtitle="Detailed platform analytics" icon="bar_chart" home="/system-admin/dashboard"
      message="Detailed reports will appear here. Studio growth, revenue and plan figures are already on the dashboard." />
  `
})
export class SystemReportsComponent {}
