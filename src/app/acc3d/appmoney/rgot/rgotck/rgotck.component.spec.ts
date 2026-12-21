import { ComponentFixture, TestBed } from '@angular/core/testing';

import { RgotckComponent } from './rgotck.component';

describe('RgotckComponent', () => {
  let component: RgotckComponent;
  let fixture: ComponentFixture<RgotckComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [RgotckComponent]
    });
    fixture = TestBed.createComponent(RgotckComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
