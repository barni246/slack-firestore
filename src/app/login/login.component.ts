import { Component } from '@angular/core';
import { AccountServiceService } from '../account-service.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss']
})
export class LoginComponent {
isIntro = true;

constructor( public accountService: AccountServiceService ) {
   this.isIntro = accountService.isIntro;
}

checkIntro() {
  this.isIntro = false;
}


}
