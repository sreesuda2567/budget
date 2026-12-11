import { Component, OnInit, OnDestroy, ElementRef } from '@angular/core';
import { ApiPdoService } from '../../../../_services/api-pui.service';
import { TokenStorageService } from '../../../../_services/token-storage.service';
import { first } from 'rxjs/operators';
import { ToastrService } from 'ngx-toastr';
import { Router, ActivatedRoute } from '@angular/router';
import { FormBuilder } from '@angular/forms';
import { BsLocaleService } from 'ngx-bootstrap/datepicker';
import { listLocales } from 'ngx-bootstrap/chronos';
import * as XLSX from 'xlsx-js-style';
import Swal from 'sweetalert2';

@Component({
  selector: 'app-rqpayment',
  templateUrl: './rqpayment.component.html',
  styleUrls: ['./rqpayment.component.scss']
})
export class RqpaymentComponent implements OnInit, OnDestroy {
  title = 'angular-app';
  fileName = 'report.xlsx';
  userList = [{}];

  dataYear: any;
  dataCam: any;
  datalist: any;
  datalistdetail: any;
  loading: any;
  loadingdetail: any;
  dataAdd: any = { List: [] };
  clickshow: any;
  datalistdetailmoney: any;
  searchTerm: any = '';
  show: any;
  dataFac: any;
  dataCrpart: any;
  dataPro: any;
  datarstatus: any;
  dataIncome: any[] = [];
  dataSubplmoneypay: any;
  dataPlmoneypay: any;
  numrow: any;
  locale = 'th-be';
  locales = listLocales();
  Momoney = 0;
  Mamoney = 0;
  Mcmoney = 0;
  Mrmoney = 0;
  rownum: any;
  rowpbi: any;
  rowpbu: any;
  data3d: any;
  data3d2: any;
  page = 1;
  count = 0;
  tableSize = 20;
  tableSizes = [20, 30, 40];
  url = '/acc3d/budget/approve/rqpayment.php';
  url1 = '/acc3d/budget/userpermission.php';

  private campusLoaded = false;
  private yearLoaded = false;
  private loadingIncome = false;
  private searchTimer: any = null;
  private expenseSearchTimer: any = null;
  sortColumn = '';
  sortDirection: 'asc' | 'desc' = 'asc';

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
    this.dataAdd.citizen = this.tokenStorage.getUser().citizen;
    this.dataAdd.date_type = 'FNEXPENSES_DATE';
    this.dataAdd.PLSUBMONEYPAY_CODE = '';
    this.dataAdd.PLINCOME_CODE2 = '1';
    this.dataAdd.DATENOWS = '';
    this.dataAdd.DATENOWT = '';
    this.dataAdd.search = '';
    this.fetchdata();
  }

  ngOnDestroy(): void {
    if (this.searchTimer) {
      clearTimeout(this.searchTimer);
    }
    if (this.expenseSearchTimer) {
      clearTimeout(this.expenseSearchTimer);
    }
  }

  private tryInitialLoad(): void {
    if (this.campusLoaded && this.yearLoaded) {
      this.fetchdatalist();
    }
  }

  fetchdata() {
    this.campusLoaded = false;
    this.yearLoaded = false;

    const varP = {
      opt: 'viewp',
      citizen: this.tokenStorage.getUser().citizen
    };
    this.apiService.getdata(varP, this.url1)
      .pipe(first())
      .subscribe((data: any) => {
        this.datarstatus = data;
        this.dataAdd.PRIVILEGE_RSTATUS = data?.[0]?.PRIVILEGE_RSTATUS || '';
        const varN = {
          opt: 'viewcam',
          citizen: this.tokenStorage.getUser().citizen,
          PRIVILEGERSTATUS: this.dataAdd.PRIVILEGE_RSTATUS
        };
        this.apiService
          .getdata(varN, this.url1)
          .pipe(first())
          .subscribe((datacam: any) => {
            this.dataCam = datacam;
            this.dataAdd.CAMPUS_CODE = datacam?.[0]?.CAMPUS_CODE || '';
            this.campusLoaded = true;
            this.fetchdataCam();
            this.tryInitialLoad();
          });
      });

    this.apiService
      .getdata({ opt: 'viewyear' }, this.url1)
      .pipe(first())
      .subscribe((data: any) => {
        this.dataYear = data;
        if (data?.length > 0) {
          this.dataAdd.PLYEARBUDGET_CODE = data[0].PLYEARBUDGET_CODE;
          this.dataAdd.PLYEARBUDGET_CODE2 = data[0].PLYEARBUDGET_CODE;
        }
        this.yearLoaded = true;
        this.tryInitialLoad();
      });

    this.fetchIncome();
  }

  fetchIncome(retry: boolean = true): void {
    if (this.loadingIncome) {
      return;
    }
    this.loadingIncome = true;
    this.apiService
      .getdata({ opt: 'viewIncome' }, this.url)
      .pipe(first())
      .subscribe((data: any) => {
        this.loadingIncome = false;
        if (Array.isArray(data) && data.length > 0) {
          this.dataIncome = data;
          if (!this.dataAdd.PLINCOME_CODE) {
            this.dataAdd.PLINCOME_CODE = this.dataAdd.PLINCOME_CODE2 == '1' ? '01' : '02';
          }
        } else if (retry) {
          setTimeout(() => this.fetchIncome(false), 500);
        }
      }, () => {
        this.loadingIncome = false;
        if (retry) {
          setTimeout(() => this.fetchIncome(false), 500);
        }
      });
  }

  fetchdataCam() {
    this.dataFac = null;
    const payload = {
      ...this.dataAdd,
      opt: 'viewfacreport'
    };
    this.apiService
      .getdata(payload, this.url1)
      .pipe(first())
      .subscribe((data: any) => {
        this.dataFac = data;
        if (this.dataAdd.CAMPUS_CODE != '' && data?.length > 0) {
          this.dataAdd.FACULTY_CODE = data[0].FACULTY_CODE;
        } else {
          this.dataAdd.FACULTY_CODE = '';
        }
      });
  }

  onCampusChange(): void {
    this.page = 1;
    this.fetchdataCam();
    this.fetchdatalist();
  }

  onFilterChange(): void {
    this.page = 1;
    this.fetchdatalist();
  }

  onSearchChange(): void {
    if (this.searchTimer) {
      clearTimeout(this.searchTimer);
    }
    this.searchTimer = setTimeout(() => {
      this.page = 1;
      this.fetchdatalist();
    }, 300);
  }

  clearSearch(): void {
    if (this.searchTimer) {
      clearTimeout(this.searchTimer);
    }
    this.searchTerm = '';
    this.page = 1;
    this.fetchdatalist();
  }

  onExpenseSearch(): void {
    if (this.expenseSearchTimer) {
      clearTimeout(this.expenseSearchTimer);
    }
    this.expenseSearchTimer = setTimeout(() => {
      this.Passetsearch();
    }, 300);
  }

  private hasValidMoney(val: any): boolean {
    const clean = String(val ?? '').replace(/,/g, '').trim();
    const num = Number(clean);
    return clean !== '' && !isNaN(num) && num > 0;
  }

  insertdata() {
    if (!String(this.dataAdd.FNDEKA_REMARK || '').trim()) {
      this.toastr.warning('แจ้งเตือน:กรุณาระบุเรื่อง');
    } else if (!String(this.dataAdd.FNPAYMENT_CREDITOR || '').trim()) {
      this.toastr.warning('แจ้งเตือน:กรุณาระบุเจ้าหนี้');
    } else if (!this.hasValidMoney(this.dataAdd.FNPAYMENT_MONEY)) {
      this.toastr.warning('แจ้งเตือน:กรุณาระบุจำนวนเงิน');
    } else {
      const payload = { ...this.dataAdd, opt: 'insert' };
      this.apiService
        .getdata(payload, this.url)
        .pipe(first())
        .subscribe((data: any) => {
          if (data.status == 1) {
            this.toastr.success('แจ้งเตือน:เพิ่มข้อมูลเรียบร้อยแล้ว');
            this.fetchdatalist();
            document.getElementById('ModalClose')?.click();
          } else {
            this.toastr.error(data.message || 'ไม่สามารถเพิ่มข้อมูลได้');
          }
        }, (err: any) => {
          this.toastr.error(err?.error?.message || 'เกิดข้อผิดพลาดในการเพิ่มข้อมูล');
        });
    }
  }

  updatedata() {
    if (!String(this.dataAdd.FNDEKA_REMARK || '').trim()) {
      this.toastr.warning('แจ้งเตือน:กรุณาระบุเรื่อง');
    } else if (!String(this.dataAdd.FNPAYMENT_CREDITOR || '').trim()) {
      this.toastr.warning('แจ้งเตือน:กรุณาระบุเจ้าหนี้');
    } else if (!this.hasValidMoney(this.dataAdd.FNPAYMENT_MONEY)) {
      this.toastr.warning('แจ้งเตือน:กรุณาระบุจำนวนเงิน');
    } else {
      const payload = { ...this.dataAdd, opt: 'update' };
      this.apiService
        .getupdate(payload, this.url)
        .pipe(first())
        .subscribe((data: any) => {
          if (data.status == 1) {
            this.toastr.success('แจ้งเตือน:แก้ไขข้อมูลเรียบร้อยแล้ว');
            this.fetchdatalist();
            document.getElementById('ModalClose')?.click();
          } else {
            this.toastr.error(data.message || 'ไม่สามารถแก้ไขข้อมูลได้');
          }
        }, (err: any) => {
          this.toastr.error(err?.error?.message || 'เกิดข้อผิดพลาดในการแก้ไขข้อมูล');
        });
    }
  }

  Passetsearch() {
    const payload = {
      opt: 'searchExpenses',
      PLYEARBUDGET_CODE2: this.dataAdd.PLYEARBUDGET_CODE2 || '',
      FACULTY_CODE: this.dataAdd.FACULTY_CODE || '',
      PLINCOME_CODE: this.dataAdd.PLINCOME_CODE || '',
      search: this.dataAdd.search || ''
    };
    this.apiService
      .getdata(payload, this.url)
      .pipe(first())
      .subscribe((data: any) => {
        this.data3d = data.data;
      });
  }

  fetchdatalistcr() {
    this.dataAdd.CRPART_ID = '';
    this.dataAdd.opt = 'viewCRPART';
    this.apiService
      .getdata(this.dataAdd, this.url1)
      .pipe(first())
      .subscribe((data: any) => {
        this.dataCrpart = data;
      });
  }

  fetchdataSubplmoneypay() {
    this.dataAdd.opt = 'viewSUBPLMONEYPAY';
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
    const mm = datenow.getMonth() + 1;
    const dd = datenow.getDate();
    return yyyy + '-' + mm + '-' + dd;
  }

  showinput() {
    this.rowpbi = 1;
    this.rowpbu = '';
  }

  setshowbti() {
    if (!Array.isArray(this.dataIncome) || this.dataIncome.length === 0) {
      this.fetchIncome();
    }
    this.data3d = null;
    this.data3d2 = null;
    this.dataAdd.List = [];
    this.dataAdd.SelectList = [];
    this.dataAdd.PickList = [];
    this.dataAdd.FNDEKA_REMARK = '';
    this.dataAdd.FNPAYMENT_CREDITOR = '';
    this.dataAdd.FNDEKA_RSTATUS = '1';
    this.dataAdd.FNPAYMENT_NAME = '';
    this.dataAdd.FNPAYMENT_MONEY = '';
    this.dataAdd.search = '';
  }

  fetchdatalist() {
    if (this.dataAdd.DATENOWS != '') {
      this.applyLocale('thBeLocale');
      this.dataAdd.DATENOWS1 = this.datenow(this.dataAdd.DATENOWS);
      this.dataAdd.DATENOWT2 = this.datenow(this.dataAdd.DATENOWT);
    } else {
      this.dataAdd.DATENOWS1 = '';
      this.dataAdd.DATENOWT2 = '';
    }
    this.loading = true;
    this.datalist = null;
    const payload = {
      opt: 'readAll',
      PLYEARBUDGET_CODE: this.dataAdd.PLYEARBUDGET_CODE || '',
      CAMPUS_CODE: this.dataAdd.CAMPUS_CODE || '',
      PLINCOME_CODE2: this.dataAdd.PLINCOME_CODE2 || '1',
      page: this.page,
      pageSize: this.tableSize,
      searchTerm: (this.searchTerm || '').trim()
    };
    this.apiService
      .getdata(payload, this.url)
      .pipe(first())
      .subscribe((data: any) => {
        if (data.status == '1') {
          this.datalist = data.data;
          this.count = Number(data.total || data.data?.length || 0);
          this.dataAdd.CAMPUS_NAME = data.CAMPUS_NAME;
          this.dataAdd.PLINCOME_NAME = data.PLINCOME_NAME;
          this.loading = null;
          this.rownum = 1;
        } else {
          this.rownum = null;
          this.loading = null;
          this.count = 0;
          this.datalist = data.data;
          this.toastr.warning('แจ้งเตือน:ไม่มีข้อมูล');
        }
      }, () => {
        this.loading = null;
        this.count = 0;
      });
    if (this.dataAdd.PLINCOME_CODE2 == '1') {
      this.dataAdd.PLINCOME_CODE = '01';
    } else {
      this.dataAdd.PLINCOME_CODE = '02';
    }
  }

  deleteData(id: any) {
    Swal.fire({
      title: 'ต้องการลบข้อมูล?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'ตกลง',
      cancelButtonText: 'ยกเลิก',
    }).then((result) => {
      if (result.value) {
        this.apiService
          .getdata({ opt: 'delete', id }, this.url)
          .pipe(first())
          .subscribe((data: any) => {
            if (data.status == 1) {
              Swal.fire('ลบข้อมูล!', 'ลบข้อมูลเรียบร้อยแล้ว', 'success');
              this.fetchdatalist();
            } else {
              Swal.fire('ผิดพลาด', data.message || 'ไม่สามารถลบข้อมูลได้', 'error');
            }
          }, (err: any) => {
            Swal.fire('ผิดพลาด', err?.error?.message || 'ไม่มีสิทธิ์หรือเกิดข้อผิดพลาด', 'error');
          });
      } else if (result.dismiss === Swal.DismissReason.cancel) {
        Swal.fire('ยกเลิก', 'ยกเลิกการลบข้อมูล', 'error');
      }
    });
  }

  numberWithCommas(x: any) {
    const parts = x.toString().split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return parts.join('.');
  }

  editdata(id: any) {
    this.setshowbti();
    this.dataAdd.FNDEKA_CODE = id;
    this.apiService
      .getById(id, this.url)
      .pipe(first())
      .subscribe((data: any) => {
        if (!data?.data?.length) {
          this.toastr.warning('ไม่พบข้อมูล');
          return;
        }
        this.data3d2 = data.data2 || [];
        this.dataAdd.FNDEKA_REMARK = data.data[0].FNPAYMENT_REMARK;
        this.dataAdd.FNPAYMENT_CREDITOR = data.data[0].FNPAYMENT_CREDITOR;
        this.dataAdd.FNDEKA_RSTATUS = data.data[0].FNPAYMENT_RSTATUS;
        this.dataAdd.FNPAYMENT_NAME = data.data[0].FNPAYMENT_NAME;
        this.dataAdd.FNPAYMENT_MONEY = this.numberWithCommas(Number(data.data[0].FNPAYMENT_MONEY).toFixed(2));
        for (let i = 0; i < this.data3d2.length; i++) {
          this.dataAdd.List.push(this.data3d2[i].id);
        }
      });
    this.rowpbi = null;
    this.rowpbu = true;
  }

  removeItemsById(arr: any, id: any) {
    if (!Array.isArray(arr)) return;
    for (let i = arr.length - 1; i >= 0; i--) {
      if (arr[i].id == id) {
        arr.splice(i, 1);
      }
    }
  }

  addIt() {
    const selectedItems = Array.isArray(this.dataAdd.SelectList)
      ? this.dataAdd.SelectList
      : [this.dataAdd.SelectList];

    if (!this.data3d2) this.data3d2 = [];
    if (!this.dataAdd.List) this.dataAdd.List = [];
    if (!Array.isArray(this.data3d)) return;

    for (const selectedId of selectedItems) {
      const personData = this.data3d.find((p: any) => p.id === selectedId);
      if (personData) {
        const exists = this.data3d2.some((p: any) => p.id === selectedId);
        if (!exists) {
          this.data3d2.push(personData);
        }
        this.removeItemsById(this.data3d, selectedId);
        if (!this.dataAdd.List.includes(selectedId)) {
          this.dataAdd.List.push(selectedId);
        }
      }
    }

    this.dataAdd.SelectList = [];
    this.dataAdd.FNPAYMENT_MONEY = this.sumSelectedMoney;
  }

  delIt() {
    const selectedItems = Array.isArray(this.dataAdd.PickList)
      ? this.dataAdd.PickList
      : [this.dataAdd.PickList];

    if (!Array.isArray(this.data3d2)) return;
    if (!Array.isArray(this.dataAdd.List)) this.dataAdd.List = [];

    for (const selectedId of selectedItems) {
      const removedItem = this.data3d2.find((p: any) => p.id === selectedId);
      this.removeItemsById(this.data3d2, selectedId);

      const listIndex = this.dataAdd.List.indexOf(selectedId);
      if (listIndex > -1) {
        this.dataAdd.List.splice(listIndex, 1);
      }

      if (removedItem && Array.isArray(this.data3d)) {
        const exists = this.data3d.some((p: any) => p.id === selectedId);
        if (!exists) {
          this.data3d.push(removedItem);
        }
      }
    }

    this.dataAdd.PickList = [];
    this.dataAdd.FNPAYMENT_MONEY = this.sumSelectedMoney;
  }

  showadd(id: any) {
    this.dataAdd.showde = id.target.value;
  }

  onTableDataChange(event: any) {
    this.page = event;
    this.fetchdatalist();
  }

  onTableSizeChange(sizeOrEvent: any): void {
    const val = sizeOrEvent?.target ? sizeOrEvent.target.value : sizeOrEvent;
    this.tableSize = Number(val) || 20;
    this.page = 1;
    this.fetchdatalist();
  }

  sortBy(column: string): void {
    if (this.sortColumn === column) {
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortColumn = column;
      this.sortDirection = 'asc';
    }
  }

  getSortIcon(column: string): string {
    if (this.sortColumn !== column) {
      return 'fa-sort sort-icon-idle';
    }
    return this.sortDirection === 'asc' ? 'fa-sort-up sort-icon-active' : 'fa-sort-down sort-icon-active';
  }

  get sortedList(): any[] {
    if (!Array.isArray(this.datalist)) {
      return [];
    }
    if (!this.sortColumn) {
      return this.datalist;
    }
    const dir = this.sortDirection === 'asc' ? 1 : -1;
    return [...this.datalist].sort((a: any, b: any) => {
      const av = a?.[this.sortColumn] ?? '';
      const bv = b?.[this.sortColumn] ?? '';
      if (this.sortColumn === 'FNPAYMENT_MONEY') {
        const an = Number(av) || 0;
        const bn = Number(bv) || 0;
        return (an - bn) * dir;
      }
      return String(av).localeCompare(String(bv), 'th') * dir;
    });
  }

  get displayStart(): number {
    return this.count === 0 ? 0 : (this.page - 1) * this.tableSize + 1;
  }

  get displayEnd(): number {
    return Math.min(this.page * this.tableSize, this.count);
  }

  getStatusClass(status: string): string {
    const text = String(status || '');
    if (text.includes('ยกเลิก') || text.includes('ไม่อนุมัติ')) {
      return 'status-danger';
    }
    if (text.includes('จ่าย') || text.includes('เสร็จ') || text.includes('อนุมัติ')) {
      return 'status-success';
    }
    if (text.includes('รอ') || text.includes('ตรวจ')) {
      return 'status-warning';
    }
    if (text.includes('ส่ง') || text.includes('ดำเนิน')) {
      return 'status-info';
    }
    return 'status-neutral';
  }

  get sumSelectedMoney(): number {
    if (!this.data3d2) return 0;
    return this.data3d2.reduce((sum: number, item: any) => sum + (parseFloat(item.FNEXPENSES_AMONEY) || 0), 0);
  }
}
