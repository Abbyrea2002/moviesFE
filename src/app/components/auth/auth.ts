import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../services/auth-service';
import { parseApiError } from '../../utils/api-error';

/** Provides login and registration forms and handles authentication submissions. */
@Component({
  selector: 'app-auth',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './auth.html',
  styleUrl: './auth.css',
})
export class Auth implements OnInit {
  /** @description Active authentication form mode. */
  mode = signal<'login' | 'register'>('login');

  /** @description Name entered for registration. */
  name = signal<string>('');
  /** @description Username entered for login or registration. */
  username = signal<string>('');
  /** @description Email entered for registration. */
  email = signal<string>('');
  /** @description Password entered for login or registration. */
  password = signal<string>('');
  /** @description Confirmation password entered during registration. */
  confirmPassword = signal<string>('');

  /** @description Whether an authentication request is in progress. */
  submitting = signal<boolean>(false);
  /** @description Current authentication error message. */
  errorMessage = signal<string>('');
  /** @description Current authentication success message. */
  successMessage = signal<string>('');

  /** @description Authentication API service. */
  private authService = inject(AuthService);
  /** @description Router used to navigate after successful login. */
  private router = inject(Router);
  /** @description Current route used to select the initial form mode. */
  private route = inject(ActivatedRoute);

  /** Sets registration mode when the current route is `/register`. */
  ngOnInit(): void {
    const path = this.route.snapshot.routeConfig?.path;
    if (path === 'register') {
      this.mode.set('register');
    }
  }

  /**
   * Changes the authentication form mode and clears transient feedback.
   * @param newMode Mode to display.
   */
  switchMode(newMode: 'login' | 'register'): void {
    this.mode.set(newMode);
    this.errorMessage.set('');
    this.successMessage.set('');
    this.password.set('');
    this.confirmPassword.set('');
  }

  /**
   * Validates and submits the current login or registration form.
   * @param event Form submission event.
   */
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
