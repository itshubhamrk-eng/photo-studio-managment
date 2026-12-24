import { Component } from '@angular/core';
import { ComingSoonComponent } from '../../shared/components/coming-soon/coming-soon.component';

@Component({
  selector: 'app-vendors',
  standalone: true,
  imports: [ComingSoonComponent],
  template: `
    <app-coming-soon heading="Vendors" subtitle="Printing labs, equipment suppliers and service partners" icon="storefront" home="/dashboard"
      message="Vendor contacts, pricing and order history will be kept here. Until then, note the printing vendor on each album." />
  `
})
export class VendorsComponent {}
