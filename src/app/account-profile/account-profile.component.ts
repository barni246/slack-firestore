import { Component, OnInit } from '@angular/core';
import { AccountServiceService } from '../account-service.service';
import { Location, LocationChangeEvent } from '@angular/common';
import { User } from 'src/models/user.class';
import { AngularFireStorage } from '@angular/fire/compat/storage';
import { finalize } from 'rxjs';

@Component({
  selector: 'app-account-profile',
  templateUrl: './account-profile.component.html',
  styleUrls: ['./account-profile.component.scss']
})
export class AccountProfileComponent implements OnInit {
imageUrl: string | null = null;
  user = new User();
  constructor(private accountService: AccountServiceService, private location: Location,
    private storage: AngularFireStorage) {

  }

  uploadImage(event: any) {
    const file = event.target.files[0];
    const filePath = `images/${file.name}`;
    const fileRef = this.storage.ref(filePath);
    const uploadTask = this.storage.upload(filePath, file);

    uploadTask.snapshotChanges().pipe(
      finalize(() => {
        fileRef.getDownloadURL().subscribe(url => {
          this.imageUrl = url;
        });
      })
    ).subscribe();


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
