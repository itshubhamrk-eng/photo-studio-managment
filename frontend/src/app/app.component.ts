import { Component, OnInit } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { CommonModule } from '@angular/common';
import { ThemeService } from './core/services/theme.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, CommonModule],
  template: `<router-outlet />`,
  host: { '[class.dark-theme]': 'isDark' }
})
export class AppComponent implements OnInit {
  isDark = false;

  constructor(private theme: ThemeService) {}

  ngOnInit() {
    this.theme.isDark$.subscribe(dark => this.isDark = dark);
  }
}
