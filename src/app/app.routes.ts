import { Routes } from '@angular/router';
import { Movies } from './components/movies/movies';
import { Movie } from './components/movie/movie';
import { Home } from './components/home/home';
import { Auth } from './components/auth/auth';

export const routes: Routes = [
  {
    path: '',
    component: Home,
  },
  {
    path: 'movies',
    component: Movies,
  },
  {
    path: 'movies/:id',
    component: Movie,
  },
  {
    path: 'login',
    component: Auth,
  },
  {
    path: 'register',
    component: Auth,
  },
];
