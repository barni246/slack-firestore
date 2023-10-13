import { Component } from '@angular/core';
import { AccountServiceService } from '../account-service.service';
import { Router } from '@angular/router';
import { Firestore, query, where } from '@angular/fire/firestore';
import { collection, getDocs } from 'firebase/firestore';
import { User } from 'src/models/user.class';
import { BannerServiceService } from '../banner-service.service';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-send-link-to-user',
  templateUrl: './send-link-to-user.component.html',
  styleUrls: ['./send-link-to-user.component.scss']
})
export class SendLinkToUserComponent {

  isSent: boolean = false;
  email: string = '';
  user: User = new User();

  emailExists: boolean = false;
  isEmailValid: boolean = false;
  emailPattern: RegExp = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  bannerSubscription: Subscription;

  isBannerVisible: boolean = false;
  bannerMsg: string = '';
  bannerImg: string = '';

  constructor(
    public accountService: AccountServiceService,
    public router: Router,
    private firestore: Firestore,
    public bannerService: BannerServiceService) {
    this.initializeBanner();
  }


  /**
   * Subscribes to changes for the banner to show them when called.
   */
  initializeBanner() {
    this.bannerSubscription = this.bannerService.bannerContent$.subscribe(
      bannerMessage => {
        this.isBannerVisible = bannerMessage.isVisible;
        this.bannerMsg = bannerMessage.message;
        this.bannerImg = bannerMessage.src || '';
      }
    );
  }

  async sendEmail() {
    if (this.emailExists) {
      this.isSent = true;
      this.bannerService.show('Email gesendet', '');
      // this.bannerService.show('Email sent', '');
      setTimeout(() => {
        this.isSent = false;
        this.router.navigate(['/reset-password']);
      }, 1800);
      this.accountService.emailResetPassword = this.email;
      console.log('send-link-to-user', this.accountService.emailResetPassword);

      const form = document.createElement('form');
      form.setAttribute('method', 'POST');
      form.setAttribute('action', 'https://barnabas-gonda.de/message/send_link.php');

      const input = document.createElement('input');
      input.setAttribute('type', 'hidden');
      input.setAttribute('name', 'email');
      input.setAttribute('value', this.email);

      form.appendChild(input);
      document.body.appendChild(form);

      try {
        const response = await fetch('https://barnabas-gonda.de/message/send_link.php', {
          method: 'POST',
          body: new FormData(form)
        });
        this.email = '';
        if (!response.ok) {
          throw new Error('Beim Senden der E-Mail ist ein Fehler aufgetreten.');
        }
      } catch (error) {
        console.error(error.message);
      }
    }
  }

  async checkUserEmail() {
    this.isEmailValid = false;

    if (this.email === '' || !this.emailPattern.test(this.email)) {
      return;
    }

    const collRef = collection(this.firestore, "users");
    const q = query(collRef, where("email", "==", this.email));
    const querySnapshot = await getDocs(q);
    this.emailExists = !querySnapshot.empty;

    if (this.emailExists) {
      this.isEmailValid = true;
    }
  }

  /**
   * Cancels the mainpage intro.
   */
  cancelIntro() {
    this.accountService.playIntro = false;
  }
}