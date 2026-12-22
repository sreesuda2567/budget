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
  selector: 'app-incomepschool',
  templateUrl: './incomepschool.component.html',
  styleUrls: ['./incomepschool.component.scss']
})
export class IncomepschoolComponent implements OnInit {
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
  dataAdd: any = { };
  clickshow: any;
  searchTerm: any;
  page = 1;
  tableSize = 20;
  tableSizes = [10, 20, 30, 50];
  sortColumn: string = '';
  sortDirection: 'asc' | 'desc' = 'asc';
  filteredList: any[] = [];
  activeTab: 'inbox' | 'return' = 'inbox';
  inboxCount: number = 0;
  returnCount: number = 0;
  show: any;
  dataPro: any;
  datarstatus: any;
  dataStafftype: any;
  numrow: any;
  locale = 'th-be';
  locales = listLocales();
  rownum: any;
   datareceipt: any;
  url = "/acc3d/welfare/load/incomepschool.php";
  url1 = "/acc3d/welfare/userpermission.php";
  previewPdfUrl: string = '';
  safePdfUrl: SafeResourceUrl = '';
  dataSeq: any;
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
          this.fetchReturnCount();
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
    this.loadingdetail = true;
    this.datalistdetail = null;
    this.datalisthistory = null;
    this.apiService
      .getById(id, this.url)
      .pipe(first())
      .subscribe((data: any) => {
        this.datalistdetail = data.data;
        this.datalisthistory = data.data2;
        this.loadingdetail = false;
      }, () => {
        this.loadingdetail = false;
      });
  }
  setshowbti() {
    this.dataAdd.FNRESTATUS_CODE ='4';
    this.dataAdd.FNEXACCTD_NOTE ='';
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
    switchTab(tab: 'inbox' | 'return'): void {
      this.activeTab = tab;
      this.page = 1;
      this.sortColumn = '';
      this.sortDirection = 'asc';
      this.searchTerm = '';
      if (tab === 'return') {
        this.fetchdatalistReturn();
      } else {
        this.fetchdatalist();
      }
    }
    fetchdatalist() {
      this.loading = true;
      this.datalist = null;
      this.filteredList = [];
      const payload = { ...this.dataAdd, opt: 'readAll' };
      this.apiService
        .getdata(payload, this.url)
        .pipe(first())
        .subscribe((data: any) => {
          this.loading = null;
          if (data && data.status == '1') {
            this.datalist = Array.isArray(data.data) ? data.data : [];
            this.dataAdd.CAMPUS_NAME = data.CAMPUS_NAME;
            this.dataAdd.PLINCOME_NAME = data.PLINCOME_NAME;
            this.inboxCount = this.datalist.length;
            this.rownum = this.datalist.length > 0 ? 1 : null;
            this.page = 1;
            this.updateFilteredList();
          } else {
            this.rownum = null;
            this.datalist = [];
            this.inboxCount = 0;
            this.page = 1;
            this.updateFilteredList();
            this.toastr.warning("แจ้งเตือน:ไม่มีข้อมูล");
          }
        });
    }
    fetchdatalistReturn() {
      this.loading = true;
      this.datalist = null;
      this.filteredList = [];
      const payload = { ...this.dataAdd, opt: 'readreturn' };
      this.apiService
        .getdata(payload, this.url)
        .pipe(first())
        .subscribe((data: any) => {
          this.loading = null;
          if (data && data.status == '1') {
            this.datalist = Array.isArray(data.data) ? data.data : [];
            this.returnCount = this.datalist.length;
            this.rownum = this.datalist.length > 0 ? 1 : null;
          } else {
            this.datalist = [];
            this.returnCount = 0;
            this.rownum = null;
            this.toastr.warning("แจ้งเตือน:ไม่มีรายการที่ส่งคืน");
          }
          this.page = 1;
          this.updateFilteredList();
        });
    }
    fetchReturnCount() {
      const payload = { ...this.dataAdd, opt: 'readreturn' };
      this.apiService
        .getdata(payload, this.url)
        .pipe(first())
        .subscribe((data: any) => {
          this.returnCount = Array.isArray(data?.data) ? data.data.length : 0;
        });
    }
    getReturnStatusClass(code: any): string {
      const c = String(code ?? '');
      if (c === '3') {
        return 'return-status-danger';
      }
      if (c === '106') {
        return 'return-status-info';
      }
      return 'return-status-warning';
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
          this.fetchReturnCount();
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
          this.fetchReturnCount();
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
    return this.datalistdetail.reduce((sum: number, item: any) => sum + (parseFloat(item.FEREIMREC_MONEY || item.FEDUCREC_MONEY || item.REC_MONEY) || 0), 0);
  }

  getTotalReceiptRMoney(): number {
    if (!this.datalistdetail || this.datalistdetail.length === 0) {
      return 0;
    }
    return this.datalistdetail.reduce((sum: number, item: any) => sum + (parseFloat(item.FEDUCAPIO_RMONEY) || 0), 0);
  }

  getTotalHistoryMoney(): number {
    if (!this.datalisthistory || this.datalisthistory.length === 0) {
      return 0;
    }
    return this.datalisthistory.reduce((sum: number, item: any) => sum + (parseFloat(item.FEREIMREC_MONEY || item.FEDUCREC_MONEY || item.REC_MONEY || item.FEREIM_WMONEY) || 0), 0);
  }

  getTotalHistoryRMoney(): number {
    if (!this.datalisthistory || this.datalisthistory.length === 0) {
      return 0;
    }
    return this.datalisthistory.reduce((sum: number, item: any) => sum + (parseFloat(item.FEDUCAPIO_RMONEY) || 0), 0);
  }

  hasReceiptLink(): boolean {
    if (!this.datalistdetail || this.datalistdetail.length === 0) {
      return false;
    }
    return this.datalistdetail.some((item: any) => !!(item.FEREIMREC_LINK || item.FEDUCREC_LINK || item.REC_LINK));
  }

  hasHistoryLink(): boolean {
    if (!this.datalisthistory || this.datalisthistory.length === 0) {
      return false;
    }
    return this.datalisthistory.some((item: any) => !!(item.FEREIMREC_LINK || item.FEDUCREC_LINK || item.REC_LINK));
  }

  exportpdf(link: any) {
    if (link) {
      window.open(link, '_blank');
    }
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

  onTableDataChange(event: any): void {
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

  private parseThaiDateTime(value: any): number {
    if (!value) {
      return 0;
    }
    const text = String(value).trim();
    const months: { [key: string]: number } = {
      'มกราคม': 0, 'กุมภาพันธ์': 1, 'มีนาคม': 2, 'เมษายน': 3,
      'พฤษภาคม': 4, 'มิถุนายน': 5, 'กรกฎาคม': 6, 'สิงหาคม': 7,
      'กันยายน': 8, 'ตุลาคม': 9, 'พฤศจิกายน': 10, 'ธันวาคม': 11,
      'ม.ค.': 0, 'ก.พ.': 1, 'มี.ค.': 2, 'เม.ย.': 3,
      'พ.ค.': 4, 'มิ.ย.': 5, 'ก.ค.': 6, 'ส.ค.': 7,
      'ก.ย.': 8, 'ต.ค.': 9, 'พ.ย.': 10, 'ธ.ค.': 11
    };
    const match = text.match(/^(\d{1,2})\s+([^\s]+)\s+(\d{4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?/);
    if (!match) {
      const parsed = Date.parse(text);
      return isNaN(parsed) ? 0 : parsed;
    }
    const day = Number(match[1]);
    const month = months[match[2]];
    if (month === undefined) {
      return 0;
    }
    let year = Number(match[3]);
    if (year > 2400) {
      year -= 543;
    }
    const hour = match[4] ? Number(match[4]) : 0;
    const minute = match[5] ? Number(match[5]) : 0;
    const second = match[6] ? Number(match[6]) : 0;
    return new Date(year, month, day, hour, minute, second).getTime();
  }

  updateFilteredList(): void {
    const term = (this.searchTerm ?? '').toString().trim().toLowerCase();
    const numericCols = ['FEDUCAPIO_RMONEY'];
    const dir = this.sortDirection === 'asc' ? 1 : -1;
    const col = this.sortColumn;

    let rows = Array.isArray(this.datalist) ? [...this.datalist] : [];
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
    if (col) {
      rows.sort((a: any, b: any) => {
        if (numericCols.includes(col)) {
          const na = parseFloat(String(a?.[col] ?? '0').replace(/,/g, '')) || 0;
          const nb = parseFloat(String(b?.[col] ?? '0').replace(/,/g, '')) || 0;
          return (na - nb) * dir;
        }
        if (col === 'FEDUCATION_DATE') {
          return (this.parseThaiDateTime(a?.[col]) - this.parseThaiDateTime(b?.[col])) * dir;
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
}
