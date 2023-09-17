import { Component, OnDestroy, OnInit } from '@angular/core';
import { MatDialogRef } from '@angular/material/dialog';
import { ChannelServiceService } from '../channel-service.service';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-dialog-channel-add-new-members',
  templateUrl: './dialog-channel-add-new-members.component.html',
  styleUrls: ['./dialog-channel-add-new-members.component.scss']
})
export class DialogChannelAddNewMembersComponent implements OnInit, OnDestroy {
  private subscription: Subscription;
  currentChannel;

  constructor(
    public dialogRef: MatDialogRef<DialogChannelAddNewMembersComponent>,
    public channelService: ChannelServiceService) { }

  ngOnInit(): void {
    this.subscription = this.channelService.currentChannel$.subscribe(channel => {
      if (channel && Object.keys(channel).length > 0) {
        this.currentChannel = channel;
      }
    });
  }

  ngOnDestroy() {
    if (this.subscription) {
      this.subscription.unsubscribe();
    }
  }
}
