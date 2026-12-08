import { Component, Input, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { ReviewService } from '../../services/review-service';

@Component({
  imports: [CommonModule, ReactiveFormsModule],
  providers: [ReviewService],
  selector: 'app-reviews',
  styleUrl: './reviews.css',
  templateUrl: './reviews.html',
})
export class Reviews implements OnInit {
  @Input() movieId = '';
  @Input() initialReviews: any[] = [];

  review_list = signal<any[]>([]);
  submitting = signal<boolean>(false);
  errorMessage = signal<string>('');
  successMessage = signal<string>('');

  reviewForm!: FormGroup;

  private formBuilder = inject(FormBuilder);
  private reviewService = inject(ReviewService);

  ngOnInit(): void {
    this.review_list.set(this.initialReviews || []);

    this.reviewForm = this.formBuilder.group({
      comment: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(1000)]],
      stars: [null, [Validators.required, Validators.min(1)]]
    });

    if (this.movieId) {
      this.getReviews();
    }
  }

  onSubmit(): void {
    this.reviewForm.markAllAsTouched();
    if (this.reviewForm.invalid) {
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');

    this.reviewService.addReview(this.movieId, this.reviewForm.value).subscribe({
      next: (response: any) => {
        this.reviewForm.reset({ comment: '', stars: null });
        this.submitting.set(false);
        this.successMessage.set(response?.message || 'Review added successfully.');
        this.getReviews();
      },
      error: (err: HttpErrorResponse) => {
        this.submitting.set(false);
        this.errorMessage.set(this.extractBackendError(err, 'Unable to submit review.'));
      }
    });
  }

  getReviews(): void {
    this.reviewService.getAllReviews(this.movieId, 1).subscribe({
      next: (response: any) => {
        this.review_list.set(response.results || []);
      },
      error: (err: HttpErrorResponse) => {
        if (this.review_list().length === 0) {
          this.errorMessage.set(this.extractBackendError(err, 'Unable to load reviews.'));
        }
      }
    });
  }

  private extractBackendError(err: HttpErrorResponse, fallback: string): string {
    const apiError = err.error?.error || err.error?.message;
    const fields: string[] = err.error?.fields || [];

    if (err.status === 401) {
      return 'You must be logged in to submit a review.';
    }
    if (apiError === 'Invalid review fields' && fields.length) {
      return `Please check your review input (${fields.join(', ')}).`;
    }
    if (apiError === 'Missing fields' && fields.length) {
      return `Please complete all required fields (${fields.join(', ')}).`;
    }
    return apiError || fallback;
  }

  isInvalid(control: 'comment' | 'stars'): boolean {
    const formControl = this.reviewForm.controls[control];
    return formControl.invalid && formControl.touched;
  }
}