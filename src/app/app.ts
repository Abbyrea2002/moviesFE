import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Movies } from './components/movies/movies';

@Component({
  imports: [RouterOutlet, Movies],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  protected readonly title = signal('moviesFE');
}
