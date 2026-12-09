import { Component, OnInit, ElementRef, HostListener, ViewChild, AfterViewInit, AfterViewChecked, OnDestroy } from '@angular/core';
import { ApiPdoService } from '../../../../_services/api-pui.service';
import { TokenStorageService } from '../../../../_services/token-storage.service';
import { first, map, startWith } from 'rxjs/operators';
import { ToastrService } from 'ngx-toastr';
import { Router, ActivatedRoute, ParamMap } from '@angular/router';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { BsLocaleService } from 'ngx-bootstrap/datepicker';
import { listLocales } from 'ngx-bootstrap/chronos';
import { defineLocale } from 'ngx-bootstrap/chronos';
import { thBeLocale } from 'ngx-bootstrap/locale';
defineLocale('th', thBeLocale);
import * as XLSX from 'xlsx';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-fpaymentdate',
  templateUrl: './fpaymentdate.component.html',
  styleUrls: ['./fpaymentdate.component.scss']
})
export class FpaymentdateComponent implements OnInit, AfterViewInit, AfterViewChecked, OnDestroy {
  @ViewChild('topScrollContainer') topScrollContainer!: ElementRef<HTMLDivElement>;
  @ViewChild('tableContainer') tableContainer!: ElementRef<HTMLDivElement>;

  private isSyncingScroll: boolean = false;
  private resizeObserver?: ResizeObserver;
  tableScrollWidth: number = 2600;

  title = 'angular-app';
  fileName = 'report.xlsx';
  userList = [{}]

  dataYear: any;
  dataCam: any;
  datalist: any;
  datalistapp: any;
  loading: any;
  loadingdetail: any;
  dataAdd: any = { check: [], FNEXACC_CODE: [], FNEXACC_DETAIL: [], USERNAME_CISCO: [], MONEY: [] };
  get totalAmount(): number {
    if (!this.datalist) return 0;
    return this.datalist.reduce((sum: number, item: any, index: number) => {
      if (this.dataAdd.check[index]) {
        const amountStr = this.dataAdd.MONEY[index] ? this.dataAdd.MONEY[index].toString().replace(/,/g, '') : '0';
        return sum + (Number(amountStr) || 0);
      }
      return sum;
    }, 0);
  }
  isAllChecked(): boolean {
    if (!this.datalist || this.datalist.length === 0) return false;
    return this.datalist.every((_: any, index: number) => !!this.dataAdd.check[index]);
  }
  toggleCheckAll(event: any): void {
    const isChecked = event.target.checked;
    if (!this.datalist) return;
    this.datalist.forEach((_: any, index: number) => {
      this.dataAdd.check[index] = isChecked;
    });
  }
  clickshow: any;
  datalistdetailmoney: any;
  searchTerm: any = '';
  appSortColumn = '';
  appSortDirection: 'asc' | 'desc' = 'asc';
  paySortColumn = '';
  paySortDirection: 'asc' | 'desc' = 'asc';
  private searchTimer: any = null;
  show: any;
  dataFac: any;
  dataCrpart: any;
  dataPro: any;
  datarstatus: any;
  dataIncome: any;
  dataSubplmoneypay: any;
  dataPlmoneypay: any;
  numrow: any;
  htmlStringd: any;
  locale = 'th-be';
  locales = listLocales();
  Momoney = 0;
  Mamoney = 0;
  Mcmoney = 0;
  Mrmoney = 0;
  rownum: any;
  rownum1: any;
  rowpbi: any;
  rowpbu: any;
  url = "/acc3d/budget/approve/fpaymentdate.php";
  url1 = "/acc3d/budget/userpermission.php";
  page = 1;
  count = 0;
  number = 0;
  tableSize = 20;
  tableSizes = [20, 30, 40];
  constructor(
    private tokenStorage: TokenStorageService,
    private apiService: ApiPdoService,
    private toastr: ToastrService,
    private route: ActivatedRoute,
    private router: Router,
    private eRef: ElementRef,
    private formBuilder: FormBuilder,
    private localeService: BsLocaleService
  ) { }

  ngOnInit(): void {
    this.localeService.use(this.locale);
    this.fetchdata();
    this.dataAdd.citizen = this.tokenStorage.getUser().citizen;
    this.dataAdd.date_type = 'FNEXPENSES_DATE';
    this.dataAdd.PLSUBMONEYPAY_CODE = '';
    this.dataAdd.DATENOWS = new Date();
    this.dataAdd.DATENOWT = new Date();
    this.dataAdd.DATENOWP = new Date();
    this.dataAdd.DATENOWP1 = new Date();
    this.dataAdd.FNEXACCPAYDATE_NUMBER1 = '';
    this.dataAdd.FNEXACCPAYDATE_NOTE1 = '';
    this.dataAdd.FNEXPENSES_STEP = '';
    this.dataAdd.FNEXACCPAYDATE_TYPE1  = 'PM';
    this.dataAdd.FNEXACCPAYDATE_TYPE  = 'PM';
    this.rownum1 = 1;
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
        var varN = {
          "opt": "viewcam",
          "citizen": this.tokenStorage.getUser().citizen,
          "PRIVILEGERSTATUS": data[0].PRIVILEGE_RSTATUS
        }
        this.apiService
          .getdata(varN, this.url1)
          .pipe(first())
          .subscribe((datacam: any) => {
            this.dataCam = datacam;
            this.dataAdd.CAMPUS_CODE = datacam[0].CAMPUS_CODE;
            //คณะ/หน่วยงาน
            var Tablesub = {
              "opt": "viewfacf",
              "CAMPUS_CODE": datacam[0].CAMPUS_CODE
            }
            // console.log(Tablesub);
            this.apiService
              .getdata(Tablesub, this.url1)
              .pipe(first())
              .subscribe((dataf: any) => {
                this.dataFac = dataf;
                this.dataAdd.FACULTY_CODE = '';
              });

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
        this.dataAdd.PLYEARBUDGET_CODE = data[0].PLYEARBUDGET_CODE;

        //รายการภาค
        var Table2 = {
          "opt": "viewcrpart",
          "PLYEARBUDGET_CODE": data[0].PLYEARBUDGET_CODE,
          "FACULTY_CODE": "",
          "PLINCOME_CODE": ""
        }
        this.apiService
          .getdata(Table2, this.url1)
          .pipe(first())
          .subscribe((data: any) => {
            this.dataCrpart = data;
            this.dataAdd.CRPART_ID = '';//data[0].CRPART_ID;
          });

      });
    //รายการประเภทเงิน
    var Tablepl = {
      "opt": "viewTable",
      "Table": "PLINCOME where PLINCOME_ASTATUS=1"
    }
    this.apiService
      .getdata(Tablepl, this.url1)
      .pipe(first())
      .subscribe((data: any) => {
        this.dataIncome = data;
        this.dataAdd.PLINCOME_CODE = data[0].PLINCOME_CODE;
        // console.log(data[0].PLINCOME_CODE);
      });
  }
  fetchdataCam() {
    this.dataFac = null;
    this.dataAdd.opt = "viewfacf";
    this.apiService
      .getdata(this.dataAdd, this.url1)
      .pipe(first())
      .subscribe((data: any) => {
        this.dataFac = data;

      });
  }
  fetchdataproduct() {
    this.dataAdd.opt = "viewproy";
    this.apiService
      .getdata(this.dataAdd, this.url1)
      .pipe(first())
      .subscribe((data: any) => {
        this.dataPro = data;

      });
  }
  //ภาคเงิน
  fetchdatalistcr() {
    this.dataAdd.CRPART_ID = '';
    this.dataAdd.opt = "viewCRPART";
    this.apiService
      .getdata(this.dataAdd, this.url1)
      .pipe(first())
      .subscribe((data: any) => {
        this.dataCrpart = data;
        this.dataAdd.CRPART_ID = data[0].CRPART_ID;
      });
  }
  // ฟังก์ขันสำหรับการดึงข้อมูลรายการหมวดรายจ่ายย่อย
  fetchdataSubplmoneypay() {
    this.dataAdd.opt = "viewSUBPLMONEYPAY";
    //  console.log(this.dataAdd);
    this.apiService
      .getdata(this.dataAdd, this.url1)
      .pipe(first())
      .subscribe((data: any) => {
        this.dataSubplmoneypay = data;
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
    this.dataAdd.check = [];
    this.dataAdd.FNEXACC_CODE = [];
    this.dataAdd.FNEXACC_DETAIL = [];
    if (this.dataAdd.DATENOWS != '') {
      this.applyLocale('thBeLocale');
      this.dataAdd.DATENOWS1 = this.datenow(this.dataAdd.DATENOWS);
      this.dataAdd.DATENOWT2 = this.datenow(this.dataAdd.DATENOWT);
    } else {
      this.dataAdd.DATENOWS1 = '';
      this.dataAdd.DATENOWT2 = '';
      //console.log(this.dataAdd.DATENOWS);  
    }
    this.Momoney = 0;
    this.Mamoney = 0;
    this.Mcmoney = 0;
    this.Mrmoney = 0;
    this.loading = true;
    this.loadingdetail = true;
    this.datalist = null;
    this.rownum = null;
    this.rownum1 = null;
    this.dataAdd.opt = "readAll";
    this.dataAdd.FNEXACC_CODE=[];
    this.dataAdd.FNEXACC_DETAIL=[];
    this.dataAdd.USERNAME_CISCO=[];
    this.apiService
      .getdata(this.dataAdd, this.url)
      .pipe(first())
      .subscribe((data: any) => {
        if (data.status == '1') {
          this.datalist = data.data || [];
          this.dataAdd.CAMPUS_NAME = data.CAMPUS_NAME;
          this.dataAdd.PLINCOME_NAME = data.PLINCOME_NAME;

          this.loading = null;
          this.loadingdetail = null;
          this.rownum1 = 1;
          for (let i = 0; i < this.datalist.length; i++) {
            this.datalist[i]._origIdx = i;
            this.dataAdd.FNEXACC_CODE[i] = this.datalist[i].FNEXACC_CODE;
            this.dataAdd.FNEXACC_DETAIL[i] = 'เลข 3 ดี:' + this.datalist[i].FNEXPENSES_STEP + ' ' + this.datalist[i].FACULTY_TNAME;
            this.dataAdd.USERNAME_CISCO[i] = this.datalist[i].USERNAME_CISCO;
            this.dataAdd.MONEY[i] = this.numberWithCommas(parseFloat(this.datalist[i].DIV_MONEY).toFixed(2));
            this.dataAdd.check[i] = false;
          }
        } else {
          this.rownum1 = null;
          this.loading = null;
          this.loadingdetail = null;
          this.datalist = Array.isArray(data.data) ? data.data : [];
          this.toastr.warning("แจ้งเตือน:ไม่มีข้อมูล");
          this.dataAdd.FNEXPENSES_STEP = null;
        }
      }, () => {
        this.rownum1 = null;
        this.loading = null;
        this.loadingdetail = null;
        this.datalist = [];
      });
  }
  fetchdatalistapp() {
    this.loading = true;
    this.dataAdd.check = [];
    this.dataAdd.FNEXACC_CODE = [];
    this.dataAdd.FNEXACC_DETAIL = [];
    if (this.dataAdd.DATENOWS != '') {
      this.applyLocale('thBeLocale');
      this.dataAdd.DATENOWS1 = this.datenow(this.dataAdd.DATENOWS);
      this.dataAdd.DATENOWT2 = this.datenow(this.dataAdd.DATENOWT);
    } else {
      this.dataAdd.DATENOWS1 = '';
      this.dataAdd.DATENOWT2 = '';
    }
    this.Momoney = 0;
    this.Mamoney = 0;
    this.Mcmoney = 0;
    this.Mrmoney = 0;
    this.datalistapp = null;
    this.rownum = null;
    this.rownum1 = null;
    this.dataAdd.opt = "readapp";
    this.apiService
      .getdata(this.dataAdd, this.url)
      .pipe(first())
      .subscribe((data: any) => {
        if (data.status == '1') {
          this.datalistapp = data.data || [];
          this.loading = null;
          this.rownum = 1;
        } else {
          this.rownum = null;
          this.loading = null;
          this.datalistapp = Array.isArray(data.data) ? data.data : [];
          this.toastr.warning("แจ้งเตือน:ไม่มีข้อมูล");
        }
      }, () => {
        this.rownum = null;
        this.loading = null;
        this.datalistapp = [];
      });
  }
  numberWithCommas(x: any) {
    var parts = x.toString().split(".");
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    return parts.join(".");
  }
  // ฟังก์ชัน การแสดงข้อมูลตามต้องการ
  showmoney(i: any, money: any) {
    //console.log(parseFloat(this.dataAdd.MONEY[i]));
    if (parseFloat(this.dataAdd.MONEY[i]) > 0) {
      this.dataAdd.MONEY[i] = '';
    } else {
      this.dataAdd.MONEY[i] = this.numberWithCommas(parseFloat(money).toFixed(2));
    }
  }

  // ฟังก์ขันสำหรับการนำข้อมูลมาแสดงเพื่อแก้ไข
  editdata(id: any, name: any) {
    this.setshowbti();
    //this.dataAdd.MAINPROGRAM_CODE = name;
    this.htmlStringd = name;
    this.apiService
      .getById(id, this.url)
      .pipe(first())
      .subscribe((data: any) => {
        this.dataAdd.FNEXACCPAYDATE_CODE = data[0].FNEXACCPAYDATE_CODE;
        this.dataAdd.FNEXACCPAYDATE_NUMBER = data[0].FNEXACCPAYDATE_NUMBER;
        this.dataAdd.FNEXACCPAYDATE_NOTE = data[0].FNEXACCPAYDATE_NOTE;
        this.dataAdd.FNEXACCPAYDATE_MONEY = this.numberWithCommas(parseFloat(data[0].FNEXACCPAYDATE_MONEY).toFixed(2));
        this.dataAdd.DATENOWP = new Date(data[0].FNEXACCPAYDATE_DATEPD);

      });
      this.rowpbi = null;
      this.rowpbu = true;     
  }
  CheckNum(num: any) {
    //console.log(num.keyCode); 
    if (num.keyCode < 46 || num.keyCode > 57) {
      alert('กรุณากรอกข้อมูล ที่เป็นตัวเลข');
      num.returnValue = false;
    }
  }
  setshowbti() {
    this.dataAdd.FNEXACCPAYDATE_NUMBER = '';
    this.dataAdd.FNEXACCPAYDATE_NOTE = '';
    this.dataAdd.DATENOWP = new Date();
  }
  insertdata() {
    let num = 0;
    for (let i = 0; i < this.dataAdd.check.length; i++) {
      if (this.dataAdd.check[i] == true) {
        num = 1;
        //console.log(this.dataAdd.check[i]);
      }
    }
    if (this.dataAdd.FNEXACCPAYDATE_NUMBER == '') {
      this.toastr.warning("แจ้งเตือน:กรุณากรอกเลขเอกสาร");
    } else if (num == 0) {
      this.toastr.warning("แจ้งเตือน:ยังไม่ได้เลือกข้อมูลรายการลงวันที่จ่าย");
    } else {
      this.loadingdetail = true;
      this.dataAdd.opt = 'insert';
      //this.applyLocale('thBeLocale');
      //this.dataAdd.DATENOWP2 = this.datenow(this.dataAdd.DATENOWP1);
      this.dataAdd.DATENOWP1 = this.datenow(this.dataAdd.DATENOWP);
      this.apiService
        .getdata(this.dataAdd, this.url)
        .pipe(first())
        .subscribe(
          (data: any) => {
            if (data.status == '1') {
              this.loadingdetail = null;
              this.dataAdd.FNEXPENSES_STEP = '';
              this.fetchdatalist();
             // this.fetchdatalistapp();
              this.toastr.success("แจ้งเตือน:บันทึกข้อมูลเรียบร้อย ");
               document.getElementById("ModalClose")?.click();
              this.clickshow = null;
              this.dataAdd.FNEXACCPAYDATE_NUMBER1 = '';
              this.dataAdd.FNEXACCPAYDATE_NOTE1 = '';
            }
          });
    }
  }
  checkall() {
    if (this.dataAdd.checkall == true) {
      for (let i = 0; i < this.datalist.length; i++) {
        this.dataAdd.check[i] = false;
      }
    } else {
      for (let i = 0; i < this.datalist.length; i++) {
        this.dataAdd.check[i] = true;
        //this.dataAdd.MONEY[i] =0;
      }
    }
  }
  updatedata() {
    if ((this.dataAdd.FNEXACCPAYDATE_NUMBER == '' || this.dataAdd.FNEXACCPAYDATE_MONEY == '')) {
      if (this.dataAdd.FNEXACCPAYDATE_NUMBER == '') {
        this.toastr.warning("แจ้งเตือน:กรุณากรอกเลขเอกสาร");
      }
      if (this.dataAdd.FNEXACCPAYDATE_MONEY == '') {
        this.toastr.warning("แจ้งเตือน:กรุณากรอกจำนวนเงิน");
      }

    } else {
      this.dataAdd.DATENOWP1 = this.datenow(this.dataAdd.DATENOWP);
      this.dataAdd.opt = "update";
      this.apiService
        .getupdate(this.dataAdd, this.url)
        .pipe(first())
        .subscribe((data: any) => {
          //console.log(data.status);       
          if (data.status == 1) {
            this.fetchdatalistapp();
            //this.fetchdatalist();
            this.toastr.success("แจ้งเตือน:แก้ไขข้อมูลเรียบร้อยแล้ว");
            document.getElementById("ModalClose")?.click();
          }
        });
    }
  }
  showinput() {
    this.rowpbi = 1;
    this.rowpbu = '';
  }
  showsec() {
    this.clickshow = true;
    
  }
  fetchclose() {
    this.clickshow = null;
  }
  // ฟังก์ชันสำหรับการลบข้อมูล
  deleteData(id: any) {
    this.dataAdd.opt = "delete";
    this.dataAdd.id = id;
    Swal.fire({
      title: 'ต้องการลบข้อมูล?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'ตกลง',
      cancelButtonText: 'ยกเลิก',
    }).then((result) => {
      if (result.value) {
        this.apiService
          .getdata(this.dataAdd, this.url)
          .pipe(first())
          .subscribe((data: any) => {
            if (data.status == 1) {
              Swal.fire('ลบข้อมูล!', 'ลบข้อมูลเรียบร้อยแล้ว', 'success');
              this.fetchdatalistapp();
            }
          });
      } else if (result.dismiss === Swal.DismissReason.cancel) {
        Swal.fire('ยกเลิก', 'ยกเลิกการลบข้อมูล', 'error');
      }
    });
  }
  exportexcel(): void {
    /* pass here the table id */
    let element = document.getElementById('excel-table');
    const ws: XLSX.WorkSheet = XLSX.utils.table_to_sheet(element);

    /* generate workbook and add the worksheet */
    const wb: XLSX.WorkBook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');

    /* save to file */
    XLSX.writeFile(wb, this.fileName);

  }
  onTableDataChange(event: any) {
    this.page = event;
    this.fetchdatalist();
  }


  onTableSizeChange(event: any): void {
    this.tableSize = event.target.value;
    this.page = 1;
    this.fetchdatalist();
  }

  ngAfterViewInit(): void {
    this.updateScrollWidth();
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => {
        this.updateScrollWidth();
      });
      if (this.tableContainer && this.tableContainer.nativeElement) {
        this.resizeObserver.observe(this.tableContainer.nativeElement);
      }
    }
  }

  ngAfterViewChecked(): void {
    this.updateScrollWidth();
  }

  ngOnDestroy(): void {
    if (this.searchTimer) {
      clearTimeout(this.searchTimer);
    }
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
    }
  }

  onPaySearchChange(): void {
    if (this.searchTimer) {
      clearTimeout(this.searchTimer);
    }
    this.searchTimer = setTimeout(() => {
      this.fetchdatalist();
    }, 300);
  }

  clearPaySearch(): void {
    if (this.searchTimer) {
      clearTimeout(this.searchTimer);
    }
    this.dataAdd.FNEXPENSES_STEP = '';
    this.fetchdatalist();
  }

  clearAppSearch(): void {
    this.searchTerm = '';
  }

  sortByApp(column: string): void {
    if (this.appSortColumn === column) {
      this.appSortDirection = this.appSortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.appSortColumn = column;
      this.appSortDirection = 'asc';
    }
  }

  getAppSortIcon(column: string): string {
    if (this.appSortColumn !== column) {
      return 'fa-sort sort-icon-idle';
    }
    return this.appSortDirection === 'asc' ? 'fa-sort-up sort-icon-active' : 'fa-sort-down sort-icon-active';
  }

  sortByPay(column: string): void {
    if (this.paySortColumn === column) {
      this.paySortDirection = this.paySortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.paySortColumn = column;
      this.paySortDirection = 'asc';
    }
  }

  getPaySortIcon(column: string): string {
    if (this.paySortColumn !== column) {
      return 'fa-sort sort-icon-idle';
    }
    return this.paySortDirection === 'asc' ? 'fa-sort-up sort-icon-active' : 'fa-sort-down sort-icon-active';
  }

  get filteredAppList(): any[] {
    if (!Array.isArray(this.datalistapp)) {
      return [];
    }
    const q = String(this.searchTerm || '').trim().toLowerCase();
    const result = q
      ? this.datalistapp.filter((item: any) =>
          [
            item?.FACULTY_TNAME,
            item?.FNEXPENSES_TITLE,
            item?.PLINCOME_NAME,
            item?.CRPART_TNAME,
            item?.PLMONEYPAY_NAME,
            item?.PLSUBMONEYPAY_NAME,
            item?.PLGPRODUCT_SHORTNAME,
            item?.FRACC_CODE,
            item?.FRACC_TNAME,
            item?.FNEXPENSES_STEP,
            item?.FNEXPENSES_MDATE1,
            item?.FNEXACC_DEKA,
            item?.FNEXACC_TYPE,
            item?.FNEXACC_NUMBER,
            item?.FNEXACCPAYDATE_DATEPD1,
            item?.FNEXACCPAYDATE_TYPE,
            item?.FNEXACCPAYDATE_NUMBER,
            item?.FNEXACCPAYDATE_MONEY,
            item?.FNEXACCPAYDATE_NOTE
          ].some((v) => String(v ?? '').toLowerCase().includes(q))
        )
      : this.datalistapp;

    if (!this.appSortColumn) {
      return result;
    }
    const dir = this.appSortDirection === 'asc' ? 1 : -1;
    return [...result].sort((a: any, b: any) => {
      const av = a?.[this.appSortColumn] ?? '';
      const bv = b?.[this.appSortColumn] ?? '';
      if (this.appSortColumn === 'FNEXACCPAYDATE_MONEY') {
        const an = Number(String(av).replace(/,/g, '')) || 0;
        const bn = Number(String(bv).replace(/,/g, '')) || 0;
        return (an - bn) * dir;
      }
      return String(av).localeCompare(String(bv), 'th') * dir;
    });
  }

  get sortedPayList(): any[] {
    if (!Array.isArray(this.datalist)) {
      return [];
    }
    if (!this.paySortColumn) {
      return this.datalist;
    }
    const dir = this.paySortDirection === 'asc' ? 1 : -1;
    return [...this.datalist].sort((a: any, b: any) => {
      const av = a?.[this.paySortColumn] ?? '';
      const bv = b?.[this.paySortColumn] ?? '';
      if (this.paySortColumn === 'FNEXPENSES_RMONEY') {
        const an = Number(String(av).replace(/,/g, '')) || 0;
        const bn = Number(String(bv).replace(/,/g, '')) || 0;
        return (an - bn) * dir;
      }
      return String(av).localeCompare(String(bv), 'th') * dir;
    });
  }

  get selectedCount(): number {
    if (!Array.isArray(this.dataAdd.check)) {
      return 0;
    }
    return this.dataAdd.check.filter(Boolean).length;
  }

  @HostListener('window:resize')
  onWindowResize(): void {
    this.updateScrollWidth();
  }

  onTopScroll(): void {
    if (this.isSyncingScroll) return;
    this.isSyncingScroll = true;
    if (this.tableContainer && this.topScrollContainer) {
      this.tableContainer.nativeElement.scrollLeft = this.topScrollContainer.nativeElement.scrollLeft;
    }
    requestAnimationFrame(() => {
      this.isSyncingScroll = false;
    });
  }

  onTableScroll(): void {
    if (this.isSyncingScroll) return;
    this.isSyncingScroll = true;
    if (this.topScrollContainer && this.tableContainer) {
      this.topScrollContainer.nativeElement.scrollLeft = this.tableContainer.nativeElement.scrollLeft;
    }
    requestAnimationFrame(() => {
      this.isSyncingScroll = false;
    });
  }

  updateScrollWidth(): void {
    if (this.tableContainer && this.tableContainer.nativeElement) {
      const container = this.tableContainer.nativeElement;
      const table = container.querySelector('table');
      const width = table ? Math.max(table.scrollWidth, container.scrollWidth) : container.scrollWidth;
      if (width > 0 && Math.abs(this.tableScrollWidth - width) > 2) {
        this.tableScrollWidth = width;
      }
    }
  }

  resetScroll(): void {
    if (this.topScrollContainer && this.topScrollContainer.nativeElement) {
      this.topScrollContainer.nativeElement.scrollLeft = 0;
    }
    if (this.tableContainer && this.tableContainer.nativeElement) {
      this.tableContainer.nativeElement.scrollLeft = 0;
    }
  }
}
