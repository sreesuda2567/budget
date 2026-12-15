import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MgtappsmprojectComponent } from './mgtappsmproject.component';

describe('MgtappsmprojectComponent', () => {
  let component: MgtappsmprojectComponent;
  let fixture: ComponentFixture<MgtappsmprojectComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [MgtappsmprojectComponent]
    });
    fixture = TestBed.createComponent(MgtappsmprojectComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
