import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Acc3dRoutingModule } from './acc3d-routing.module';
import { HomeComponent } from './home.component';

@NgModule({
  declarations: [HomeComponent],
  imports: [
    CommonModule,
    Acc3dRoutingModule
  ]
})
export class Acc3dModule { }
