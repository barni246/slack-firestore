import { Injectable, OnDestroy } from '@angular/core';
import { Subscription, debounceTime, fromEvent } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class ScreenServiceService implements OnDestroy {
  private resizeSubscription: Subscription;
  public mobileMode: boolean = window.innerWidth <= 920;

  constructor() {
    this.resizeSubscription = fromEvent(window, 'resize').pipe(
      debounceTime(100)
    ).subscribe(() => this.checkWindowSize());
  }

  private checkWindowSize() {
    this.mobileMode = window.innerWidth <= 920;
  }

  ngOnDestroy() {
    if (this.resizeSubscription) {
      this.resizeSubscription.unsubscribe();
    }
  }
}
