import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MgtmenuComponent } from './mgtmenu.component';

describe('MgtmenuComponent', () => {
  let component: MgtmenuComponent;
  let fixture: ComponentFixture<MgtmenuComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [MgtmenuComponent]
    });
    fixture = TestBed.createComponent(MgtmenuComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
