import { Component, inject, signal, ViewChild } from '@angular/core';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatMenuModule, MatMenuTrigger } from '@angular/material/menu';
import { NgIf } from '@angular/common';
import { AuthService } from '../../../services/auth.service';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [MatToolbarModule, MatIconModule, MatButtonModule, RouterLink, NgIf, MatMenuModule],
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.scss'],
})
export class HeaderComponent {
  svc = inject(AuthService);
  @ViewChild(MatMenuTrigger) menuTrigger?: MatMenuTrigger;

  getInitials(): string {
    const user = this.svc.user();
    if (!user) return '';

    const name = user.displayName || user.email || '';
    const parts = name.split(' ');

    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }

    return name.substring(0, 2).toUpperCase();
  }

  getAvatarBackground(): string {
    const colors = ['#667eea', '#764ba2', '#f093fb', '#4facfe', '#fa7e1e', '#d53fb1'];
    const user = this.svc.user();

    if (!user) return colors[0];

    const hash = (user.uid || user.email || '').charCodeAt(0);
    return colors[hash % colors.length];
  }
}
