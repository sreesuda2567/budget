import { Component, OnInit, ElementRef, HostListener, ViewChild, ChangeDetectorRef } from '@angular/core';
import { ApiPdoService } from '../../../../_services/api-pui.service';
import { TokenStorageService } from '../../../../_services/token-storage.service';
import { PDFDocument } from 'pdf-lib';
import { first, map, startWith } from 'rxjs/operators';
import { ToastrService } from 'ngx-toastr';
import { Router, ActivatedRoute, ParamMap } from '@angular/router';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import Swal from 'sweetalert2';
import { UploadfileserviceService } from '../../../../acc3d/_services/uploadfileservice.service';
import { defineLocale } from 'ngx-bootstrap/chronos';
import { thLocale } from 'ngx-bootstrap/locale'; // ✅ เปลี่ยนเป็น path ที่ถูกต้อง
import { BsLocaleService } from 'ngx-bootstrap/datepicker';
import { ModalController } from '@ionic/angular';
import { PdfAnnotatorModalComponent } from 'src/app/shared/pdf-annotator/public-api';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';

defineLocale('th', thLocale); // โหลด locale ภาษาไทย

@Component({
  selector: 'app-annalsend',
  templateUrl: './annalsend.component.html',
  styleUrls: ['./annalsend.component.scss']
})
export class AnnalsendComponent implements OnInit {
title = 'angular-app';
  fileName = 'report.xlsx';
  userList = [{}]

  dataYear: any;
  dataCam: any;
  dataFac: any;
  datalist: any;
  datalistdetail: any;
  loading: any;
  loadingdetail: any;
  dataAdd: any = { check: [], FNANNALSMAP_CODE: [] };
  searchTerm: any = '';
  show: any;
  dataPro: any;
  datarstatus: any;
  dataStafftype: any;
  numrow: any;
  rownum: any;
  dataNameb: any;
  dataSeq: any;
  url = "/acc3d/appmoney/annal/annalsend.php";
  url1 = "/acc3d/appmoney/userpermission.php";
  page = 1;
  count = 0;
  number = 0;
  tableSize = 20;
  tableSizes = [20, 30, 40, 100, 200];
  sortColumn: string = '';
  sortDirection: 'asc' | 'desc' = 'asc';
  filteredList: any[] = [];
  pdfUrlToView: SafeResourceUrl | null = null;
  rowpbi: any;
  rowpbu: any;
  file: any;
  dataEdoc: any;
  datachief: any;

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

  ) { }

  ngOnInit(): void {
        this.localeService.use('th');
    this.dataAdd.citizen = this.tokenStorage.getUser().citizen;
    this.fetchdata();
    this.dataAdd.DATENOWT = new Date();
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
            this.fetchdatalist();
          });
        this.fetchdatareport();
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

  fetchdatareport() {
    this.dataNameb = null;
    var varN1 = {
      "opt": "viewnamereport",
      "citizen": this.tokenStorage.getUser().citizen,
      "FACULTY_CODE": this.dataAdd.FACULTY_CODE
    }
    this.apiService
      .getdata(varN1, this.url1)
      .pipe(first())
      .subscribe((data: any) => {
        this.dataNameb = data;
       // this.dataAdd.CITIZEN_IDA = data[0].CITIZEN_ID;
       // this.dataAdd.CITIZEN_IDB = data[1].CITIZEN_ID;

      });
  }
  showinput() {
    this.rowpbi = 1;
    this.rowpbu = '';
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
  onChangepdf(event: any) {
    this.file = event.target.files[0];
  }

  fetchdataload() {
    this.datalistdetail = null;
    this.dataAdd.FNANNALSMAP_CODE = [];
    this.dataAdd.check = [];
    this.dataAdd.opt = "viewannal";
    this.apiService
      .getdata(this.dataAdd, this.url)
      .pipe(first())
      .subscribe((data: any) => {
        if (data.status == '1') {
          this.datalistdetail = data.data;
          for (let i = 0; i < this.datalistdetail.length; i++) {
            this.dataAdd.FNANNALSMAP_CODE[i] = this.datalistdetail[i].FNANNALSMAP_CODE;
            if (this.datalistdetail[i].FNANNALSMAPRDT_CODE == '') {
              this.dataAdd.check[i] = false;
            }
            if (this.datalistdetail[i].FNANNALSMAPRDT_CODE != '') {
              this.dataAdd.check[i] = true;
            }
          }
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
  fetchdataloadshow() {

    this.dataAdd.opt = "viewannalshow";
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
   fetchdataloadshows(id: any) {
    this.pdfUrlToView = null;
    this.dataAdd.FNANNALSMAP_CODE = id;
    this.dataAdd.opt = "viewshow";
    this.apiService
      .getdata(this.dataAdd, this.url)
      .pipe(first())
      .subscribe((data: any) => {
        if (data.status == '1') {
          this.dataSeq = data.data;
        }
      });
  }
  datenow(datenow: any) {
    const yyyy = datenow.getFullYear();
    let mm = datenow.getMonth() + 1; // Months start at 0!
    let dd = datenow.getDate();
    return yyyy + '-' + mm + '-' + dd;
  }
  fetchdatalist() {
    this.page = 1;
    this.filteredList = [];
    this.loading = true;
    this.datalist = null;
    this.dataAdd.opt = "readAll";
    this.apiService
      .getdata(this.dataAdd, this.url)
      .pipe(first())
      .subscribe((data: any) => {
        if (data.status == '1') {
          this.datalist = data.data;
          this.dataAdd.CAMPUS_NAME = data.CAMPUS_NAME;
          this.dataAdd.PLINCOME_NAME = data.PLINCOME_NAME;
          this.loading = null;
          this.rownum = 1;
          this.updateFilteredLists();
          // Count pages for PDFs
          if (this.datalist && this.datalist.length > 0) {
            this.datalist.forEach((p: any) => {
              if (p.linkreport) this.countPdfPages(p.linkreport, p, 'linkreport_pages');
              if (p.REPORT_LINK) this.countPdfPages(p.REPORT_LINK, p, 'REPORT_LINK_pages');
            });
          }

        } else {
          this.rownum = null;
          this.loading = null;
          this.datalist = data.data;
          this.updateFilteredLists();
          this.toastr.warning("แจ้งเตือน:ไม่มีข้อมูล");
        }
      });
  }
  fetchdatadetail(CODE: any, name: any) {
    this.dataAdd.MCITIZEN_ID = CODE;
    this.dataAdd.FEREIM_NAME = name;
    this.dataAdd.opt = 'reportdetail';
    this.datalistdetail = null;
    this.loading = true;
    this.apiService
      .getdata(this.dataAdd, this.url)
      .pipe(first())
      .subscribe((data: any) => {
        if (data.status == 1) {
          this.datalistdetail = data.data;
          this.loading = null;
          // Count pages for PDFs
          if (this.datalistdetail && this.datalistdetail.length > 0) {
            this.datalistdetail.forEach((p: any) => {
              if (p.CONTRACT_LINK) this.countPdfPages(p.CONTRACT_LINK, p, 'CONTRACT_LINK_pages');
              if (p.clearcheck) this.countPdfPages(p.clearcheck, p, 'clearcheck_pages');
            });
          }
        } else {
          this.loading = null;
          this.toastr.warning("แจ้งเตือน:ไม่มีข้อมูล");
          this.datalistdetail = data.data;
        }
      });

  }
  // ฟังก์ชันสำหรับการลบข้อมูล
  deleteData(id: any) {
    this.dataAdd.opt = "delete";
    // this.dataAdd.id = id;
    Swal.fire({
      title: 'ต้องการลบข้อมูล?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'ตกลง',
      cancelButtonText: 'ยกเลิก',
    }).then((result) => {
      if (result.value) {
        this.apiService
          .delete(id, this.url)
          .pipe(first())
          .subscribe((data: any) => {
            if (data.status == 1) {
              Swal.fire('ลบข้อมูล!', 'ลบข้อมูลเรียบร้อยแล้ว', 'success');
              this.fetchdatalist();
            }
          });
      } else if (result.dismiss === Swal.DismissReason.cancel) {
        Swal.fire('ยกเลิก', 'ยกเลิกการลบข้อมูล', 'error');
      }
    });
  }
  // ฟังก์ขันสำหรับการนำข้อมูลมาแสดงเพื่อแก้ไข
  editdata(id: any, fac: any,link: any) {
    this.dataAdd.FACULTY_CODE = fac;
    this.dataAdd.EBOOKREQ_LINK = link;
     this.fetchdatareport();
    this.setshowbti();
    this.apiService
      .getById(id, this.url)
      .pipe(first())
      .subscribe((data: any) => {
        this.dataAdd.FNANNALSMAPR_CODE = data.data[0].FNANNALSMAPS_CODE;
        this.dataAdd.CHIEF_CODE = data.data[0].CHIEF_CODE;
        this.dataAdd.DEPARTMENT_CODE = data.data[0].DEPARTMENT_CODE;
        this.dataAdd.DATENOWT =  new Date(data.data[0].FNANNALSMAPR_DATE);
        this.dataAdd.FOREMAN_CODE = data.data[0].FOREMAN_CODE;
        // console.log(this.dataAdd.CHIEF_CODE);
        this.fetchdataload();
      });
    this.rowpbi = null;
    this.rowpbu = true;
  }
  setshowbti() {
    this.onChangeedoc();
    this.onChangechief();
    this.dataAdd.FNANNALSMAPR_CODE = '';
    this.dataAdd.CHIEF_CODE = '';
    this.dataAdd.DEPARTMENT_CODE = '';
    this.dataAdd.EBOOKREQ_FILE = ''
    this.dataAdd.FOREMAN_CODE = '';
  }
  onCheckChange(selectedIndex: number) {
    if (this.dataAdd.check[selectedIndex]) {
      for (let i = 0; i < this.dataAdd.check.length; i++) {
        if (i !== selectedIndex) {
          this.dataAdd.check[i] = false;
        }
      }
      this.dataAdd.clearcheck = this.datalistdetail[selectedIndex].clearcheck;
    } else {
      this.dataAdd.clearcheck = null;
    }
  }
  // ฟังก์ขันสำหรับการเพิ่มข้อมูล
  insertdata() {
    this.loading = true;
    let num = 0;
    for (let i = 0; i < this.dataAdd.check.length; i++) {
      // console.log(this.dataAdd.check[i]);
      if (this.dataAdd.check[i] == true) {
        num = 1;
      }
    }
    if (this.dataAdd.EBOOKREQ_FILE == '' || num==0) {
     if (this.dataAdd.EBOOKREQ_FILE == '') {
        this.toastr.warning("แจ้งเตือน:กรุณาแนบไฟล์");
      }
      if (num==0) {
        this.toastr.warning("แจ้งเตือน:กรุณาเลือกรายการ");
      }
    } else {
      if (this.dataAdd.DATENOWT != '') {
        this.dataAdd.DATENOWT1 = this.datenow(this.dataAdd.DATENOWT);
      } else {
        this.dataAdd.DATENOWT = '';
      }
      this.dataAdd.opt = "insert";
      this.apiService
        .getupdate(this.dataAdd, this.url)
        .pipe(first())
        .subscribe((data: any) => {
          //console.log(data.status);       
          if (data.status == 1) {
            this.Uploadfiles.uploadcontract(this.file, data.FACULTY_CODE, this.dataAdd.PLYEARBUDGET_CODE, data.FNANNALSMAPR_CODE, this.dataAdd.citizen, '83')
              .subscribe((event: any) => {
                // 
                if (event.type == 4) {
                  this.fetchdatalist();
                }
              }
              );
            this.toastr.success("แจ้งเตือน:เพิ่มข้อมูลเรียบร้อยแล้ว");
            this.fetchdatalist();
            document.getElementById("ModalClose")?.click();
          } else {
            this.toastr.warning("แจ้งเตือน:ไม่สามารถเพิ่มข้อมูลได้");
          }
        });
    }
  }
  //แก้ไขข้อมูล
  updatedata() {
    let num = 0;
    for (let i = 0; i < this.dataAdd.check.length; i++) {
      // console.log(this.dataAdd.check[i]);
      if (this.dataAdd.check[i] == true) {
        num = 1;
      }
    }
    if (num == 0) {
      this.toastr.warning("แจ้งเตือน:ยังไม่ได้เลือกข้อมูล");
    } else {

      this.dataAdd.opt = "update";
      if (this.dataAdd.DATENOWT != '') {
        this.dataAdd.DATENOWT1 = this.datenow(this.dataAdd.DATENOWT);
      } else {
        this.dataAdd.DATENOWT = '';
      }
      this.apiService
        .getupdate(this.dataAdd, this.url)
        .pipe(first())
        .subscribe((data: any) => {
          //console.log(data.status);       
          if (data.status == 1) {
            this.Uploadfiles.uploadcontract(this.file, this.dataAdd.FACULTY_CODE, this.dataAdd.PLYEARBUDGET_CODE, this.dataAdd.FNANNALSMAPR_CODE, this.dataAdd.citizen, '83')
              .subscribe((event: any) => {
                // 
                if (event.type == 4) {
                  this.fetchdatalist();
                }
              }
              );
            this.fetchdatalist();
            //this.fetchdatalist();
            this.toastr.success("แจ้งเตือน:แก้ไขข้อมูลเรียบร้อยแล้ว");
            document.getElementById("ModalClose")?.click();
          }
        });
    }
    this.rowpbi = null;
    this.rowpbu = true;
  }
  // ฟังก์ขันสำหรับการนำข้อมูลมาแสดงเพื่อแก้ไข
  editdatashow(id: any) {
    this.dataAdd.FNANNALSMAPR_CODE = id;
    this.fetchdataloadshow();
  }
  
  // ฟังก์ชัน การแสดงข้อมูลตามต้องการ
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
            item.FNANNALSMAPR_DATE1,
            item.FNANNALSMAPR_NAME,
            item.FNANNALS_MONEYC,
            item.FNANNALSMAP_DEKA,
            item.FNANNALSMAP_DATEK,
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
        if (col === 'FNANNALS_MONEYC') {
          const va = parseFloat(a[col]) || 0;
          const vb = parseFloat(b[col]) || 0;
          cmp = va - vb;
        } else if (col === 'FNANNALSMAPR_DATE1' || col === 'FNANNALSMAP_DATEK') {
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
  onTableDataChange(event: any) {
    this.page = event;
  }
  onTableSizeChange(event: any): void {
    this.tableSize = Number(event.target.value);
    this.page = 1;
  }
   exportpdf(link: any) {
    const cacheBuster = new Date().getTime();
    const reportLink = link + (link.includes('?') ? '&' : '?') + 't=' + cacheBuster;
    this.pdfUrlToView = this.sanitizer.bypassSecurityTrustResourceUrl(reportLink);
  }
  onChangeedoc() {
    this.dataEdoc = null;
    this.dataAdd.opt = "viewedoc";
    this.apiService
      .getdata(this.dataAdd, this.url1)
      .pipe(first())
      .subscribe((data: any) => {
        this.dataEdoc = data.data;
         this.dataAdd.DEPARTMENT_CODE = data.data[0].mapSectionCode;
      });
  }
  onChangechief() {
    this.datachief = null;
    this.dataAdd.opt = "viewCHIEFANNAL";
    this.apiService
      .getdata(this.dataAdd, this.url1)
      .pipe(first())
      .subscribe((data: any) => {
        this.datachief = data;
        //this.dataAdd.CHIEF_CODE = data[0].CHIEF_CODE;
      });
  }
 async openPdfAnnotator(p: any) {
    if (!p.clearcheck) {
      alert('กรุณาเลือกรายการที่มีไฟล์รายงานใบล้างหนี้เพื่อลงนาม');
      return;
    }
  //  console.log(p.clearcheck);
    const cacheBuster = new Date().getTime();
    const reportLink = p.clearcheck + (p.clearcheck.includes('?') ? '&' : '?') + 't=' + cacheBuster;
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
      
      this.file = file;
      this.dataAdd.EBOOKREQ_FILE = 'signed_document.pdf';
      
      const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
      if (fileInput) {
        const dataTransfer = new DataTransfer();
        dataTransfer.items.add(file);
        fileInput.files = dataTransfer.files;
      }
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
