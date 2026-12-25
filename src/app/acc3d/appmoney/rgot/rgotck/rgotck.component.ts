import { Component, OnInit, ElementRef, HostListener, ViewChild } from '@angular/core';
import { ApiPdoService } from '../../../../_services/api-pui.service';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { TokenStorageService } from '../../../../_services/token-storage.service';
import { first, map, startWith } from 'rxjs/operators';
import { ToastrService } from 'ngx-toastr';
import { Router, ActivatedRoute, ParamMap } from '@angular/router';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { BsLocaleService } from 'ngx-bootstrap/datepicker';
import { listLocales } from 'ngx-bootstrap/chronos';
import { defineLocale } from 'ngx-bootstrap/chronos';
import { thBeLocale } from 'ngx-bootstrap/locale';
import * as XLSX from 'xlsx';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-rgotck',
  templateUrl: './rgotck.component.html',
  styleUrls: ['./rgotck.component.scss']
})
export class RgotckComponent implements OnInit {
  title = 'angular-app';
  fileName = 'report.xlsx';
  userList = [{}]

  dataYear: any;
  dataCam: any;
  dataFac: any;
  datalist: any;
  datalistdetail: any;
  datalisthistory: any;
  loading: any;
  loadingdetail: any;
  dataAdd: any = {};
  clickshow: any;
  searchTerm = '';
  sortColumn = '';
  sortDirection: 'asc' | 'desc' = 'asc';
  filteredList: any[] = [];
  show: any;
  dataPro: any;
  datarstatus: any;
  dataStafftype: any;
  numrow: any;
  locale = 'th-be';
  locales = listLocales();
  rownum: any;
  dataSeq: any;
  datareceipt: any;
  url = "/acc3d/appmoney/rqot/rqotck.php";
  url1 = "/acc3d/appmoney/userpermission.php";
  previewPdfUrl: string = '';
  safePdfUrl: SafeResourceUrl = '';
  previewPdfRawLink: string | null = null;
  previewPdfLink: SafeResourceUrl | null = null;
  loadingSeq: boolean = false;
  constructor(
    private tokenStorage: TokenStorageService,
    private apiService: ApiPdoService,
    private toastr: ToastrService,
    private route: ActivatedRoute,
    private router: Router,
    private eRef: ElementRef,
    private formBuilder: FormBuilder,
    private localeService: BsLocaleService,
    private sanitizer: DomSanitizer
  ) { }

  ngOnInit(): void {
    this.localeService.use(this.locale);
    this.dataAdd.citizen = this.tokenStorage.getUser().citizen;
    this.dataAdd.STAFFTYPE_ID = '';
    this.fetchdata();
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
        this.fetchdatalist();
      });

    var varR = {
      "opt": "viewFNRESTATUS"
    }
    this.apiService
      .getdata(varR, this.url1)
      .pipe(first())
      .subscribe((data: any) => {
        this.datareceipt = data;
      });
  }
  fetchdataCam() {
    this.dataFac = null;
    this.dataAdd.opt = "viewfac";
    this.apiService
      .getdata(this.dataAdd, this.url1)
      .pipe(first())
      .subscribe((data: any) => {
        this.dataFac = data;
        this.dataAdd.FACULTY_CODE = '';
      });
  }
  applyLocale(pop: any) {
    this.localeService.use(this.locale);
  }
  datenow(datenow: any) {
    const yyyy = datenow.getFullYear();
    let mm = datenow.getMonth() + 1; // Months start at 0!
    let dd = datenow.getDate();
    return yyyy + '-' + mm + '-' + dd;
  }
  fetchdatalist() {
    this.loading = true;
    this.datalist = null;
    this.filteredList = [];
    this.dataAdd.opt = "readAll";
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
        } else {
          this.rownum = null;
          this.loading = null;
          this.datalist = [];
          this.updateFilteredLists();
          this.toastr.warning("แจ้งเตือน:ไม่มีข้อมูล");
        }
      });
  }

  onSearchChange(): void {
    this.updateFilteredLists();
  }

  clearSearch(): void {
    this.searchTerm = '';
    this.updateFilteredLists();
  }

  sortBy(column: string): void {
    if (this.sortColumn === column) {
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortColumn = column;
      this.sortDirection = 'asc';
    }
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
          item?.FEREIM_DATE,
          item?.FACULTY_TNAME,
          item?.STF_FNAME,
          item?.FPOSITION_WORK,
          item?.STAFFTYPE_NAME,
          item?.FEREIM_WMONEY
        ];
        return values.some(val => String(val ?? '').toLowerCase().includes(term));
      });
    }

    if (this.sortColumn) {
      const col = this.sortColumn;
      const dir = this.sortDirection === 'asc' ? 1 : -1;

      result.sort((a: any, b: any) => {
        if (col === 'FEREIM_WMONEY') {
          const numA = parseFloat(String(a?.[col] ?? '0').replace(/,/g, '')) || 0;
          const numB = parseFloat(String(b?.[col] ?? '0').replace(/,/g, '')) || 0;
          return (numA - numB) * dir;
        }
        if (col === 'FEREIM_DATE') {
          return (this.parseThaiDate(a?.[col]) - this.parseThaiDate(b?.[col])) * dir;
        }
        const valA = String(a?.[col] ?? '');
        const valB = String(b?.[col] ?? '');
        return valA.localeCompare(valB, 'th') * dir;
      });
    }

    return result;
  }
  // ฟังก์ขันสำหรับการนำข้อมูลมาแสดงเพื่อแก้ไข
  editdata(id: any, mail: any, name: any, money: any) {
    this.setshowbti();
    this.closePreview();
    this.dataSeq = [];
    this.loadingSeq = true;
    this.dataAdd.FEREIM_CODE = id;
    this.dataAdd.USERNAME_CISCO = mail;
    this.dataAdd.FSTF_FNAME = name;
    this.dataAdd.FEREIM_WMONEY = money;
    this.apiService
      .getById(id, this.url)
      .pipe(first())
      .subscribe((data: any) => {
        this.dataSeq = Array.isArray(data?.data3) ? data.data3 : [];
        this.loadingSeq = false;
      }, () => {
        this.loadingSeq = false;
      });
  }
  // ฟังก์ขันสำหรับการนำข้อมูลมาแสดงเพื่อแก้ไข
  editdatat(id: any) {
    this.apiService
      .getById(id, this.url)
      .pipe(first())
      .subscribe((data: any) => {
        this.datalistdetail = data.data;
        this.datalisthistory = data.data2;


      });

  }
  setshowbti() {
    this.dataAdd.FNRESTATUS_CODE = '4';
    this.dataAdd.FNEXACCTD_NOTE = '';
  }
  //ส่งอีเมลสถานะใบเสร็จ
  sendemail() {
    if (this.dataAdd.FNEXACCTD_NOTE == '') {
      this.toastr.warning("แจ้งเตือน:กรุณากรอกหมายเหตุ");
    } else {

      this.dataAdd.opt = "sendemailRE";
      this.apiService
        .getupdate(this.dataAdd, this.url)
        .pipe(first())
        .subscribe((data: any) => {
          this.fetchdatalist();
          this.toastr.success("แจ้งเตือน:ส่งอีเมลเรียบร้อยแล้ว");
          document.getElementById("ModalClose")?.click();
        });

    }
  }
  updatereceipt() {
    if (this.dataAdd.FNRESTATUS_CODE == '') {
      this.toastr.warning("แจ้งเตือน:กรุณาเลือกสถานะใบเสร็จ");
    } else {
      this.dataAdd.opt = "updatereceipt";
      this.apiService
        .getupdate(this.dataAdd, this.url)
        .pipe(first())
        .subscribe((data: any) => {
          //console.log(data.status);       
          if (data.status == 1) {
            this.fetchdatalist();
            this.toastr.success("แจ้งเตือน:บันทึกข้อมูลเรียบร้อยแล้ว");
            document.getElementById("ModalClose")?.click();
          }
        });
    }
  }

  previewPdf(url: string) {
    this.previewPdfUrl = url;
    this.safePdfUrl = this.sanitizer.bypassSecurityTrustResourceUrl(url + '#navpanes=0');
  }

  closePdfPreview() {
    this.previewPdfUrl = '';
    this.safePdfUrl = '';
    this.datalistdetail = null;
    this.datalisthistory = null;
  }

  getTotalReceiptMoney(): number {
    if (!this.datalistdetail || this.datalistdetail.length === 0) {
      return 0;
    }
    return this.datalistdetail.reduce((sum: number, item: any) => sum + (parseFloat(item.FEREIMREC_MONEY) || 0), 0);
  }

  getTotalHistoryMoney(): number {
    if (!this.datalisthistory || this.datalisthistory.length === 0) {
      return 0;
    }
    return this.datalisthistory.reduce((sum: number, item: any) => sum + (parseFloat(item.FEREIM_WMONEY) || 0), 0);
  }
  exportpdf(link: any) {
    let url = link;
    window.open(url, '_blank');
  }
  openInlinePdf(url: string) {
    if (!url) {
      return;
    }
    const cleanUrl = String(url).trim().replace(/^http:\/\//i, 'https://');
    this.previewPdfRawLink = cleanUrl;
    this.previewPdfLink = this.sanitizer.bypassSecurityTrustResourceUrl(cleanUrl + '#navpanes=0');
  }

  closePreview() {
    this.previewPdfLink = null;
    this.previewPdfRawLink = null;
  }

}
