import { Routes } from '@angular/router';
import { Movies } from './components/movies/movies';
import { Movie } from './components/movie/movie';
import { MovieForm } from './components/movie-form/movie-form';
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
        path: 'movies/:id/edit',
        component: MovieForm,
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
    }
];
