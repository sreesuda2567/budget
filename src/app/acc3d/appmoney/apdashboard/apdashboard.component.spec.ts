import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ApdashboardComponent } from './apdashboard.component';

describe('ApdashboardComponent', () => {
  let component: ApdashboardComponent;
  let fixture: ComponentFixture<ApdashboardComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [ApdashboardComponent]
    });
    fixture = TestBed.createComponent(ApdashboardComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
