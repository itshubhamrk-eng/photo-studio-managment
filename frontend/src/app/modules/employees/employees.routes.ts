import { Routes } from '@angular/router';

export const employeeRoutes: Routes = [
  {
    path: '',
    loadComponent: () => import('./employees-list/employees-list.component')
      .then(m => m.EmployeesListComponent),
    title: 'Employees'
  },
  {
    path: 'new',
    loadComponent: () => import('./employee-form/employee-form.component')
      .then(m => m.EmployeeFormComponent),
    title: 'Add Employee'
  },
  {
    path: ':id/edit',
    loadComponent: () => import('./employee-form/employee-form.component')
      .then(m => m.EmployeeFormComponent),
    title: 'Edit Employee'
  }
];
