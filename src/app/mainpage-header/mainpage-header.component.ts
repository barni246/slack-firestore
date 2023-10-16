import { Component, ElementRef, EventEmitter, HostListener, Output, ViewChild, inject } from '@angular/core';
import { AccountServiceService } from '../account-service.service';
import { Firestore, collection, doc, getDoc, getDocs, updateDoc } from '@angular/fire/firestore';
import { User } from 'src/models/user.class';
import { Router } from '@angular/router';
import { ChannelServiceService } from '../channel-service.service';
import { Channel } from 'src/models/channel.class';
import { ChatServiceService } from '../chat-service.service';
import { Thread } from 'src/models/thread.class';
import { ScreenServiceService } from '../screen-service.service';
import { DialogUserProfileComponent } from '../dialog-user-profile/dialog-user-profile.component';
import { MatDialog } from '@angular/material/dialog';
import { UsersCollectionService } from '../users-collection.service';
import { NgForm } from '@angular/forms';
import { BannerServiceService } from '../banner-service.service';
import { SearchServiceService } from '../search-service.service';


@Component({
  selector: 'app-mainpage-header',
  templateUrl: './mainpage-header.component.html',
  styleUrls: ['./mainpage-header.component.scss']
})
export class MainpageHeaderComponent {
  @Output() openLeftSidenav = new EventEmitter<void>();
  @Output() closeLeftSidenav = new EventEmitter<void>();
  @Output() closeRightSidenav = new EventEmitter<void>();

  firestore: Firestore = inject(Firestore);
  userCollection = collection(this.firestore, 'users');
  channelCollection = collection(this.firestore, 'channels');

  showLogoutPopup: boolean = false;
  showProfilePopup: boolean = false;
  showEditProfile: boolean = false;

  name: any = '';
  email: any = '';
  isEmailExist: boolean = false;
  isEmailValid: boolean = true;
  isValidName: boolean = true;
  namePattern: RegExp = /^[a-zA-Z\süöäßÜÖÄ]*$/;
  emailPattern: RegExp = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  isSidenavOpen: boolean = true;
  user: User;
  isUserEmail: boolean;
  userList: any[] = [];
  channelList: any[] = [];
  status: string;

  // search: string = '';
  // searchValue: string;
  // searchResultsName: any = [];
  // searchResultsEmail: any = [];
  // searchResultsChannel: any = [];
  // searchResultsThreads: any = [];
  // resultList: any = [];

  // isTyping: boolean = false;

  colorBlue = false;
  colorGreen = false;
  colorGray = false;

  // userDataJson: User | null = null;

  @ViewChild('searchFieldContainer') searchFieldContainer: ElementRef;

  constructor(
    public accountService: AccountServiceService,
    private channelService: ChannelServiceService,
    private chatService: ChatServiceService,
    private router: Router,
    public dialog: MatDialog,
    public screenService: ScreenServiceService,
    public usersCollService: UsersCollectionService,
    private bannerService: BannerServiceService,
    public searchService: SearchServiceService) {
    this.name = this.accountService.getLoggedInUser().name;
    this.email = this.accountService.getLoggedInUser().email;
  }

  ngOnInit() {
    this.chatService.userList$.subscribe((users) => {
      this.userList = users;
    });

    this.chatService.channelList$.subscribe((channels) => {
      this.channelList = channels;
    });
    this.searchFieldContainer = new ElementRef(null);
    this.statusCheck();
  }


  statusCheck() {
    this.usersCollService.userData$.subscribe((data) => {
      const user = data.find((element) => element.email === this.accountService.getLoggedInUser().email);
      if (user) {
        this.colorGreen = user.loggedIn && !user.isActive;
        this.colorBlue = user.loggedIn && user.isActive;
        this.colorGray = !user.loggedIn && !user.isActive;
        this.getStatusUser();
      }
    });
  }


  /**
   * Closes the channels sidenav.
   */
  closeChannelSection(): void {
    this.closeLeftSidenav.emit();
    this.isSidenavOpen = !this.isSidenavOpen;
  }


  /**
   * Toggles the visibility of the logout popup.
   */
  toggleLogoutPopup(): void {
    if (this.screenService.mobileMode) {
      this.dialog.closeAll();
    }
    this.showLogoutPopup = !this.showLogoutPopup;
  }


  /**
   * Closes the logout popup and resets the state of the edit profile flag.
   */
  closeLogoutPopup(): void {
    this.showLogoutPopup = false;
    this.showEditProfile = false;
  }


  /**
   * Toggles the visibility of the profile information popup.
   */
  toggleProfilePopup(): void {
    this.showProfilePopup = !this.showProfilePopup;
  }


  /**
   * Closes the profile information popup.
   */
  closeProfilePopup(): void {
    this.showProfilePopup = false;
  }


  /**
   * Toggles the edit profile mode.
   */
  toggleEditProfile(): void {
    this.showEditProfile = !this.showEditProfile;
  }


  /**
   * Closes all active chat sessions and the sidenavs.
   */
  closeAllChats(): void {
    this.closeRightSidenav.emit();
    if (this.screenService.tabletMode) {
      this.openLeftSidenav.emit();
    }
    this.channelService.inDirectMessage = false;
    setTimeout(() => {
      this.channelService.noCurrentChannel = true;
    });
  }


  /**
   * Saves the edited user information and toggles the profile editing mode.
   */
  async saveEditedUserInformation(form: NgForm): Promise<void> {
    const userColRef = doc(this.firestore, "users", this.accountService.getLoggedInUser().id);
    if (form.valid) {
      await updateDoc(userColRef, {
        name: this.name,
        email: this.email
      });
    };
    this.accountService.clearLoggedInUser();
    const updatedUser = await getDoc(userColRef);
    const userData = updatedUser.data() as User;
    this.accountService.setLoggedInUser(userData);
    this.toggleEditProfile();
    this.bannerService.show('Profil aktualisiert');
    // this.bannerService.show('Profile update complete');
  }


  async checkUserEmail() {
    if (this.email === '' || !this.emailPattern.test(this.email)) {
      this.isEmailValid = false;
      return;
    }
    if (this.email === this.accountService.getLoggedInUser().email) {
      this.isEmailValid = true;
      return;
    }
    const collRef = collection(this.firestore, "users");
    const querySnapshot = await getDocs(collRef);
    this.isEmailExist = querySnapshot.docs.some((doc) => {
      const userData = doc.data() as User;
      return userData.email === this.email;
    });

    if (this.isEmailExist) {
      this.isEmailValid = false;
    } else {
      this.isEmailValid = true;
    }
  }

  checkUserName() {
    if (this.name === '' || !this.namePattern.test(this.name)) {
      this.isValidName = false;
    } else {
      this.isValidName = true;
    }
  }


  /**
   * Logs out the current user and updates the user's status in the database.
   * @returns {Promise<void>} A promise indicating the completion of the logout operation.
   */
  async logoutUser(): Promise<void> {
    const userDocRef = doc(this.firestore, "users", this.accountService.getLoggedInUser().id);
    await updateDoc(userDocRef, {
      isActive: false,
      loggedIn: false
    });
    this.accountService.clearLoggedInUser();
    this.router.navigate(['/']).then(() => {
      window.location.reload();
    });
  }


  /**
   * If the click occurs outside of the
   * searchFieldContainer element, it clears the search 
   * input field and triggers the generalSearch function.
   */
  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent) {
    if (!this.screenService.tabletMode) {
      if (this.searchFieldContainer.nativeElement &&
        !this.searchFieldContainer.nativeElement.contains(event.target as Node)) {
        this.searchService.search = '';
        this.searchService.generalSearch();
      }
    }
  }


  openDialogProfileDmHeader(user: User) {
    this.chatService.ownerData = user;
    this.chatService.ownerData.ownerAvatarSrc = user.avatarSrc;
    this.chatService.ownerData.ownerName = user.name;
    this.chatService.ownerData.ownerEmail = user.email;
    this.dialog.open(DialogUserProfileComponent, { restoreFocus: false });
  }


  /**
   * Checks if the introduction is shown and sets its status to false.
   */
  checkIntro(): void {
    this.accountService.playIntro = false;
  }


  /**
   * Defines the status the user currently has.
   */
  getStatusUser() {
    if (this.colorGreen) {
      this.status = 'Online';
    } if (this.colorBlue) {
      this.status = 'Active';
    } if (this.colorGray) {
      this.status = 'Offline';
    }
  }


  /**
   * Checks if the login was a google login.
   */
  isGoogleEmail(): boolean {
    const email = this.accountService.getLoggedInUser().email;
    return email.includes('gmail') || email.includes('googlemail');
  }


  /**
   * Checks if the login was a guest login.
   */
  isGuest(): boolean {
    const name = this.accountService.getLoggedInUser().name;
    return name === 'Guest';
  }
}