import { Component, ElementRef, HostListener, OnInit } from '@angular/core';
import { TokenStorageService } from '../../../_services/token-storage.service';
import { ApiPdoService } from '../../../_services/api-pdo.service';
import { first, map, startWith } from 'rxjs/operators';

@Component({
  selector: 'app-mgtmenu',
  templateUrl: './mgtmenu.component.html',
  styleUrls: ['./mgtmenu.component.scss']
})
export class MgtmenuComponent implements OnInit {
  datastatus:any;
  datastatusf:any;
  datastatusd:any;
  isMobileNavOpen = false;
  openDropdown: 'regis' | 'budget' | 'submit' | 'memo' | 'approve' | null = null;
  openSubmenu: 'asset' | 'building' | 'project' | 'memo_asset' | 'memo_building' | 'memo_project' | null = null;
  constructor(
    private tokenStorage: TokenStorageService,
    private apiService: ApiPdoService,
    private elRef: ElementRef,
  ) { }

  ngOnInit(): void {
    this.fetchdata();
  }
 fetchdata(){
    //เช็คสิทธิ
    this.datastatus=null;
    this.datastatusf=null;
    this.datastatusd=null;
   // let param = {'citizen':this.user.citizen};
    this.apiService.getdata('/acc3d/rqbudget/status_menu.php','readmenu','','',this.tokenStorage.getUser().citizen)
    .pipe(first())
    .subscribe((data: any) => {
        this.datastatus=data.datastatus;
        this.datastatusf=data.datastatusf;
        this.datastatusd=data.datastatusd;
       //console.log(data);
   });

  /*this.apiService.getdata(this.url,'counterps','','',this.tokenStorage.getUser().citizen)
    .pipe(first())
    .subscribe((data: any) => {
    
  });*/
  }

  toggleMobileNav(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.isMobileNavOpen = !this.isMobileNavOpen;
    if (!this.isMobileNavOpen) {
      this.openDropdown = null;
      this.openSubmenu = null;
    }
  }

  toggleDropdown(name: 'regis' | 'budget' | 'submit' | 'memo' | 'approve', event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.openDropdown = this.openDropdown === name ? null : name;
    this.openSubmenu = null;
  }

  toggleSubmenu(name: 'asset' | 'building' | 'project' | 'memo_asset' | 'memo_building' | 'memo_project', event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.openSubmenu = this.openSubmenu === name ? null : name;
  }

  closeAllMenus(): void {
    this.openDropdown = null;
    this.openSubmenu = null;
    this.isMobileNavOpen = false;
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event): void {
    if (!this.elRef.nativeElement.contains(event.target)) {
      this.closeAllMenus();
    }
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.closeAllMenus();
  }

  setProjectType(type: any): void {
    sessionStorage.setItem('PRPLPROJECT_TYPE', type.toString());
    this.closeAllMenus();
  }
}
