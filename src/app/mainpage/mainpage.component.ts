import { Component, EventEmitter, Output, ViewChild } from '@angular/core';
import { MatSidenav } from '@angular/material/sidenav';
import { ChannelServiceService } from '../channel-service.service';
import { User } from 'src/models/user.class';

@Component({
  selector: 'app-mainpage',
  templateUrl: './mainpage.component.html',
  styleUrls: ['./mainpage.component.scss'],
})
export class MainpageComponent {
  @ViewChild('leftSidenav') leftSidenav!: MatSidenav;
  @ViewChild('rightSidenav') rightSidenav!: MatSidenav;
  hoverCodeIcon: boolean = false;
  isSidenavOpen: boolean = true;

  constructor(public channelService: ChannelServiceService) { }

  /**
   * Toggles the visibility of the channels sidenav
   */
  toggleLeftSidenav() {
    this.leftSidenav.toggle();
    this.isSidenavOpen = !this.isSidenavOpen;
  }
}