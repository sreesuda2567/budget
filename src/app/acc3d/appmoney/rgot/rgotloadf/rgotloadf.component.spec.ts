import { ComponentFixture, TestBed } from '@angular/core/testing';

import { RgotloadfComponent } from './rgotloadf.component';

describe('RgotloadfComponent', () => {
  let component: RgotloadfComponent;
  let fixture: ComponentFixture<RgotloadfComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [RgotloadfComponent]
    });
    fixture = TestBed.createComponent(RgotloadfComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
