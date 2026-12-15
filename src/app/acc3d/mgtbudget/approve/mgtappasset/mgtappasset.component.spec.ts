import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MgtappassetComponent } from './mgtappasset.component';

describe('MgtappassetComponent', () => {
  let component: MgtappassetComponent;
  let fixture: ComponentFixture<MgtappassetComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [MgtappassetComponent]
    });
    fixture = TestBed.createComponent(MgtappassetComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
