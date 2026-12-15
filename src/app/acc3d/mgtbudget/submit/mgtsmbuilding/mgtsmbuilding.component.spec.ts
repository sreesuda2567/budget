import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MgtsmbuildingComponent } from './mgtsmbuilding.component';

describe('MgtsmbuildingComponent', () => {
  let component: MgtsmbuildingComponent;
  let fixture: ComponentFixture<MgtsmbuildingComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [MgtsmbuildingComponent]
    });
    fixture = TestBed.createComponent(MgtsmbuildingComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
