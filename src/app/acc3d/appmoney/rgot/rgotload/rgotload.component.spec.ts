import { ComponentFixture, TestBed } from '@angular/core/testing';

import { RgotloadComponent } from './rgotload.component';

describe('RgotloadComponent', () => {
  let component: RgotloadComponent;
  let fixture: ComponentFixture<RgotloadComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [RgotloadComponent]
    });
    fixture = TestBed.createComponent(RgotloadComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
