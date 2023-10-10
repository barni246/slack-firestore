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

  search: string = '';
  searchValue: string;
  searchResultsName: any = [];
  searchResultsEmail: any = [];
  searchResultsChannel: any = [];
  searchResultsThreads: any = [];
  resultList: any = [];

  isTyping: boolean = false;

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
    this.bannerService.show('Profile update complete', '');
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


  async generalSearch() {
    this.isTyping = this.search !== '';
    this.clearSearchResults();
    this.searchValue = this.search?.toLowerCase();

    // await this.fetchUserData();
    // await this.fetchChannelData();
    // await this.fetchThreadsData();
    await this.fetchData<User>('users', 'user');
    await this.fetchData<Channel>('channels', 'channel');
    await this.fetchData<Thread>('threads', 'thread');

    if (this.searchValue) {
      this.updateSearchResults();
      //this.fetchThreadsFromChannelsCollection();
    }
  }
  
  async fetchData<T>(col: string, type: string) {
    const collRef = collection(this.firestore, col);
    const querySnapshot = await getDocs(collRef);
    querySnapshot.forEach((queryDocSnapshot) => {
      const data = queryDocSnapshot.data() as T;
      this.resultList.push({ type: type, data: data });
    });
  }
  // async fetchUserData() {
  //   const collRefUsers = collection(this.firestore, "users");
  //   const querySnapshotUsers = await getDocs(collRefUsers);
  //   querySnapshotUsers.forEach((queryDocSnapshotUsers) => {
  //     const userData = queryDocSnapshotUsers.data() as User;
  //     this.resultList.push({ type: "user", data: userData });
  //   });
  // }
  // async fetchChannelData() {
  //   const collRefChannels = collection(this.firestore, "channels");
  //   const querySnapshotChannels = await getDocs(collRefChannels);
  //   querySnapshotChannels.forEach((queryDocSnapshotChannels) => {
  //     const channelData = queryDocSnapshotChannels.data() as Channel;
  //     this.resultList.push({ type: "channel", data: channelData });
  //   });
  // }
  // async fetchThreadsData() {
  //   const collRefThreads = collection(this.firestore, "threads");
  //   const querySnapshotThreads = await getDocs(collRefThreads);
  //   querySnapshotThreads.forEach((queryDocSnapshotThreads) => {
  //     const threadData = queryDocSnapshotThreads.data() as Thread;
  //     this.resultList.push({ type: "thread", data: threadData });
  //   });
  // }

  clearSearchResults() {
    this.searchResultsName = [];
    this.searchResultsEmail = [];
    this.searchResultsChannel = [];
    this.searchResultsThreads = [];
    this.resultList = [];
  }


  updateSearchResults() {
    this.searchResultsName = this.filterByName();
    this.searchResultsEmail = this.filterByEmail();
    this.searchResultsChannel = this.filterByChannel();
    this.fetchThreadsFromChannelsCollection();
  }


  // filterByThreads() {
  //   return this.resultList
  //     .filter(item => item.type === "thread")
  //     .filter(item => {
  //       const threadContent = item.data.content.toLowerCase();
  //       return threadContent.includes(this.searchValue);
  //     });
  // }

  filterByName() {
    return this.resultList
      .filter(item => item.type === "user")
      .filter(item => {
        const userName = item.data.name.toLowerCase();
        const searchValue = this.searchValue.toLowerCase();
        const nameParts = userName.split(" ");
        const firstName = nameParts[0].toLowerCase();

        if (nameParts.length === 1) {
          if (firstName.startsWith(searchValue)) {
            return true;
          }
        } else if (nameParts.length >= 2) {
          const lastName = nameParts[1].toLowerCase();
          if (firstName.startsWith(searchValue) || lastName.startsWith(searchValue)) {
            return true;
          }
        }
        return false;
      });
  }

  filterByEmail() {
    return this.resultList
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
    return this.resultList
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



  async fetchThreadsFromChannelsCollection() {
    const querySnapshotChannels = await getDocs(this.channelCollection);

    for (const queryDocSnapshotChannel of querySnapshotChannels.docs) {
      // const channelData = queryDocSnapshotChannels.data() as Channel;
      const channelId = queryDocSnapshotChannel.id;

      const collRefThreads = collection(this.channelCollection, channelId, "threads");
      const querySnapshotThreads = await getDocs(collRefThreads);

      for (const queryDocSnapshotThread of querySnapshotThreads.docs) {
        const threadData = queryDocSnapshotThread.data() as Thread;
        const threadContent = threadData.content.toLowerCase();

        // const threadId = queryDocSnapshotThreads.id;
        // if (threadContent.includes(this.searchValue.toLowerCase())) {
        //   this.searchResultsThreads.push({
        //     channelId: channelId,
        //     // channelName: channelData.name,
        //     // channelDescription: channelData.description,
        //     // channelOwner: channelData.owner,
        //     // channelDate: channelData.date,
        //     // channelMembers: channelData.members,
        //     threadId: threadId,
        //     // threadName: threadData.ownerName,
        //     threadContent: threadContent,
        //   });
        // }
        if (threadContent.includes(this.searchValue.toLowerCase())) {
          // Füge channelId zu threadData hinzu
          threadData['channelId'] = channelId;
          // Füge threadData dem Array searchResultsThreads hinzu
          this.searchResultsThreads.push(threadData);
        }
      }
    }
  }


  onClickDirectMessage(user: User) {
    // this.accountService.triggerOpenDirectMessage(user);

    this.channelService.newDmPartner.next(user);    /// neue variante

    this.search = '';
    this.generalSearch();
  }


  onClickOpenChannelArea(channel: Channel) {
    // this.accountService.triggerOpenChannelArea(channel);

    this.channelService.newChannel.next(channel);   /// neue variante

    this.search = '';
    this.generalSearch();
  }


  async onClickOpenChannelAreaAndThread(currentThread: any) {
    const selectedThread = this.searchResultsThreads.find((thread) => thread.threadId === currentThread.threadId);
    if (selectedThread) {
      const channelDocument = doc(this.channelCollection, selectedThread['channelId']);
      const channelDocRef = await getDoc(channelDocument);
      const channel = channelDocRef.data() as Channel;
      this.channelService.newChannel.next(channel);   /// neue variante

      // const channelObject = this.createChannelObject(selectedThread);
      // this.accountService.triggerOpenChannelArea(channelObject);

      setTimeout(() => {
        const threadContentElement = document.getElementById(selectedThread.id);
        this.scrollToElement(threadContentElement);
      }, 300);
    }
    // this.usersCollService.userData$.subscribe((data) => {
    //   if (data.length > 0) {
    //     this.userDataJson = data[0]; // Das erste Benutzerobjekt im Array
    //     console.log('this.userDataJson', this.userDataJson);
    //   } else {
    //     this.userDataJson = null;
    //   }
    // });
    // console.log('this.userDataJson vege', this.userDataJson);
    this.search = '';
    this.generalSearch();
  }


  // createChannelObject(thread: any): Channel {
  //   const channelObject = new Channel();
  //   channelObject.id = thread.channelId;
  //   channelObject.name = thread.channelName;
  //   channelObject.description = thread.channelDescription;
  //   channelObject.owner = thread.channelOwner;
  //   channelObject.date = thread.channelDate;
  //   channelObject.members = [];
  //   return channelObject;
  // }


  scrollToElement(element: HTMLElement | null) {
    if (element) {
      const container = element.parentElement;
      const containerHeight = container.clientHeight;
      const elementHeight = element.clientHeight;
      const scrollOptions: ScrollIntoViewOptions = {
        behavior: 'smooth',
        block: 'center',
        inline: 'nearest',
      };
      const scrollOffsetInPixels = (elementHeight - containerHeight) / 2;
      element.scrollIntoView(scrollOptions);
      element.scrollTop += scrollOffsetInPixels;
    }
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
    this.accountService.isIntro = false;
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