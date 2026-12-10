import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth-service';
import { parseApiError } from '../../utils/api-error';

@Component({
  selector: 'app-auth',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './auth.html',
  styleUrl: './auth.css',
})
export class Auth implements OnInit {
  mode = signal<'login' | 'register'>('login');

  name = signal<string>('');
  username = signal<string>('');
  email = signal<string>('');
  password = signal<string>('');
  confirmPassword = signal<string>('');

  submitting = signal<boolean>(false);
  errorMessage = signal<string>('');
  successMessage = signal<string>('');

  private authService = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  ngOnInit(): void {
    const path = this.route.snapshot.routeConfig?.path;
    if (path === 'register') {
      this.mode.set('register');
    }
  }

  switchMode(newMode: 'login' | 'register'): void {
    this.mode.set(newMode);
    this.errorMessage.set('');
    this.successMessage.set('');
    this.password.set('');
    this.confirmPassword.set('');
  }

  onSubmit(event: Event): void {
    event.preventDefault();
    this.errorMessage.set('');
    this.successMessage.set('');

    const trimmedUser = this.username().trim();
    const rawPassword = this.password();

    if (this.mode() === 'register') {
      const trimmedName = this.name().trim();
      const trimmedEmail = this.email().trim();

      if (!trimmedName || !trimmedUser || !trimmedEmail || !rawPassword) {
        this.errorMessage.set('Please fill in your name, username, email, and password.');
        return;
      }

      if (rawPassword.length < 6) {
        this.errorMessage.set('Password must be at least 6 characters.');
        return;
      }

      if (rawPassword !== this.confirmPassword()) {
        this.errorMessage.set('Passwords do not match.');
        return;
      }

      this.submitting.set(true);
      this.authService
        .register({
          name: trimmedName,
          username: trimmedUser,
          email: trimmedEmail,
          password: rawPassword,
        })
        .subscribe({
          next: () => {
            this.submitting.set(false);
            this.name.set('');
            this.email.set('');
            this.switchMode('login');
            this.successMessage.set('Account created! Please sign in.');
          },
          error: (err) => {
            this.submitting.set(false);
            this.errorMessage.set(parseApiError(err).message);
          },
        });
      return;
    }

    if (!trimmedUser || !rawPassword) {
      this.errorMessage.set('Please enter both a username and password.');
      return;
    }

    this.submitting.set(true);
    this.authService.login(trimmedUser, rawPassword).subscribe({
      next: () => {
        this.submitting.set(false);
        this.router.navigate(['/']);
      },
      error: (err) => {
        this.submitting.set(false);
        this.errorMessage.set(parseApiError(err).message);
      },
    });
  }
}
