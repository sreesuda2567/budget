import { ComponentFixture, TestBed } from '@angular/core/testing';

import { RqdashboardComponent } from './rqdashboard.component';

describe('RqdashboardComponent', () => {
  let component: RqdashboardComponent;
  let fixture: ComponentFixture<RqdashboardComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [RqdashboardComponent]
    });
    fixture = TestBed.createComponent(RqdashboardComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
