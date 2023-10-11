import { Injectable } from '@angular/core';
import { BehaviorSubject, tap, timer } from 'rxjs';

interface BannerContent {
  isVisible: boolean;
  message: string;
  src?: string;
}

@Injectable({
  providedIn: 'root'
})
export class BannerServiceService {
  private _bannerContent = new BehaviorSubject<BannerContent>({ isVisible: false, message: '' });
  bannerContent$ = this._bannerContent.asObservable();
  durationMs: number = 2500;

  show(message: string, src?: string): void {
    this._bannerContent.next({ isVisible: true, message, src });
    // timer(this.durationMs).subscribe(() => this.hide());
    timer(this.durationMs).pipe(
      tap(() => this.hide())
    ).subscribe();
  }

  hide(): void {
    this._bannerContent.next({ isVisible: false, message: '' });
  }
}
