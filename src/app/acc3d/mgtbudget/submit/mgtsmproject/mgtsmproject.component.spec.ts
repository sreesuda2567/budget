import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MgtsmprojectComponent } from './mgtsmproject.component';

describe('MgtsmprojectComponent', () => {
  let component: MgtsmprojectComponent;
  let fixture: ComponentFixture<MgtsmprojectComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [MgtsmprojectComponent]
    });
    fixture = TestBed.createComponent(MgtsmprojectComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
