import { Component, ElementRef, EventEmitter, HostListener, inject, Output, Renderer2, ViewChild } from '@angular/core';
import { AccountServiceService } from '../account-service.service';
import { Firestore, collection, doc, getDoc, getDocs, updateDoc } from '@angular/fire/firestore';
import { User } from 'src/models/user.class';
import { Router } from '@angular/router';
import { ChannelServiceService } from '../channel-service.service';
import { Channel } from 'src/models/channel.class';
import { ChatServiceService } from '../chat-service.service';
import { MainpageChannelsComponent } from '../mainpage-channels/mainpage-channels.component';
import { AppComponent } from '../app.component';
import { AppModule } from '../app.module';
import { ScreenServiceService } from '../screen-service.service';


@Component({
  selector: 'app-mainpage-header',
  templateUrl: './mainpage-header.component.html',
  styleUrls: ['./mainpage-header.component.scss']
})
export class MainpageHeaderComponent {
  @Output() openLeftSidenav = new EventEmitter<void>();
  @Output() closeLeftSidenav = new EventEmitter<void>();
  @Output() closeRightSidenav = new EventEmitter<void>();

  showLogoutPopup: boolean = false;
  showProfilePopup: boolean = false;
  showEditProfile: boolean = false;
  hoverCodeIcon: boolean = false;
  hoverPlusIcon: boolean = false;
  hoverSmileyIcon: boolean = false;
  hoverAtIcon: boolean = false;
  hoverAddClientIcon: boolean = false;
  isSidenavOpen: boolean = true;
  user: User;
  isUserEmail: boolean;
  search: string;
  userList: any[] = [];
  channelList: any[] = [];
  list: any = [];
  status: string;
  searchValue: string;
  searchResultsName: any = [];
  searchResultsEmail: any = [];
  searchResultsChannel: any = [];

  @ViewChild('searchFieldContainer') searchFieldContainer: ElementRef;

  constructor(
    public accountService: AccountServiceService,
    private channelService: ChannelServiceService,
    private firestore: Firestore,
    private chatService: ChatServiceService,
    private router: Router,
    public screenService: ScreenServiceService) {
  }

  ngOnInit() {
    this.chatService.userList$.subscribe((users) => {
      this.userList = users;
    });

    this.chatService.channelList$.subscribe((channels) => {
      this.channelList = channels;
    });
    this.getStatusUser();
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
    if (this.screenService.mobileMode) {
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
  saveEditedUserInformation(): void {
    this.toggleEditProfile();
    ///// updateDoc own profile oder so
  }


  /**
   * Logs out the current user and updates the user's status in the database.
   * @returns {Promise<void>} A promise indicating the completion of the logout operation.
   */
  async logoutUser(): Promise<void> {
    const collRef = collection(this.firestore, "users");
    const querySnapshot = await getDocs(collRef);
    querySnapshot.forEach(async (queryDocSnapshot) => {
      const userData = queryDocSnapshot.data() as User;
      if (userData.email === this.accountService.getLoggedInUser().email) {
        const userDocRef = doc(this.firestore, 'users', queryDocSnapshot.id);
        await updateDoc(userDocRef, {
          loggedIn: false
        });
        this.accountService.clearLoggedInUser();
        this.checkIntro();
        this.router.navigate(['/']);
      }
    });
  }


  async generalSearch() {
    this.clearSearchResults();
    this.list = [];
    this.searchValue = this.search?.toLowerCase();
    await this.fetchUserDataAndChannelData();
    if (this.searchValue) {
      this.updateSearchResults();
      this.addSearchFieldStyles();
    } else {
      this.removeSearchFieldStyles();
    }
  }


  async fetchUserDataAndChannelData() {
    await this.fetchUserData();
    await this.fetchChannelData();
  }


  async fetchUserData() {
    const collRefUsers = collection(this.firestore, "users");
    const querySnapshotUsers = await getDocs(collRefUsers);
    querySnapshotUsers.forEach((queryDocSnapshotUsers) => {
      const userData = queryDocSnapshotUsers.data() as User;
      this.list.push({ type: "user", data: userData });
    });
  }


  async fetchChannelData() {
    const collRefChannels = collection(this.firestore, "channels");
    const querySnapshotChannels = await getDocs(collRefChannels);
    querySnapshotChannels.forEach((queryDocSnapshotChannels) => {
      const channelData = queryDocSnapshotChannels.data() as Channel;
      this.list.push({ type: "channel", data: channelData });
    });
  }


  addSearchFieldStyles() {
    this.searchFieldContainer.nativeElement.classList.add('border-radius-bottom-none');
  }


  removeSearchFieldStyles() {
    this.searchFieldContainer.nativeElement.classList.remove('border-radius-bottom-none');
  }


  clearSearchResults() {
    this.searchResultsName = [];
    this.searchResultsEmail = [];
    this.searchResultsChannel = [];
  }


  updateSearchResults() {
    this.searchResultsName = this.filterByName();
    this.searchResultsEmail = this.filterByEmail();
    this.searchResultsChannel = this.filterByChannel();
  }


  filterByName() {
    return this.list
      .filter(item => item.type === "user")
      .filter(item => {
        const userName = item.data.name.toLowerCase();
        const searchValue = this.searchValue.toLowerCase();
        const nameParts = userName.split(" ");
        const firstName = nameParts[0].toLowerCase();
        const lastName = nameParts[1].toLowerCase();
        if (firstName.startsWith(searchValue) || lastName.startsWith(searchValue)) {
          return true;
        }
        return userName.startsWith(searchValue);
      });
  }


  filterByEmail() {
    return this.list
      .filter(item => item.type === "user")
      .filter(item => {
        const userEmail = item.data.email.toLowerCase();
        const userEmailArray = userEmail.split(" ");
        const userEmailFirstLetter = userEmailArray[0];
        return (
          userEmailFirstLetter.startsWith(this.searchValue) ||
          item.data.email.startsWith(this.searchValue)
        );
      });
  }


  filterByChannel() {
    return this.list
      .filter(item => item.type === "channel")
      .filter(item => {
        const channel = item.data.name.toLowerCase();
        const channelArray = channel.split(" ");
        const channelFirstLetter = channelArray[0];
        if (channelFirstLetter.startsWith(this.searchValue)) {
          return true;
        }
        return (
          channel.startsWith(this.searchValue)
        );
      });
  }


  /**
   * If the click occurs outside of the
   * searchFieldContainer element, it clears the search 
   * input field and triggers the generalSearch function.
   */
  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent) {
    if (!this.screenService.mobileMode) {
      if (this.searchFieldContainer.nativeElement &&
        !this.searchFieldContainer.nativeElement.contains(event.target as Node)) {
        this.search = '';
        this.generalSearch();
      }
    }
  }


  /**
   * Checks if the introduction is shown and sets its status to false.
   */
  checkIntro(): void {
    this.accountService.isIntro = false;
  }

  getStatusUser() {
    if (this.accountService.loggedInUser.loggedIn) {
      this.status = 'Online';
    } else if (this.accountService.loggedInUser.isActive) {
      this.status = 'Active';
    } else {
      this.status = 'Offline';
    }
  }
}