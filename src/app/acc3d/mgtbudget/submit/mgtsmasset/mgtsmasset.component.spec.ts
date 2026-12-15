import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MgtsmassetComponent } from './mgtsmasset.component';

describe('MgtsmassetComponent', () => {
  let component: MgtsmassetComponent;
  let fixture: ComponentFixture<MgtsmassetComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [MgtsmassetComponent]
    });
    fixture = TestBed.createComponent(MgtsmassetComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
