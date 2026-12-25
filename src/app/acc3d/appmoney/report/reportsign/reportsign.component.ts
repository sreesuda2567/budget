import { Component, OnInit, ElementRef, HostListener, ChangeDetectorRef } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { ApiPdoService } from '../../../../_services/api-pui.service';
import { TokenStorageService } from '../../../../_services/token-storage.service';
import { PDFDocument } from 'pdf-lib';
import { first, map, startWith } from 'rxjs/operators';
import { ToastrService } from 'ngx-toastr';
import { Router, ActivatedRoute, ParamMap } from '@angular/router';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { UploadfileserviceService } from '../../../../acc3d/_services/uploadfileservice.service';
import { BsLocaleService } from 'ngx-bootstrap/datepicker';
import { listLocales } from 'ngx-bootstrap/chronos';
import { defineLocale } from 'ngx-bootstrap/chronos';
import { thBeLocale } from 'ngx-bootstrap/locale';
import { ModalController } from '@ionic/angular';
import { PdfAnnotatorModalComponent } from 'src/app/shared/pdf-annotator/public-api';

defineLocale('th', thBeLocale);

@Component({
  selector: 'app-reportsign',
  templateUrl: './reportsign.component.html',
  styleUrls: ['./reportsign.component.scss']
})
export class ReportsignComponent implements OnInit {
  datalist: any;
  loading: any;
  rownum: any;
  file: any;
  dataFac: any;
  dataYear: any;
  datarstatus: any;
  dataName: any;
  dataNameb: any;
  url = "/acc3d/appmoney/report/reportsign.php";
  url1 = "/acc3d/appmoney/userpermission.php";
  dataProvince: any;
  rowpbi: any;
  rowpbu: any;
  rownum1: any;
  dataAdd: any = {check: [], FNANNALS_CODE: []};
  locale = 'th-be';
  locales = listLocales();
  datalistapp: any;
  datalistdetail: any;
  loadingdetail: any;
  searchTerm: any = '';
  activeTab: '0' | '1' = '0';
  page = 1;
  tableSize = 20;
  tableSizes = [20, 30, 40, 100, 200];
  sortColumn: string = '';
  sortDirection: 'asc' | 'desc' = 'asc';
  filteredList: any[] = [];
  previewPdfUrl: string = '';
  safePdfUrl: SafeResourceUrl = '';

  get currentTotal(): number {
    return this.filteredList.length;
  }

  get displayStart(): number {
    return this.currentTotal === 0 ? 0 : (this.page - 1) * this.tableSize + 1;
  }

  get displayEnd(): number {
    return Math.min(this.page * this.tableSize, this.currentTotal);
  }
  constructor(
    private tokenStorage: TokenStorageService,
    private apiService: ApiPdoService,
    private toastr: ToastrService,
    private route: ActivatedRoute,
    private router: Router,
    private eRef: ElementRef,
    private formBuilder: FormBuilder,
    private Uploadfiles: UploadfileserviceService,
    private localeService: BsLocaleService,
    private modalCtrl: ModalController,
    private sanitizer: DomSanitizer,
    private cdr: ChangeDetectorRef
  ) { 
    
  }

  ngOnInit(): void {
    this.dataAdd.citizen = this.tokenStorage.getUser().citizen;
    this.fetchdata();
  }
    fetchdata() {
    var varN = {
      "opt": "viewufac",
      "citizen": this.tokenStorage.getUser().citizen
    }
    this.apiService
      .getdata(varN, this.url1)
      .pipe(first())
      .subscribe((data: any) => {
        this.dataAdd.FACULTY_CODE = data[0].FACULTY_CODE;
        //รายการปี
        var Tabley = {
          "opt": "viewyear"
        }
        this.apiService
          .getdata(Tabley, this.url1)
          .pipe(first())
          .subscribe((datay: any) => {
            this.dataYear = datay;
            this.dataAdd.PLYEARBUDGET_CODE = datay[0].PLYEARBUDGET_CODE;
            this.fetchdatalist('0');
          });
        
      });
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
        this.fetchdataFac();


      });

  }

 fetchdataFac() {
    this.dataFac = null;
    this.dataAdd.opt = "viewfacreport";
    this.apiService
      .getdata(this.dataAdd, this.url1)
      .pipe(first())
      .subscribe((data: any) => {
        this.dataFac = data;
        this.dataAdd.FACULTY_CODE = data[0].FACULTY_CODE;
      });
  }
fetchdatalist(status: any) {
    this.activeTab = status === '1' ? '1' : '0';
    this.page = 1;
    this.filteredList = [];
    this.dataAdd.FNANNALSMAPR_RSTATUS=status;
    this.datalist = null;
    this.datalistapp = null;
    this.loading = true;
    this.dataAdd.FNANNALS_CODE = [];
    this.dataAdd.check = [];
    this.dataAdd.opt = "readAll";
    this.rownum = null;
    this.apiService.getdata(this.dataAdd, this.url)
      .pipe(first())
      .subscribe((data: any) => {
        if (data.status == 1) {
          this.datalist = data.data;
          this.loading = null;
          this.rownum = 'true';
          this.updateFilteredLists();
           for (let i = 0; i < this.datalist.length; i++) {
            this.dataAdd.FNANNALS_CODE[i] = this.datalist[i].FNANNALS_CODE;
            this.dataAdd.check[i] = false;
          }
          // Count pages for PDFs
          if (this.datalist && this.datalist.length > 0) {
            this.datalist.forEach((p: any) => {
              if (p.REPORT_LINK) this.countPdfPages(p.REPORT_LINK, p, 'REPORT_LINK_pages');
            });
          }
        } else {
          this.datalist = data.data;
          this.loading = null;
          this.rownum = null;
          this.updateFilteredLists();
          this.toastr.warning("แจ้งเตือน:ไม่มีข้อมูล");
        }
      });
  }
  fetchdatalistapp() {
    // console.log(1);
    this.loading = true;
    this.datalist = null;
    this.datalistapp = null;
    if (this.dataAdd.DATENOWS != '') {
      this.applyLocale('thBeLocale');
      this.dataAdd.DATENOWS1 = this.datenow(this.dataAdd.DATENOWS);
      this.dataAdd.DATENOWT2 = this.datenow(this.dataAdd.DATENOWT);
    } else {
      this.dataAdd.DATENOWS1 = '';
      this.dataAdd.DATENOWT2 = '';
      //console.log(this.dataAdd.DATENOWS);  
    }
    this.loading = true;
    this.rownum = null;
    this.rownum1 = null;
    this.dataAdd.opt = "readapp";
    this.apiService
      .getdata(this.dataAdd, this.url)
      .pipe(first())
      .subscribe((data: any) => {
        if (data.status == '1') {
          this.datalistapp = data.data;
          this.loading = null;
          this.rownum1 = 1;
        } else {
          this.rownum1 = null;
          this.loading = null;
          this.datalistapp = data.data;
          this.toastr.warning("แจ้งเตือน:ไม่มีข้อมูล");
        }
      });
  }
  datenow(datenow: any) {
    const yyyy = datenow.getFullYear();
    let mm = datenow.getMonth() + 1; // Months start at 0!
    let dd = datenow.getDate();
    return yyyy + '-' + mm + '-' + dd;
  }
  applyLocale(pop: any) {
    this.localeService.use(this.locale);
  }
  showinput() {
    this.rowpbi = 1;
    this.rowpbu = '';
  }
  setshowbti() {
    this.dataAdd.EBOOKREQ_FILE = '';
  }
  // ฟังก์ขันสำหรับการนำข้อมูลมาแสดงเพื่อแก้ไข
  editdata(id: any,status: any) {
    this.setshowbti();
    this.dataAdd.FNANNALSMAPR_CODE = id;
    if(status=='7'){
    this.dataAdd.FNANNALSMAPR_RSTATUS = '8';
    this.dataAdd.FNANNALSSTATUS_CODE = '59';
     }
    if(status=='8'){
    this.dataAdd.FNANNALSMAPR_RSTATUS = '9';
    this.dataAdd.FNANNALSSTATUS_CODE = '60';
     }  
    this.rowpbi = true;
  }

  onChangepdf(event: any) {
    this.file = event.target.files[0];
  }

  // ฟังก์ขันสำหรับการเพิ่มข้อมูล
  insertdata() {
    if (this.dataAdd.EBOOKREQ_FILE == '') {
      if (this.dataAdd.EBOOKREQ_FILE == '') {
        this.toastr.warning("แจ้งเตือน:กรุณาแนบไฟล์");
      }

    } else {
      this.dataAdd.opt = "update";
      this.apiService
        .getupdate(this.dataAdd, this.url)
        .pipe(first())
        .subscribe((data: any) => {
          //console.log(data.status);   uploadbook    
          if (data.status == 1) {
            this.Uploadfiles.uploadcheck(this.file, this.dataAdd.FACULTY_CODE, this.dataAdd.PLYEARBUDGET_CODE, this.dataAdd.FNANNALSMAPR_CODE, this.dataAdd.citizen,this.dataAdd.FNANNALSSTATUS_CODE)
              .subscribe((event: any) => {
                // 
                if (event.type == 4) {
                }
              }
              );
            this.fetchdatalist('0');
            this.toastr.success("แจ้งเตือน:เพิ่มข้อมูลเรียบร้อยแล้ว");
            document.getElementById("ModalClose")?.click();
          } else {
            this.toastr.warning("แจ้งเตือน:ไม่สามารถเพิ่มข้อมูลได้");
          }
        });


    }
  }
    // ฟังก์ขันสำหรับการนำข้อมูลมาแสดงเพื่อแก้ไข
  editdatashow(id: any) {
   this.dataAdd.FNANNALSMAPR_CODE = id;
   this.fetchdataload();
  }
   fetchdataload() {
    this.datalistdetail=null;
    this.dataAdd.opt = "viewannal";
    this.apiService
      .getdata(this.dataAdd, this.url)
      .pipe(first())
      .subscribe((data: any) => {
        if (data.status == '1') {
          this.datalistdetail = data.data;
          // Count pages for PDFs
          if (this.datalistdetail && this.datalistdetail.length > 0) {
            this.datalistdetail.forEach((p: any) => {
              if (p.CONTRACT_LINK) this.countPdfPages(p.CONTRACT_LINK, p, 'CONTRACT_LINK_pages');
              if (p.clearcheck) this.countPdfPages(p.clearcheck, p, 'clearcheck_pages');
            });
          }
        }
      });
  }
  onFilterChange() {
    this.fetchdatalist(this.activeTab);
  }
  onTableDataChange(event: any) {
    this.page = event;
  }
  onTableSizeChange(event: any): void {
    this.tableSize = Number(event.target.value);
    this.page = 1;
  }
  onSearchChange() {
    this.page = 1;
    this.updateFilteredLists();
  }
  clearSearch() {
    this.searchTerm = '';
    this.page = 1;
    this.updateFilteredLists();
  }
  sortBy(column: string) {
    if (this.sortColumn === column) {
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortColumn = column;
      this.sortDirection = 'asc';
    }
    this.page = 1;
    this.updateFilteredLists();
  }
  getSortIcon(column: string): string {
    if (this.sortColumn !== column) {
      return 'fa-solid fa-sort sort-icon-idle';
    }
    return this.sortDirection === 'asc'
      ? 'fa-solid fa-sort-up sort-icon-active'
      : 'fa-solid fa-sort-down sort-icon-active';
  }
  updateFilteredLists() {
    this.filteredList = this.filterAndSort(Array.isArray(this.datalist) ? this.datalist : []);
  }
  private filterAndSort(items: any[]): any[] {
    const term = (this.searchTerm || '').toString().trim().toLowerCase();
    let result = term
      ? items.filter((item) => {
          const fields = [
            item.FNANNALSMAPR_DATE,
            item.FNANNALSMAPR_NAME,
            item.FNANNALSM_TNAME,
          ];
          return fields.some((f) => (f !== null && f !== undefined ? String(f).toLowerCase().includes(term) : false));
        })
      : [...items];

    if (this.sortColumn) {
      const col = this.sortColumn;
      const dir = this.sortDirection === 'asc' ? 1 : -1;
      result.sort((a, b) => {
        let cmp = 0;
        if (col === 'FNANNALSMAPR_DATE') {
          const da = this.parseThaiDate(a[col]);
          const db = this.parseThaiDate(b[col]);
          if (da > 0 || db > 0) {
            cmp = da - db;
          } else {
            cmp = (a[col] ?? '').toString().localeCompare((b[col] ?? '').toString(), 'th');
          }
        } else {
          const sa = (a[col] ?? '').toString();
          const sb = (b[col] ?? '').toString();
          cmp = sa.localeCompare(sb, 'th');
        }
        return cmp * dir;
      });
    }
    return result;
  }
  private parseThaiDate(val: any): number {
    if (!val) return 0;
    const firstPart = String(val).split('-')[0].trim();
    const parts = firstPart.split('/');
    if (parts.length === 3) {
      const d = parseInt(parts[0], 10) || 0;
      const m = parseInt(parts[1], 10) || 0;
      const y = parseInt(parts[2], 10) || 0;
      return y * 10000 + m * 100 + d;
    }
    return 0;
  }
    exportpdf(link: any) {
    let url = link;
    window.open(url, '_blank');
  }
  previewPdf(url: string) {
    this.previewPdfUrl = url;
    this.safePdfUrl = this.sanitizer.bypassSecurityTrustResourceUrl(url + '#navpanes=0');
  }
  closePdfPreview() {
    this.previewPdfUrl = '';
    this.safePdfUrl = '';
  }
    checkall() {
    if (this.dataAdd.checkall == true) {
      for (let i = 0; i < this.datalist.length; i++) {
        this.dataAdd.check[i] = false;
      }
    } else {
      for (let i = 0; i < this.datalist.length; i++) {
        this.dataAdd.check[i] = true;
      }
    }
  }

  async openPdfAnnotator(p: any) {
    const cacheBuster = new Date().getTime();
    const reportLink = p.REPORT_LINK + (p.REPORT_LINK.includes('?') ? '&' : '?') + 't=' + cacheBuster;
    const user = this.tokenStorage.getUser();

    const modal = await this.modalCtrl.create({
      component: PdfAnnotatorModalComponent,
      componentProps: {
        pdfUrl: reportLink,
        userId: user.citizen,
        userName: user.fullname || user.username
      },
      cssClass: 'pdf-modal-right-side'
    });
    await modal.present();

    const { data } = await modal.onDidDismiss();
    if (data && data.saved && data.blob) {
      // Create a File object from the blob
      const file = new File([data.blob], 'signed_document.pdf', { type: 'application/pdf' });
      
      // Determine new status and status code
      let newStatus = p.FNANNALSMAPR_RSTATUS;
      let statusCode = '0'; // default
      if (p.FNANNALSMAPR_RSTATUS == '7') {
        newStatus = '8';
        statusCode = '59';
      } else if (p.FNANNALSMAPR_RSTATUS == '8') {
        newStatus = '9';
        statusCode = '60';
      }

      // Update Database Status
      this.dataAdd.FNANNALSMAPR_CODE = p.FNANNALSMAPR_CODE;
      this.dataAdd.FNANNALSMAPR_RSTATUS = newStatus;
      this.dataAdd.FNANNALSSTATUS_CODE = statusCode;
      this.dataAdd.opt = "update";

      this.apiService.getupdate(this.dataAdd, this.url).pipe(first()).subscribe((res: any) => {
        if (res.status == 1) {
          // Upload the signed PDF file
          this.Uploadfiles.uploadcheck(file, this.dataAdd.FACULTY_CODE, this.dataAdd.PLYEARBUDGET_CODE, p.FNANNALSMAPR_CODE, user.citizen, statusCode)
            .subscribe((event: any) => {
              if (event.type == 4) { // HttpEventType.Response
                 this.toastr.success("แจ้งเตือน: อัปเดตข้อมูลเรียบร้อยแล้ว");
                 this.fetchdatalist('0');
              }
            });
        } else {
          this.toastr.warning("แจ้งเตือน: ไม่สามารถอัปเดตข้อมูลได้");
        }
      });
    }
  }

  async countPdfPages(url: string, item: any, propertyName: string) {
    if (!url) return;
    try {
      if (item[propertyName]) return;
      const response = await fetch(url);
      const pdfBytes = await response.arrayBuffer();
      const pdfDoc = await PDFDocument.load(pdfBytes, { ignoreEncryption: true });
      item[propertyName] = pdfDoc.getPageCount();
      this.cdr.detectChanges();
    } catch (error) {
      console.error('Error counting PDF pages for URL:', url, error);
    }
  }
}
