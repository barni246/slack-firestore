import { Component } from '@angular/core';
import { AccountServiceService } from '../account-service.service';
import { Location } from '@angular/common';
import { User } from 'src/models/user.class';
import { getDownloadURL, getStorage, ref, uploadBytesResumable } from "firebase/storage";
import { Router } from '@angular/router';
import { BannerServiceService } from '../banner-service.service';
import { Subscription } from 'rxjs';


@Component({
  selector: 'app-account-profile',
  templateUrl: './account-profile.component.html',
  styleUrls: ['./account-profile.component.scss']
})
export class AccountProfileComponent {
  private storage = getStorage();

  imageUrl: string | null = null;
  user = new User();
  filePath: any;
  isCreated: boolean = false;
  isNotChoose: boolean = true;

  avatars = [
    'avatar_standard_(1)',
    'avatar_standard_(2)',
    'avatar_standard_(3)',
    'avatar_standard_(4)',
    'avatar_standard_(5)',
    'avatar_standard_(6)'
  ];

  imagePath = 'assets/img/none-profile.png';
  isIntro: boolean = true;
  name: string = '';

  bannerSubscription: Subscription;

  isBannerVisible: boolean = false;
  bannerMsg: string = '';
  bannerImg: string = '';

  constructor(
    private accountService: AccountServiceService,
    private location: Location,
    private router: Router,
    public bannerService: BannerServiceService) {
    this.isIntro = accountService.isIntro;
    this.name = this.accountService.currentUser[0].name;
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


  async uploadImage(event: any) {
    try {
      const file = event.target.files[0];
      const filePath = `${file.name}`;
      const fileRef = ref(this.storage, filePath);
      const uploadTask = uploadBytesResumable(fileRef, file);
      const snapshot = await uploadTask;
      this.imagePath = await getDownloadURL(snapshot.ref);
      this.accountService.imagePathService = this.imagePath;
      console.log('Bild-URL:', this.imagePath);
      console.log('Bild-URL als profile in Firestore:', this.user.avatarSrc);
      this.isNotChoose = false;
    } catch (error) {
      console.error('Fehler beim Hochladen und Auslesen des Bildes:', error);
    }

  }


  async chooseAvatar(i: any) {
    try {
      const fileName = this.avatars[i];
      const filePath = `${fileName}`;
      const fileRef = ref(this.storage, filePath);
      const imageBlob = await fetch(`./assets/img/${fileName}`).then((response) => response.blob());
      const uploadTask = uploadBytesResumable(fileRef, imageBlob);
      await uploadTask;
      this.imagePath = await getDownloadURL(fileRef);
      this.accountService.imagePathService = this.imagePath;
      this.isNotChoose = false;
      console.log('Bild-URL:', this.imagePath);
      console.log('Bild-URL als profile in Firestore:', this.user.avatarSrc);
    } catch (error) {
      console.error('Fehler beim Hochladen und Auslesen des Bildes:', error);
    }
  }


  checkIntro() {
    this.isCreated = true;
    this.bannerService.show('Account erstellt', '');
    // this.bannerService.show('Account created', '');
    setTimeout(() => {
      this.isCreated = false;
      this.router.navigate(['/']).then(() => {
        window.location.reload();
        this.accountService.isIntro = false;
      });
    }, 2000);
    this.sendingForm();
    this.accountService.currentUser = [];
    this.accountService.currentBoolean = [];
    this.accountService.isIntro = false;
  }


  goBack() {  // test
    this.location.back();
  }

  goForward() {   // test
    this.location.forward();
  }

  sendingForm() {
    // hier wird   boolean Variable auf true gesetzt
    this.accountService.setMeinBoolean(true);
  }




}
