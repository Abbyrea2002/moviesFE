import { Injectable, signal } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { tap } from 'rxjs';
import { API_HOST } from '../utils/constants';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private baseUrl = API_HOST + '/api/v1.0';

  isLoggedIn = signal<boolean>(!!localStorage.getItem('token'));
  currentUser = signal<string>(localStorage.getItem('username') || '');
  isAdmin = signal<boolean>(this.readAdminFromToken());

  constructor(private http: HttpClient) {}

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

  register(userData: { name: string; username: string; email: string; password: string }) {
    return this.http.post<any>(this.baseUrl + '/register', userData);
  }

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

  clearSession(): void {
    localStorage.removeItem('token');
    localStorage.removeItem('username');
    this.isLoggedIn.set(false);
    this.currentUser.set('');
    this.isAdmin.set(false);
  }
}
