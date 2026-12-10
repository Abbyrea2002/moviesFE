import { Injectable, signal } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { tap } from 'rxjs';
import { API_HOST } from '../utils/constants';

/** Authentication state and HTTP operations for user sessions. */
@Injectable({
  providedIn: 'root',
})
export class AuthService {
  /** @description Base URL for authentication API routes. */
  private baseUrl = API_HOST + '/api/v1.0';

  /** @description Whether the current browser session has a token. */
  isLoggedIn = signal<boolean>(!!localStorage.getItem('token'));
  /** @description Username associated with the current browser session. */
  currentUser = signal<string>(localStorage.getItem('username') || '');
  /** @description Whether the current session belongs to an administrator. */
  isAdmin = signal<boolean>(this.readAdminFromToken());

  /**
   * Creates the authentication service.
   * @param http Angular HTTP client used for authentication requests.
   */
  constructor(private http: HttpClient) {}

  /**
   * Authenticates a user and stores the returned session details.
   * @param username Account username.
   * @param password Account password.
   * @returns Observable containing the login response.
   */
  login(username: string, password: string) {
    const credentials = btoa(username + ':' + password);
    const headers = new HttpHeaders({
      Authorization: 'Basic ' + credentials,
    });

    return this.http.get<any>(this.baseUrl + '/login', { headers }).pipe(
      tap((response) => {
        if (response?.token) {
          localStorage.setItem('token', response.token);
          localStorage.setItem('username', response.username || username);
          this.isLoggedIn.set(true);
          this.currentUser.set(response.username || username);
          this.isAdmin.set(
            response.admin !== undefined ? Boolean(response.admin) : this.readAdminFromToken(),
          );
        }
      }),
    );
  }

  /**
   * Creates a new user account.
   * @param userData Name, username, email, and password for the new account.
   * @returns Observable containing the registration response.
   */
  register(userData: { name: string; username: string; email: string; password: string }) {
    return this.http.post<any>(this.baseUrl + '/register', userData);
  }

  /**
   * Ends the current session and clears local session state on either outcome.
   * @returns Observable containing the logout response.
   */
  logout() {
    const token = localStorage.getItem('token') || '';
    const headers = new HttpHeaders({
      'x-access-token': token,
    });

    return this.http.get<any>(this.baseUrl + '/logout', { headers }).pipe(
      tap({
        next: () => this.clearSession(),
        error: () => this.clearSession(),
      }),
    );
  }

  /**
   * Reads the administrator claim from the stored token, with a legacy fallback.
   * @returns Whether the stored session is marked as an administrator.
   */
  private readAdminFromToken(): boolean {
    const token = localStorage.getItem('token');
    if (!token) return false;
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      return Boolean(payload?.admin);
    } catch {
      return localStorage.getItem('admin') === 'true';
    }
  }

  /** Clears the stored token, username, and authentication signals. */
  clearSession(): void {
    localStorage.removeItem('token');
    localStorage.removeItem('username');
    this.isLoggedIn.set(false);
    this.currentUser.set('');
    this.isAdmin.set(false);
  }
}
