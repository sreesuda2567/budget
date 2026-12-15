import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MgtprojectComponent } from './mgtproject.component';

describe('MgtprojectComponent', () => {
  let component: MgtprojectComponent;
  let fixture: ComponentFixture<MgtprojectComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [MgtprojectComponent]
    });
    fixture = TestBed.createComponent(MgtprojectComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
