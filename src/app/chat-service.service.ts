import { ElementRef, Injectable, ViewChild } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class ChatServiceService {

  //currentTextarea: BehaviorSubject<ElementRef | null> = new BehaviorSubject<ElementRef | null>(null);

  emojis = [
    ' 😀 ', ' 😂 ', ' 😜 ', ' 🙄 ', ' 😴 ', ' 😎 ', ' 🤡 ',
    ' 😡 ', ' 👽 ', ' 👍 ', ' 👎 ', ' 🙏 ', ' 💪 ', ' 😇 ',
    ' 👋 ', ' 👌 ', ' 👏 ', ' 🧔 ', ' 👩 ', ' 🙋‍♂️ '
  ];

  currentTextarea: any;

  constructor() { }

  //@ViewChild('myTextarea') textarea: ElementRef;

  //  insertEmoji(emoji: string) {
  //      if (!this.currentTextarea) {
  //        console.error('Textarea-Element nicht gefunden.');
  //        return;
  //      }
  //      const startPos = this.currentTextarea.selectionStart;
  //      const endPos = this.currentTextarea.selectionEnd;
  //      const text = this.currentTextarea.value;
  //      const newText = text.substring(0, startPos) +  emoji +  text.substring(endPos, text.length);
  //      this.currentTextarea.value = newText;
  //      this.currentTextarea.setSelectionRange(startPos + emoji.length + 12, startPos + emoji.length + 12); // Berücksichtige die Nicht-Brechungsraumzeichen
  //      this.currentTextarea.focus();
  //    }



 insertEmoji(emoji: string) {
     if (!this.currentTextarea) {
       console.error('Textarea-Element nicht gefunden.');
       return;
     }
     const startPos = this.currentTextarea.selectionStart;
     const endPos = this.currentTextarea.selectionEnd;
     const text = this.currentTextarea.value;
     const newText = text.substring(0, startPos) + emoji + text.substring(endPos, text.length);
     this.currentTextarea.value = newText;
     const emojiPos = startPos + emoji.length;
     this.currentTextarea.setSelectionRange(emojiPos, emojiPos);
     this.currentTextarea.focus();
 }
  
}
