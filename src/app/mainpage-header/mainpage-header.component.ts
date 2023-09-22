import { Component, EventEmitter, Output } from '@angular/core';
import { AccountServiceService } from '../account-service.service';
import { Firestore, collection, doc, getDoc, getDocs, updateDoc } from '@angular/fire/firestore';
import { User } from 'src/models/user.class';
import { Router } from '@angular/router';
import { ChannelServiceService } from '../channel-service.service';
import { Channel } from 'src/models/channel.class';

@Component({
  selector: 'app-mainpage-header',
  templateUrl: './mainpage-header.component.html',
  styleUrls: ['./mainpage-header.component.scss']
})
export class MainpageHeaderComponent {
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
  search:string;

  constructor(
    public accountService: AccountServiceService,
    private channelService: ChannelServiceService,
    private firestore: Firestore,
    private router: Router) {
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
    const searchValue = this.search?.toLowerCase(); // Suchwert in Kleinbuchstaben umwandeln
  
    // Überprüfen, ob ein Suchwert vorhanden ist
    if (searchValue) {
      // Suchergebnisse für Benutzer
      const collRefUsers = collection(this.firestore, "users");
      const querySnapshotUsers = await getDocs(collRefUsers);
  
      querySnapshotUsers.forEach((queryDocSnapshotUsers) => {
        const userData = queryDocSnapshotUsers.data() as User;
        const userName = userData.name.toLowerCase();
  
        // Aufteilen des Namens in Vorname und Nachname
        const nameParts = userName.split(" ");
        const firstName = nameParts[0];
        const lastName = nameParts.slice(1).join(" ");
  
        // Überprüfen, ob der Suchwert am Anfang des Vornamens oder des Nachnamens vorkommt
        if (firstName.startsWith(searchValue) || lastName.startsWith(searchValue)) {
          console.log(userData.name);
        }
      });
  
      // Suchergebnisse für Kanalnamen
      const collRefChannels = collection(this.firestore, "channels");
      const querySnapshotChannels = await getDocs(collRefChannels);
  
      querySnapshotChannels.forEach((queryDocSnapshotChannels) => {
        const channelData = queryDocSnapshotChannels.data() as Channel;
        const channelName = channelData.name.toLowerCase();
  
        // Überprüfen, ob der Suchwert am Anfang des Kanalnamens vorkommt
        if (channelName.startsWith(searchValue)) {
          console.log('#',channelData.name);
        }
      });
    } else {
      // Wenn kein Suchwert vorhanden ist, kannst du hier geeignete Maßnahmen ergreifen oder einfach nichts tun.
      console.log("Kein Suchwert vorhanden.");
    }
  }
  

  /**
   * Checks if the introduction is shown and sets its status to false.
   */
  checkIntro(): void {
    this.accountService.isIntro = false;
  }
}