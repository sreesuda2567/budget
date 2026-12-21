import { ComponentFixture, TestBed } from '@angular/core/testing';

import { RgotappComponent } from './rgotapp.component';

describe('RgotappComponent', () => {
  let component: RgotappComponent;
  let fixture: ComponentFixture<RgotappComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [RgotappComponent]
    });
    fixture = TestBed.createComponent(RgotappComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
