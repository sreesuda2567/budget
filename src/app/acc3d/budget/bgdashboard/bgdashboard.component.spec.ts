import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BgdashboardComponent } from './bgdashboard.component';

describe('BgdashboardComponent', () => {
  let component: BgdashboardComponent;
  let fixture: ComponentFixture<BgdashboardComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [BgdashboardComponent]
    });
    fixture = TestBed.createComponent(BgdashboardComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
