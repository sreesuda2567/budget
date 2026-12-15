import { Component, OnInit, ElementRef, HostListener, ViewChild } from '@angular/core';
import { ApiPdoService } from '../../../../_services/api-pui.service';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { TokenStorageService } from '../../../../_services/token-storage.service';
import { first, map, startWith } from 'rxjs/operators';
import { ToastrService } from 'ngx-toastr';
import { Router, ActivatedRoute, ParamMap } from '@angular/router';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import Swal from 'sweetalert2';
import { AngularEditorConfig } from '@kolkov/angular-editor';
import { auto } from '@popperjs/core';

@Component({
  selector: 'app-approvefacasset',
  templateUrl: './approvefacasset.component.html',
  styleUrls: ['./approvefacasset.component.scss']
})
export class ApprovefacassetComponent implements OnInit {
  dataFac: any;
  dataIncome: any;
  dataCrpart: any;
  dataYear: any;
  datarstatus: any;
  rownum: any;
  datalist: any;
  searchTerm: any;
  loading: any;
  loadingapp: any;
  datalistapp: any;
  clickshow: any;
  datastatus: any
  dataAdd: any = {};
  url = "/acc3d/investment/passet/listasset.php";
  url1 = "/acc3d/investment/userpermission.php";
  page = 1;
  count = 0;
  number = 0;
  tableSize = 20;
  tableSizes = [10, 20, 30, 50];
  sortColumn: string = '';
  sortDirection: 'asc' | 'desc' = 'asc';
  filteredList: any[] = [];
  datalistregister:any;
  previewPdfUrl: string = '';
  safePdfUrl: SafeResourceUrl = '';
  constructor(
    private tokenStorage: TokenStorageService,
    private apiService: ApiPdoService,
    private toastr: ToastrService,
    private route: ActivatedRoute,
    private router: Router,
    private eRef: ElementRef,
    private formBuilder: FormBuilder,
    private sanitizer: DomSanitizer
  ) { }

  ngOnInit(): void {
    document.getElementById("ModalClose")?.click();
    this.fetchdata();
    this.dataAdd.CITIZEN_ID = this.tokenStorage.getUser().citizen;
  }
  fetchdata() {
    var varP = {
      "opt": "viewp",
      "citizen": this.tokenStorage.getUser().citizen
    }
    //ดึงรายการคณะตามสิทธิ์
    this.apiService.getdata(varP, this.url1)
      .pipe(first())
      .subscribe((data: any) => {
        this.datarstatus = data;
        this.dataAdd.PRIVILEGE_RSTATUS = data[0].PRIVILEGE_RSTATUS;
        // console.log(data);
        var varN = {
          "opt": "viewfacasset",
          "citizen": this.tokenStorage.getUser().citizen,
          "PRIVILEGERSTATUS": data[0].PRIVILEGE_RSTATUS
        }
        this.apiService
          .getdata(varN, this.url1)
          .pipe(first())
          .subscribe((datafac: any) => {
            this.dataFac = datafac;
            // console.log(data[0].FACULTY_CODE);
            this.dataAdd.FACULTY_CODE = datafac[0].FACULTY_CODE;
            this.fetchdatalistapp();
          });
      });
    //รายการปี
    var Tabley = {
      "opt": "viewyear"
    }
    this.apiService
      .getdata(Tabley, this.url1)
      .pipe(first())
      .subscribe((data: any) => {
        this.dataYear = data;
        this.dataAdd.PRYEARASSET_CODE = '';//data[0].PLYEARBUDGET_CODE;   
        //this.fetchdatalistapp();
      });
    //สถานะ
    var Tabletar = {
      "opt": "viewstatusfac"
    }
    this.apiService
      .getdata(Tabletar, this.url1)
      .pipe(first())
      .subscribe((data: any) => {
        this.datastatus = data;
        this.dataAdd.PRSTATUS_CODE = data[1].PRSTATUS_CODE;
      });
  }
  //  ฟังก์ขันสำหรับการดึงข้อมูล
  fetchdatalistapp() {
    this.dataAdd.opt = "readAllapp";
    this.loading = true;
    this.datalistapp = null;
    this.filteredList = [];
    // console.log(1);
    this.apiService
      .getdata(this.dataAdd, this.url)
      .pipe(first())
      .subscribe((data: any) => {
        if (data.status == 1) {
          this.datalistapp = data.data;
          this.loading = null;
          this.rownum = true;
          for (let i = 0; i < this.datalistapp.length; i++) {
            this.dataAdd.PRASSET_CODEA[i] = this.datalistapp[i].PRASSET_CODE;

          }
          this.page = 1;
          this.updateFilteredList();
        } else {
          this.datalistapp = data.data;
          this.loading = null;
          this.rownum = null;
          this.page = 1;
          this.updateFilteredList();
          this.toastr.warning("แจ้งเตือน:ไม่มีข้อมูล");
        }
      });
  }
  showapp(code: any, name: any, mail: any) {
    this.clickshow = true;
    this.dataAdd.PRASSET_CODE = code;
    this.dataAdd.USERNAME_CISCO = mail;
    this.dataAdd.htmlStringd = name;
    this.dataAdd.PRASSETFAC_NOTE = '';
  }
  insertappfac() {
    this.dataAdd.opt = "approvefac";
    this.loadingapp = true;
    this.apiService
      .getupdate(this.dataAdd, this.url)
      .pipe(first())
      .subscribe((data: any) => {
        //console.log(data.status);       
        if (data.status == 1) {
          this.clickshow = null;
          this.fetchdatalistapp();
          //this.fetchdatalist();
          this.loadingapp = null;
          this.toastr.success("แจ้งเตือน:อนุมัติข้อมูลเรียบร้อยแล้ว");
          document.getElementById("ModalClose")?.click();
        }
      });
  }
  fetchclose() {
    this.clickshow = null;
  }
  returnedit(id: any, name: any) {
    
    this.dataAdd.opt = "returnedit";
    this.dataAdd.htmlStringd = name;
    this.dataAdd.id = id;
    Swal.fire({
      
      title: 'ต้องการส่งคืนข้อมูล?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'ตกลง',
      cancelButtonText: 'ยกเลิก',
    }).then((result) => {
      if (result.value) {
        this.loading = true;  
        this.apiService
          .getdata(this.dataAdd, this.url)
          .pipe(first())
          .subscribe((data: any) => {
            if (data.status == 1) {
              this.loading = null;  
              Swal.fire('ส่งคืนข้อมูล!', 'ส่งคืนข้อมูลเรียบร้อยแล้ว', 'success');
              this.fetchdatalistapp();
            }
          });
      } else if (result.dismiss === Swal.DismissReason.cancel) {
        Swal.fire('ยกเลิก', 'ยกเลิกการส่งคืนข้อมูล', 'error');
      }
    });
  }
  
  // ฟังก์ชัน การแสดงข้อมูลตามต้องการ
  onTableDataChange(event: any) {
    this.page = event;
  }

  onTableSizeChange(sizeOrEvent: any): void {
    const value = typeof sizeOrEvent === 'object' ? sizeOrEvent?.target?.value : sizeOrEvent;
    const parsed = Number(value);
    this.tableSize = parsed > 0 ? parsed : 20;
    this.page = 1;
  }

  onSearchChange(): void {
    this.page = 1;
    this.updateFilteredList();
  }

  clearSearch(): void {
    this.searchTerm = '';
    this.page = 1;
    this.updateFilteredList();
  }

  sortBy(column: string): void {
    if (this.sortColumn === column) {
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortColumn = column;
      this.sortDirection = 'asc';
    }
    this.page = 1;
    this.updateFilteredList();
  }

  getSortIcon(column: string): string {
    if (this.sortColumn !== column) {
      return 'fa-sort sort-icon-idle';
    }
    return this.sortDirection === 'asc'
      ? 'fa-sort-up sort-icon-active'
      : 'fa-sort-down sort-icon-active';
  }

  updateFilteredList(): void {
    let rows = Array.isArray(this.datalistapp) ? [...this.datalistapp] : [];
    const term = (this.searchTerm ?? '').toString().trim().toLowerCase();

    if (term) {
      rows = rows.filter((row: any) => {
        if (!row || typeof row !== 'object') {
          return false;
        }
        return Object.values(row).some(
          (val: any) => val !== null && val !== undefined && String(val).toLowerCase().includes(term)
        );
      });
    }

    if (this.sortColumn) {
      const dir = this.sortDirection === 'asc' ? 1 : -1;
      const col = this.sortColumn;
      rows.sort((a: any, b: any) => {
        if (col === 'TOTAL_MONEY') {
          const na = (parseFloat(String(a?.PRASSET_MONEY ?? '0').replace(/,/g, '')) || 0)
            * (parseFloat(String(a?.PRASSET_NUMBER ?? '0').replace(/,/g, '')) || 0);
          const nb = (parseFloat(String(b?.PRASSET_MONEY ?? '0').replace(/,/g, '')) || 0)
            * (parseFloat(String(b?.PRASSET_NUMBER ?? '0').replace(/,/g, '')) || 0);
          return (na - nb) * dir;
        }
        const sa = (a?.[col] ?? '').toString().trim();
        const sb = (b?.[col] ?? '').toString().trim();
        return sa.localeCompare(sb, 'th', { numeric: true, sensitivity: 'base' }) * dir;
      });
    }

    this.filteredList = rows;
  }

  get filteredTotal(): number {
    return this.filteredList.length;
  }

  get displayStart(): number {
    return this.filteredTotal === 0 ? 0 : (this.page - 1) * this.tableSize + 1;
  }

  get displayEnd(): number {
    return Math.min(this.page * this.tableSize, this.filteredTotal);
  }
  fixedEncode(str: any) {
    return encodeURIComponent(str).replace(/[!'()*]/g, function (c) {
      return '%' + c.charCodeAt(0).toString(16).toUpperCase();
    });
  }
 previewPdf(url: string) {
    this.previewPdfUrl = url;
    this.safePdfUrl = this.sanitizer.bypassSecurityTrustResourceUrl(url + '#navpanes=0');
  }
  closePdfPreview() {
    this.previewPdfUrl = '';
    this.safePdfUrl = '';
  }
}
