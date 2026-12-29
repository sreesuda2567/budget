import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClientModule} from '@angular/common/http';
import { MgtrqbudgetRoutingModule } from './mgtrqbudget-routing.module';
import { AngularEditorModule } from '@kolkov/angular-editor';
import { AutocompleteLibModule} from 'angular-ng-autocomplete';
import { BsDatepickerModule } from 'ngx-bootstrap/datepicker';
import { NgxPaginationModule } from 'ngx-pagination';
import { Ng2SearchPipeModule } from 'src/app/shared/search-filter';
import { CKEditorModule } from '@ckeditor/ckeditor5-angular';
import { MgtmenuComponent } from './mgtmenu/mgtmenu.component';
import { MgtassetComponent } from './budget/mgtasset/mgtasset.component';
import { MgtbuildingComponent } from './budget/mgtbuilding/mgtbuilding.component';
import { MgtprojectComponent } from './budget/mgtproject/mgtproject.component';
import { MgtsignprojectComponent } from './budget/mgtsignproject/mgtsignproject.component';
import { MgtsmprojectComponent } from './submit/mgtsmproject/mgtsmproject.component';
import { MgtsmbuildingComponent } from './submit/mgtsmbuilding/mgtsmbuilding.component';
import { MgtsmassetComponent } from './submit/mgtsmasset/mgtsmasset.component';
import { MgtappassetComponent } from './approve/mgtappasset/mgtappasset.component';
import { MgtappbuildingComponent } from './approve/mgtappbuilding/mgtappbuilding.component';
import { MgtappsmprojectComponent } from './approve/mgtappsmproject/mgtappsmproject.component';
import { MgtmemoComponent } from './memo/mgtmemo/mgtmemo.component';



@NgModule({
  declarations: [
    MgtmenuComponent,
    MgtassetComponent,
    MgtbuildingComponent,
    MgtprojectComponent,
    MgtsignprojectComponent,
    MgtsmprojectComponent,
    MgtsmbuildingComponent,
    MgtsmassetComponent,
    MgtappassetComponent,
    MgtappbuildingComponent,
    MgtappsmprojectComponent,
    MgtmemoComponent
  ],
  imports: [
    CommonModule,
    FormsModule,
    HttpClientModule,
    MgtrqbudgetRoutingModule,
    AngularEditorModule,
    AutocompleteLibModule,
    BsDatepickerModule,
    NgxPaginationModule,
    Ng2SearchPipeModule,
    CKEditorModule
  ]
})
export class MgtrqbudgetModule { }
