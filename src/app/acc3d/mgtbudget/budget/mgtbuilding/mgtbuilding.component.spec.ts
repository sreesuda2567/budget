import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MgtbuildingComponent } from './mgtbuilding.component';

describe('MgtbuildingComponent', () => {
  let component: MgtbuildingComponent;
  let fixture: ComponentFixture<MgtbuildingComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [MgtbuildingComponent]
    });
    fixture = TestBed.createComponent(MgtbuildingComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
