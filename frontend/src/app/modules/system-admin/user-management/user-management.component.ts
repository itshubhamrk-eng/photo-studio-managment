import { Component } from '@angular/core';
import { ComingSoonComponent } from '../../../shared/components/coming-soon/coming-soon.component';

@Component({
  selector: 'app-user-management',
  standalone: true,
  imports: [ComingSoonComponent],
  template: `
    <app-coming-soon heading="User Management" subtitle="Studio admin accounts and login activity" icon="manage_accounts" home="/system-admin/dashboard"
      message="Platform-wide user management will appear here. Studio admins are created together with their studio." />
  `
})
export class UserManagementComponent {}
