import { Component } from '@angular/core';
import { ComingSoonComponent } from '../../shared/components/coming-soon/coming-soon.component';

@Component({
  selector: 'app-tasks',
  standalone: true,
  imports: [ComingSoonComponent],
  template: `
    <app-coming-soon heading="My Tasks" subtitle="Your pending work and deadlines" icon="task_alt" home="/dashboard"
      message="Personal task lists will appear here. Until then, use Projects and Calendar to see your work." />
  `
})
export class TasksComponent {}
