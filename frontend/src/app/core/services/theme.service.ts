import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class ThemeService {

  private dark = new BehaviorSubject<boolean>(
    localStorage.getItem('studio_theme') === 'dark'
  );

  isDark$ = this.dark.asObservable();

  constructor() {
    // Apply saved theme to body immediately on service init
    document.body.classList.toggle('dark-theme', this.dark.value);
  }

  toggleTheme(): void {
    const next = !this.dark.value;
    this.dark.next(next);
    localStorage.setItem('studio_theme', next ? 'dark' : 'light');
    document.body.classList.toggle('dark-theme', next);
    document.querySelector('meta[name="theme-color"]')?.setAttribute(
      'content', next ? '#080b14' : '#6366f1'
    );
  }

  get isDark(): boolean { return this.dark.value; }
}
