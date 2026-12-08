import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { API_HOST } from '../utils/constants';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private baserUrl = API_HOST + '/api/v1.0';

  constructor(private http: HttpClient) {}

  login(username: string, password: string) {
    const credentials = btoa(username + ':' + password);
    const headers = new HttpHeaders({
      'Authorization': 'Basic ' + credentials
    });

    return this.http.get<any>(
      this.baserUrl + '/login',
      { headers: headers }
    );
  }

  logout() {
    const token = localStorage.getItem('token') || '';
    const headers = new HttpHeaders({
      'x-access-token': token
    });

    return this.http.get<any>(
      this.baserUrl + '/logout',
      { headers: headers }
    );
  }
}