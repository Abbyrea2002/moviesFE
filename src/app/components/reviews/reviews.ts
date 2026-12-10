import { Component, Input, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { ReviewService } from '../../services/review-service';
import { parseApiError } from '../../utils/api-error';
import { AuthService } from '../../services/auth-service';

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
  fieldErrors = signal<string[]>([]);
  successMessage = signal<string>('');

  editingReviewId = signal<string | null>(null);
  savingEdit = signal<boolean>(false);
  confirmingDeleteId = signal<string | null>(null);
  deletingReviewId = signal<string | null>(null);
  reviewActionError = signal<{ reviewId: string; message: string; fields: string[] } | null>(null);

  reviewForm!: FormGroup;
  editForm!: FormGroup;

  private formBuilder = inject(FormBuilder);
  private reviewService = inject(ReviewService);
  private authService = inject(AuthService);
  ngOnInit(): void {
    this.review_list.set(this.initialReviews || []);

    this.reviewForm = this.formBuilder.group({
      comment: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(1000)]],
      stars: [null, [Validators.required, Validators.min(1), Validators.max(5)]],
    });

    this.editForm = this.formBuilder.group({
      comment: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(1000)]],
      stars: [null, [Validators.required, Validators.min(1), Validators.max(5)]],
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
    this.fieldErrors.set([]);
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
        const parsed = parseApiError(err);
        this.errorMessage.set(parsed.message);
        this.fieldErrors.set(parsed.fields);
      },
    });
  }

  getReviews(): void {
    this.reviewService.getAllReviews(this.movieId, 1, 1000).subscribe({
      next: (response: any) => {
        this.review_list.set(response.results || []);
      },
      error: (err: HttpErrorResponse) => {
        if (this.review_list().length === 0) {
          const parsed = parseApiError(err);
          this.errorMessage.set(parsed.message);
          this.fieldErrors.set(parsed.fields);
        }
      },
    });
  }

  startEdit(review: any): void {
    this.confirmingDeleteId.set(null);
    this.reviewActionError.set(null);
    this.editingReviewId.set(review._id);
    this.editForm.reset({
      comment: review.comment ?? '',
      stars: review.stars ?? null,
    });
  }

  cancelEdit(): void {
    this.editingReviewId.set(null);
    this.reviewActionError.set(null);
  }

  saveEdit(reviewId: string): void {
    this.editForm.markAllAsTouched();
    if (this.editForm.invalid) {
      return;
    }

    this.savingEdit.set(true);
    this.reviewActionError.set(null);

    this.reviewService.editReview(this.movieId, reviewId, this.editForm.value).subscribe({
      next: () => {
        this.savingEdit.set(false);
        this.editingReviewId.set(null);
        this.getReviews();
      },
      error: (err: HttpErrorResponse) => {
        this.savingEdit.set(false);
        const parsed = parseApiError(err);
        this.reviewActionError.set({
          reviewId,
          message: parsed.message,
          fields: parsed.fields,
        });
      },
    });
  }

  promptDelete(reviewId: string): void {
    this.editingReviewId.set(null);
    this.reviewActionError.set(null);
    this.confirmingDeleteId.set(reviewId);
  }

  cancelDelete(): void {
    this.confirmingDeleteId.set(null);
    this.reviewActionError.set(null);
  }

  confirmDelete(reviewId: string): void {
    this.deletingReviewId.set(reviewId);
    this.reviewActionError.set(null);

    this.reviewService.deleteReview(this.movieId, reviewId).subscribe({
      next: () => {
        this.deletingReviewId.set(null);
        this.confirmingDeleteId.set(null);
        this.getReviews();
      },
      error: (err: HttpErrorResponse) => {
        this.deletingReviewId.set(null);
        this.confirmingDeleteId.set(null);
        const parsed = parseApiError(err);
        this.reviewActionError.set({
          reviewId,
          message: parsed.message,
          fields: parsed.fields,
        });
      },
    });
  }

  clearReviewActionError(): void {
    this.reviewActionError.set(null);
  }

  isInvalid(control: 'comment' | 'stars'): boolean {
    const formControl = this.reviewForm.controls[control];
    return formControl.invalid && formControl.touched;
  }

  isEditInvalid(control: 'comment' | 'stars'): boolean {
    const formControl = this.editForm.controls[control];
    return formControl.invalid && formControl.touched;
  }

  canModifyReview(review: any): boolean {
    if (!this.authService.isLoggedIn()) return false;
    return (
      this.authService.currentUser().trim().toLowerCase() ===
      (review?.username || '').trim().toLowerCase()
    );
  }
}
