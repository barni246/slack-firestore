import { Injectable, EventEmitter } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class AccountServiceService {
isIntro = true;
  constructor() { }
  eventEmittler: EventEmitter<void> = new EventEmitter<void>();
}
