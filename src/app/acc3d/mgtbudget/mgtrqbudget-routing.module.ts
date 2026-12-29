import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AuthGuard } from '../../_services/auth.guard';
import { MgtmenuComponent } from './mgtmenu/mgtmenu.component';
import { RegisassetComponent } from '../investment/register/regisasset/regisasset.component';
import { RegisisbuilingComponent } from '../investment/register/regisisbuiling/regisisbuiling.component';
import { RegisterprojectComponent } from '../investment/register/registerproject/registerproject.component';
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
const routes: Routes = [
    { path: '', component: MgtmenuComponent , children : [
    { path: 'regis_asset', component : RegisassetComponent , canActivate: [AuthGuard]},
    { path: 'regis_building', component : RegisisbuilingComponent , canActivate: [AuthGuard]},
    { path: 'regis_project', component : RegisterprojectComponent , canActivate: [AuthGuard]},  
    { path: 'mgtasset', component : MgtassetComponent , canActivate: [AuthGuard]}, 
    { path: 'mgtbuilding', component : MgtbuildingComponent , canActivate: [AuthGuard]},   
    { path: 'mgtproject', component : MgtprojectComponent , canActivate: [AuthGuard]},
    { path: 'signproject', component : MgtsignprojectComponent , canActivate: [AuthGuard]},
    { path: 'smproject', component : MgtsmprojectComponent , canActivate: [AuthGuard]},
    { path: 'smbuilding', component : MgtsmbuildingComponent , canActivate: [AuthGuard]},
    { path: 'smasset', component : MgtsmassetComponent , canActivate: [AuthGuard]},  
    { path: 'appasset', component : MgtappassetComponent , canActivate: [AuthGuard]}, 
    { path: 'appbuilding', component : MgtappbuildingComponent , canActivate: [AuthGuard]},   
    { path: 'appproject', component : MgtappsmprojectComponent , canActivate: [AuthGuard]},  
    { path: 'memo', component : MgtmemoComponent , canActivate: [AuthGuard]},
    { path: '**', redirectTo: '' }
  ]
},
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class MgtrqbudgetRoutingModule { }
