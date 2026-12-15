import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MgtsignprojectComponent } from './mgtsignproject.component';

describe('MgtsignprojectComponent', () => {
  let component: MgtsignprojectComponent;
  let fixture: ComponentFixture<MgtsignprojectComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [MgtsignprojectComponent]
    });
    fixture = TestBed.createComponent(MgtsignprojectComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
