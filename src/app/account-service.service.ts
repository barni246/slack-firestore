import { Injectable, Renderer2, ViewChild } from '@angular/core';
import { BehaviorSubject, Observable, Subject } from 'rxjs';
import { NgForm } from '@angular/forms';
import { AccountComponent } from './account/account.component';

@Injectable({
  providedIn: 'root'
})
export class AccountServiceService {
  currentUser: any = [];
  currentBoolean: any = [];
  isIntro = true;
  imagePathService:any;

  private meinBooleanSubject = new Subject<boolean>();  // Wenn die Variable true ist, wird <form> gesendet
  meinBoolean$ = this.meinBooleanSubject.asObservable();  // Wenn die Variable true ist, wird <form> gesendet
  setMeinBoolean(value: boolean) {   // Wenn die Variable true ist, wird <form> gesendet
    this.meinBooleanSubject.next(value);
  }

}






