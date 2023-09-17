import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DialogUserPtofileComponent } from './dialog-user-ptofile.component';

describe('DialogUserPtofileComponent', () => {
  let component: DialogUserPtofileComponent;
  let fixture: ComponentFixture<DialogUserPtofileComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [DialogUserPtofileComponent]
    });
    fixture = TestBed.createComponent(DialogUserPtofileComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
