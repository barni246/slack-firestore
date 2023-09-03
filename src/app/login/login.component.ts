import { Component } from '@angular/core';
import { User } from 'src/models/user.class';
import { AccountServiceService } from '../account-service.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss']
})
export class LoginComponent {
isIntro = true;
user = new User();

constructor( public accountService: AccountServiceService ) {
   this.isIntro = accountService.isIntro;
}

checkIntro() {
  this.isIntro = false;
}

login() {
  
}


}
