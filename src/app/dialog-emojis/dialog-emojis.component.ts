import { ChatServiceService } from '../chat-service.service';
import { Component, ElementRef, EventEmitter, OnDestroy, OnInit, Output, ViewChild, inject } from '@angular/core';

@Component({
  selector: 'app-dialog-emojis',
  templateUrl: './dialog-emojis.component.html',
  styleUrls: ['./dialog-emojis.component.scss']
})
export class DialogEmojisComponent {

  constructor(public chatService: ChatServiceService) {}
  addEmoji($event) {
    
  }
}
