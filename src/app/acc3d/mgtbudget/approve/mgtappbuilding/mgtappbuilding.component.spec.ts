import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MgtappbuildingComponent } from './mgtappbuilding.component';

describe('MgtappbuildingComponent', () => {
  let component: MgtappbuildingComponent;
  let fixture: ComponentFixture<MgtappbuildingComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [MgtappbuildingComponent]
    });
    fixture = TestBed.createComponent(MgtappbuildingComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
