import { Component, EventEmitter, Output } from '@angular/core';

@Component({
  selector: 'app-mainpage-chat',
  templateUrl: './mainpage-chat.component.html',
  styleUrls: ['./mainpage-chat.component.scss']
})
export class MainpageChatComponent {
  @Output() openEvent = new EventEmitter<void>();

  hoverPlusIcon: boolean = false;
  hoverSmileyIcon: boolean = false;
  hoverAtIcon: boolean = false;
  hoverAddClientIcon: boolean = false;

  openThreads() {
    this.openEvent.emit();
  }
}