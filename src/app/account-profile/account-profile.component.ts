import { Component, OnInit } from '@angular/core';
import { AccountServiceService } from '../account-service.service';
import { Location, LocationChangeEvent } from '@angular/common';
import { User } from 'src/models/user.class';

@Component({
  selector: 'app-account-profile',
  templateUrl: './account-profile.component.html',
  styleUrls: ['./account-profile.component.scss']
})
export class AccountProfileComponent implements OnInit {

  user = new User();
constructor(private accountService: AccountServiceService,private location: Location) {
  
}



checkIntro() {
    this.accountService.isIntro = false;
}

goBack() {
     this.location.back();
   }

   goForward() {
   this.location.forward();
 }

 ngOnInit(): void {
}
}
