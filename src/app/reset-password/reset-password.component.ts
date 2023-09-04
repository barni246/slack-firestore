import { Component } from '@angular/core';
import { AccountServiceService } from '../account-service.service';

@Component({
  selector: 'app-reset-password',
  templateUrl: './reset-password.component.html',
  styleUrls: ['./reset-password.component.scss']
})
export class ResetPasswordComponent {


  constructor(public accountService: AccountServiceService){}
  checkIntro() {
    this.accountService.isIntro = false;
  }

}
