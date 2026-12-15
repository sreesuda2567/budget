import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MgtassetComponent } from './mgtasset.component';

describe('MgtassetComponent', () => {
  let component: MgtassetComponent;
  let fixture: ComponentFixture<MgtassetComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [MgtassetComponent]
    });
    fixture = TestBed.createComponent(MgtassetComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
