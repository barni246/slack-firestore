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
import { Thread } from 'src/models/thread.class';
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
  //@Output() openDirectMessageEvent = new EventEmitter<User>();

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
  searchResultsThreads: any = [];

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
    // this.checkChannelsThreadsContent();

    this.searchFieldContainer = new ElementRef(null);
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


    await this.fetchThreadsData();
    if (this.searchValue) {
      this.updateSearchResults();
      this.fetchThreadsFromChannelsCollection();
      // this.addSearchFieldStyles();

    } else {
      //this.removeSearchFieldStyles();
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

  async fetchThreadsData() {
    const collRefThreads = collection(this.firestore, "threads");
    const querySnapshotThreads = await getDocs(collRefThreads);
    querySnapshotThreads.forEach((queryDocSnapshotThreads) => {
      const threadData = queryDocSnapshotThreads.data() as Thread;
      this.list.push({ type: "thread", data: threadData });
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
    this.searchResultsThreads = [];
  }


  updateSearchResults() {
    this.searchResultsName = this.filterByName();
    this.searchResultsEmail = this.filterByEmail();
    this.searchResultsChannel = this.filterByChannel();
    //this.searchResultsThreads = this.filterByThreads();
  }


  filterByThreads() {

    return this.list
      .filter(item => item.type === "thread")
      .filter(item => {
        const threadContent = item.data.content.toLowerCase();
        return threadContent.includes(this.searchValue);
      });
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



  async fetchThreadsFromChannelsCollection() {  // a legjobb eddig!
    const collRefChannels = collection(this.firestore, "channels");
    const querySnapshotChannels = await getDocs(collRefChannels);

    for (const queryDocSnapshotChannels of querySnapshotChannels.docs) {
      const channelData = queryDocSnapshotChannels.data() as Channel;
      const channelId = queryDocSnapshotChannels.id;

      const collRefThreads = collection(collRefChannels, channelId, "threads");
      const querySnapshotThreads = await getDocs(collRefThreads);

      for (const queryDocSnapshotThreads of querySnapshotThreads.docs) {
        const threadData = queryDocSnapshotThreads.data() as Thread;
        const threadContent = threadData.content.toLowerCase();
        const threadId = queryDocSnapshotThreads.id;
        if (threadContent.includes(this.searchValue.toLowerCase())) {
          this.searchResultsThreads.push({
            channelId: channelId,
            channelName: channelData.name,
            channelDescription: channelData.description,
            channelOwner: channelData.owner,
            channelDate: channelData.date,
            channelMembers: channelData.members,
            threadId: threadId,
            threadName: threadData.ownerName,
            threadContent: threadContent,
          });
        }
      }
    }
  }




  async checkChannelsThreadsContent() {  // Test
    const collRefChannels = collection(this.firestore, "channels");
    const querySnapshotChannels = await getDocs(collRefChannels);

    for (const queryDocSnapshotChannels of querySnapshotChannels.docs) {
      const channelData = queryDocSnapshotChannels.data() as Channel;
      const channelId = queryDocSnapshotChannels.id;

      const collRefThreads = collection(collRefChannels, channelId, "threads");
      const querySnapshotThreads = await getDocs(collRefThreads);

      for (const queryDocSnapshotThreads of querySnapshotThreads.docs) {
        const threadData = queryDocSnapshotThreads.data() as Thread;
        const threadContent = threadData.content;
        const threadId = queryDocSnapshotThreads.id;

        console.log(`Channel Name: ${channelData.name}`);
        console.log(`Channel ID: ${channelId}`);
        console.log(`Thread Name: ${threadData.ownerName}`);
        console.log(`Thread ID: ${threadId}`);
        console.log(`Thread Content: ${threadContent}`);
      }
    }
  }



  onClickDirectMessage(user: User, i: number) {
    this.accountService.triggerOpenDirectMessage(user);
    this.search = '';
    this.generalSearch();
  }


  onClickOpenChannelArea(channel: Channel) {
    this.accountService.triggerOpenChannelArea(channel);
    this.search = '';
    this.generalSearch();
  }



  async onClickOpenChannelAreaAndThread(currentThread: any) {


    const selectedThread = this.searchResultsThreads.find((thread) => thread.threadId === currentThread.threadId);

    if (selectedThread) {
      console.log('itt meg müködik!!!!!!!!!!!!!!!!!!!!');

      const channelObject = new Channel();
      channelObject.id = selectedThread.channelId;
      channelObject.name = selectedThread.channelName;
      channelObject.description = selectedThread.channelDescription;
      channelObject.owner = selectedThread.channelOwner;
      channelObject.date = selectedThread.channelDate;
      channelObject.members = [];

      this.accountService.triggerOpenChannelArea(channelObject);

      let indexOfThread = await this.findThreadIndexInChannel(selectedThread.channelId, selectedThread.threadId);
      // setTimeout(() => {
      //   const threadId = selectedThread.channelName + indexOfThread;
      //   const threadContentElement = document.getElementById(threadId);
      //   console.log(' threadId', threadId);


      //   if (threadContentElement) {
      //     threadContentElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
      //   }
      // }, 100);


      setTimeout(() => {
        const threadId = selectedThread.channelName + indexOfThread;
        const threadContentElement = document.getElementById(threadId);
        console.log(' threadId', threadId);

        if (threadContentElement) {
          const container = threadContentElement.parentElement;
          const containerHeight = container.clientHeight;
          const elementHeight = threadContentElement.clientHeight;

          const scrollOptions: ScrollIntoViewOptions = {
            behavior: 'smooth',
            block: 'center',
            inline: 'nearest',
          };
          const scrollOffsetInPixels = (elementHeight - containerHeight) / 2;
          threadContentElement.scrollIntoView(scrollOptions);
          threadContentElement.scrollTop += scrollOffsetInPixels;
        }
      }, 100);
    }
    this.search = '';
    this.generalSearch();
  }


  // noch bearbeiten!!!!
  async findThreadIndexInChannel(channelId: string, currentThreadId: string): Promise<number> {
    const collRefThreads = collection(this.firestore, "channels", channelId, "threads");
    const querySnapshotThreads = await getDocs(collRefThreads);

    let indexOfThread = -1;

    for (let index = 0; index < querySnapshotThreads.docs.length; index++) {
      const queryDocSnapshotThreads = querySnapshotThreads.docs[index];
      const threadId = queryDocSnapshotThreads.id;

      if (threadId === currentThreadId) {
        indexOfThread = index;
        //break; 
      }
    }

    return indexOfThread;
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