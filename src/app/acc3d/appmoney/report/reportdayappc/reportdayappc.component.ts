import {
  Component,
  OnInit,
  ElementRef,
  HostListener,
  ViewChild,
  ChangeDetectorRef
} from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { PDFDocument } from 'pdf-lib';
import { ApiPdoService } from '../../../../_services/api-pui.service';
import { TokenStorageService } from '../../../../_services/token-storage.service';
import { first, map, startWith } from 'rxjs/operators';
import { ToastrService } from 'ngx-toastr';
import { Router, ActivatedRoute, ParamMap } from '@angular/router';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import Swal from 'sweetalert2';
import { UploadfileserviceService } from '../../../../acc3d/_services/uploadfileservice.service';
import { defineLocale } from 'ngx-bootstrap/chronos';
import { thLocale } from 'ngx-bootstrap/locale'; // ✅ เปลี่ยนเป็น path ที่ถูกต้อง
import { BsLocaleService } from 'ngx-bootstrap/datepicker';
defineLocale('th', thLocale); // โหลด locale ภาษาไทย

@Component({
  selector: 'app-reportdayappc',
  templateUrl: './reportdayappc.component.html',
  styleUrls: ['./reportdayappc.component.scss']
})
export class ReportdayappcComponent implements OnInit {
title = 'angular-app';
  fileName = 'report.xlsx';
  userList = [{}];

  dataYear: any;
  dataCam: any;
  dataFac: any;
  datalist: any;
  datalistdetail: any;
  loading: any;
  loadingdetail: any;
  dataAdd: any = {};
  searchTerm = '';
  sortColumn = '';
  sortDirection: 'asc' | 'desc' = 'asc';
  filteredList: any[] = [];
  show: any;
  dataPro: any;
  datarstatus: any;
  dataStafftype: any;
  numrow: any;
  rownum: any;
  dataNameb: any;
  url = '/acc3d/appmoney/report/reportdaycorrect.php';
  url1 = "/acc3d/appmoney/userpermission.php";
  page = 1;
  count = 0;
  number = 0;
  tableSize = 20;
  tableSizes = [20, 30, 40, 100, 200];
  rowpbi: any;
  rowpbu: any;
  file: any;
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
    private Uploadfiles: UploadfileserviceService,
    private localeService: BsLocaleService,
    private cdr: ChangeDetectorRef,
    private sanitizer: DomSanitizer
  ) { }

  ngOnInit(): void {
     this.localeService.use('th');
    this.dataAdd.citizen = this.tokenStorage.getUser().citizen;
    this.dataAdd.DATENOWS = '';
    this.dataAdd.DATENOWT = '';
    this.fetchdata();
  }
fetchdata() {
    var varP = {
      opt: 'viewp',
      citizen: this.tokenStorage.getUser().citizen,
    };
    //ดึงรายการคณะตามสิทธิ์
    this.apiService
      .getdata(varP, this.url1)
      .pipe(first())
      .subscribe((data: any) => {
        this.datarstatus = data;
        this.dataAdd.PRIVILEGE_RSTATUS = data[0].PRIVILEGE_RSTATUS;
        var varN = {
          opt: 'viewcam',
          citizen: this.tokenStorage.getUser().citizen,
          PRIVILEGERSTATUS: data[0].PRIVILEGE_RSTATUS,
        };
        this.apiService
          .getdata(varN, this.url1)
          .pipe(first())
          .subscribe((datacam: any) => {
            this.dataCam = datacam;
            this.dataAdd.CAMPUS_CODE = datacam[0].CAMPUS_CODE;
            var Tabley = {
              opt: 'viewyearapp',
            };
            this.apiService
              .getdata(Tabley, this.url1)
              .pipe(first())
              .subscribe((datay: any) => {
                this.dataYear = datay;
                this.dataAdd.PLYEARBUDGET_CODE = datay[0].PLYEARBUDGET_CODE;
                
              });
          });
      });
  }

  fetchdatareport() {
    this.dataNameb = null;
    var varN1 = {
      opt: 'viewnamereport',
      citizen: this.tokenStorage.getUser().citizen,
      FACULTY_CODE: this.dataAdd.FACULTY_CODE,
    };
    this.apiService
      .getdata(varN1, this.url1)
      .pipe(first())
      .subscribe((data: any) => {
        this.dataNameb = data;
        this.dataAdd.CITIZEN_IDA = data[0].CITIZEN_ID;
      });
  }
  showinput(type: any) {
    // console.log(type);
    this.fetchdatareport();
    this.dataAdd.type = type;
    if (type == 1) {
      this.rowpbi = '';
      this.rowpbu = 1;
    } else {
      this.rowpbi = 1;
      this.rowpbu = '';
    }
  }
  fetchdataFac() {
    this.dataFac = null;
    this.dataAdd.opt = 'viewfacreport';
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
    this.dataAdd.opt = 'viewannal';
    this.apiService
      .getdata(this.dataAdd, this.url)
      .pipe(first())
      .subscribe((data: any) => {
        if (data.status == '1') {
          this.datalistdetail = data.data;
        }
      });
  }
  fetchdataloadshow() {
    this.dataAdd.opt = 'viewannalshow';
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
            });
          }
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
    this.dataAdd.opt = 'readAll';
    this.dataAdd.check = [];
    this.dataAdd.FNEXACC_CODE = [];
    this.dataAdd.FNEXACC_DETAIL = [];
    this.dataAdd.FNANNALSMAPR_CODE = [];
    this.dataAdd.USERNAME_CISCO = [];
    this.dataAdd.DATENOWS1 = this.dataAdd.DATENOWS ? this.datenow(this.dataAdd.DATENOWS) : '';
    this.dataAdd.DATENOWT2 = this.dataAdd.DATENOWT ? this.datenow(this.dataAdd.DATENOWT) : '';
    this.apiService
      .getdata(this.dataAdd, this.url)
      .pipe(first())
      .subscribe((data: any) => {
        if (data.status == '1') {
          this.datalist = data.data || [];
          this.dataAdd.CAMPUS_NAME = data.CAMPUS_NAME;
          this.dataAdd.PLINCOME_NAME = data.PLINCOME_NAME;
          this.loading = null;
          this.rownum = 1;
          this.updateFilteredLists();
          // Count pages for PDFs
          if (this.datalist && this.datalist.length > 0) {
            this.datalist.forEach((p: any) => {
              if (p.REPORT_LINK) this.countPdfPages(p.REPORT_LINK, p, 'REPORT_LINK_pages');
            });
          }
          for (let i = 0; i < this.datalist.length; i++) {
            this.dataAdd.FNANNALSMAPR_CODE[i] =
              this.datalist[i].FNANNALSMAPR_CODE;
            this.dataAdd.FNEXACC_DETAIL[i] =
              'ส่งคืนเอกสารของ ' +
              this.datalist[i].FSTF_FNAME +
              'ประจำวันที่ ' +
              this.datalist[i].FNANNALSMAPR_DATE1;
            this.dataAdd.USERNAME_CISCO[i] = this.datalist[i].USERNAME_CISCO;
            this.dataAdd.check[i] = false;
          }
        } else {
          this.rownum = null;
          this.loading = null;
          this.datalist = [];
          this.updateFilteredLists();
          this.toastr.warning('แจ้งเตือน:ไม่มีข้อมูล');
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
        } else {
          this.loading = null;
          this.toastr.warning('แจ้งเตือน:ไม่มีข้อมูล');
          this.datalistdetail = data.data;
        }
      });
  }

  setshowbti() {
    this.dataAdd.FNANNALSMAPR_CODE = '';
  }
  submitData(status: any) {
    this.loading = true;
    this.dataAdd.opt = 'SUPDATE';
    this.dataAdd.STATUS = status;
    let num = 0;
    for (let i = 0; i < this.dataAdd.check.length; i++) {
      if (this.dataAdd.check[i] == true) {
        num = 1;
        //console.log(this.dataAdd.check[i]);
      }
    }
    //console.log(this.dataAdd.check);
    if (num == 0) {
      this.loading = null;
      this.toastr.warning('แจ้งเตือน:ยังไม่ได้เลือกข้อมูลรายการที่อนุมัติ');
    } else {
      this.apiService
        .getdata(this.dataAdd, this.url)
        .pipe(first())
        .subscribe((data: any) => {
          if (data.status == '1') {
            this.loading = null;
            this.toastr.success('แจ้งเตือน:อนุมัติข้อมูลเรียบร้อย ');
            this.fetchdatalist();
          }
        });
    }
  }
  returnData(status: any) {
    if (this.dataAdd.FNEXACCTD_NOTE == '') {
      this.toastr.warning('แจ้งเตือน:กรุณากรอกหมายเหตุ');
    } else {
      this.loadingdetail = true;
      this.dataAdd.opt = 'RETURN';
      this.dataAdd.STATUS = status;
      let num = 0;
      for (let i = 0; i < this.dataAdd.check.length; i++) {
        if (this.dataAdd.check[i] == true) {
          num = 1;
          //console.log(this.dataAdd.check[i]);
        }
      }
      //console.log(this.dataAdd.check);
      if (num == 0) {
        this.loadingdetail = null;
        this.toastr.warning('แจ้งเตือน:ยังไม่ได้เลือกข้อมูลรายการที่ส่งคืน');
      } else {
        this.apiService
          .getdata(this.dataAdd, this.url)
          .pipe(first())
          .subscribe((data: any) => {
            if (data.status == '1') {
              this.loadingdetail = null;
              this.dataAdd.opt = 'sendemail';
              this.apiService
                .getupdate(this.dataAdd, this.url)
                .pipe(first())
                .subscribe((data: any) => {});
              this.fetchdatalist();
              this.toastr.success('แจ้งเตือน:ส่งคืนข้อมูลเรียบร้อย ');
              document.getElementById('ModalClose')?.click();
            }
          });
      }
    }
  }
  // ฟังก์ขันสำหรับการนำข้อมูลมาแสดงเพื่อแก้ไข
  editdatashow(id: any) {
    this.dataAdd.FNANNALSMAPR_CODE = id;
    this.fetchdataloadshow();
  }
  // ฟังก์ชัน การแสดงข้อมูลตามต้องการ
  onTableDataChange(event: any) {
    this.page = event;
  }
  onTableSizeChange(event: any): void {
    this.tableSize = Number(event.target.value) || 20;
    this.page = 1;
  }

  get currentTotal(): number {
    return this.filteredList.length;
  }

  get displayStart(): number {
    if (this.currentTotal === 0) return 0;
    return (this.page - 1) * this.tableSize + 1;
  }

  get displayEnd(): number {
    return Math.min(this.page * this.tableSize, this.currentTotal);
  }

  onSearchChange(): void {
    this.page = 1;
    this.updateFilteredLists();
  }

  clearSearch(): void {
    this.searchTerm = '';
    this.page = 1;
    this.updateFilteredLists();
  }

  sortBy(column: string): void {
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

  updateFilteredLists(): void {
    this.filteredList = this.filterAndSort(this.datalist || []);
    const maxPage = Math.max(1, Math.ceil(this.currentTotal / this.tableSize));
    if (this.page > maxPage) {
      this.page = maxPage;
    }
  }

  parseThaiDate(dateStr: any): number {
    if (!dateStr) return 0;
    const raw = String(dateStr).trim();
    if (!raw) return 0;
    const firstPart = raw.split('-')[0].trim();

    const slashMatch = firstPart.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (slashMatch) {
      const day = Number(slashMatch[1]);
      const month = Number(slashMatch[2]) - 1;
      let year = Number(slashMatch[3]);
      if (year > 2400) year -= 543;
      return new Date(year, month, day).getTime();
    }

    const thaiMonths: { [key: string]: number } = {
      'มกราคม': 0, 'ม.ค.': 0, 'ม.ค': 0,
      'กุมภาพันธ์': 1, 'ก.พ.': 1, 'ก.พ': 1,
      'มีนาคม': 2, 'มี.ค.': 2, 'มี.ค': 2,
      'เมษายน': 3, 'เม.ย.': 3, 'เม.ย': 3,
      'พฤษภาคม': 4, 'พ.ค.': 4, 'พ.ค': 4,
      'มิถุนายน': 5, 'มิ.ย.': 5, 'มิ.ย': 5,
      'กรกฎาคม': 6, 'ก.ค.': 6, 'ก.ค': 6,
      'สิงหาคม': 7, 'ส.ค.': 7, 'ส.ค': 7,
      'กันยายน': 8, 'ก.ย.': 8, 'ก.ย': 8,
      'ตุลาคม': 9, 'ต.ค.': 9, 'ต.ค': 9,
      'พฤศจิกายน': 10, 'พ.ย.': 10, 'พ.ย': 10,
      'ธันวาคม': 11, 'ธ.ค.': 11, 'ธ.ค': 11
    };

    const parts = firstPart.replace(/\s+/g, ' ').split(' ');
    if (parts.length >= 3) {
      const day = Number(parts[0]);
      const month = thaiMonths[parts[1]];
      let year = Number(parts[2]);
      if (!isNaN(day) && month !== undefined && !isNaN(year)) {
        if (year > 2400) year -= 543;
        return new Date(year, month, day).getTime();
      }
    }

    const parsed = Date.parse(firstPart);
    return isNaN(parsed) ? 0 : parsed;
  }

  filterAndSort(list: any[]): any[] {
    let result = Array.isArray(list) ? [...list] : [];
    const term = (this.searchTerm || '').toString().trim().toLowerCase();

    if (term) {
      result = result.filter((item: any) => {
        const values = [
          item?.FNANNALSMAPR_DATE1,
          item?.FSTF_FNAME,
          item?.FNANNALSMAPR_NAME,
          item?.FNANNALS_AMOUNT,
          item?.FNEXPENSES_DEKA
        ];
        return values.some(val => String(val ?? '').toLowerCase().includes(term));
      });
    }

    if (this.sortColumn) {
      const col = this.sortColumn;
      const dir = this.sortDirection === 'asc' ? 1 : -1;

      result.sort((a: any, b: any) => {
        if (col === 'FNANNALS_AMOUNT') {
          const numA = parseFloat(String(a?.[col] ?? '0').replace(/,/g, '')) || 0;
          const numB = parseFloat(String(b?.[col] ?? '0').replace(/,/g, '')) || 0;
          return (numA - numB) * dir;
        }
        if (col === 'FNANNALSMAPR_DATE1') {
          return (this.parseThaiDate(a?.[col]) - this.parseThaiDate(b?.[col])) * dir;
        }
        const valA = String(a?.[col] ?? '');
        const valB = String(b?.[col] ?? '');
        return valA.localeCompare(valB, 'th') * dir;
      });
    }

    return result;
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

  previewPdf(url: string) {
    this.previewPdfUrl = url;
    this.safePdfUrl = this.sanitizer.bypassSecurityTrustResourceUrl(url + '#navpanes=0');
  }
  closePdfPreview() {
    this.previewPdfUrl = '';
    this.safePdfUrl = '';
  }
}
