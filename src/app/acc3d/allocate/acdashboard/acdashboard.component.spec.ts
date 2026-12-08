import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AcdashboardComponent } from './acdashboard.component';

describe('AcdashboardComponent', () => {
  let component: AcdashboardComponent;
  let fixture: ComponentFixture<AcdashboardComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [AcdashboardComponent]
    });
    fixture = TestBed.createComponent(AcdashboardComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
