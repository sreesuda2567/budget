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
import * as XLSX from 'xlsx-js-style';

@Component({
  selector: 'app-reportdekaapp',
  templateUrl: './reportdekaapp.component.html',
  styleUrls: ['./reportdekaapp.component.scss']
})
export class ReportdekaappComponent implements OnInit {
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
  searchTermDetail = '';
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
  dataIncome: any;
  url = '/acc3d/budget/report/reportdeka.php';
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
    this.dataAdd.FACULTY_CODE = '';
    this.dataAdd.PLINCOME_CODE = '';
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
      //รายการประเภทเงิน
        var Tablein = {
          "opt": "viewTable",
          "Table":"PLINCOME where PLINCOME_ASTATUS=1"
        }
        this.apiService
        .getdata(Tablein,this.url1)
        .pipe(first())
        .subscribe((data: any) => {
          this.dataIncome = data;
          this.dataAdd.PLINCOME_CODE = data[0].PLINCOME_CODE;
        // console.log(data[0].PLINCOME_CODE);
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
    this.dataAdd.opt = 'readAll';
    this.dataAdd.check = [];
    this.dataAdd.FNEXACC_CODE = [];
    this.dataAdd.FNEXACC_DETAIL = [];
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
        } else {
          this.rownum = null;
          this.loading = null;
          this.datalist = [];
          this.updateFilteredLists();
          this.toastr.warning('แจ้งเตือน:ไม่มีข้อมูล');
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
          item?.FNDEKA_DATE1,
          item?.FNDEKA_DEKA,
          item?.PLYEARBUDGET_CODE,
          item?.PLINCOMENAME_LIST,
          item?.PLGPRODUCT_LIST,
          item?.FNDEKA_REMARK,
          item?.FNEXPENSES_STEP_LIST,
          item?.FNEXPENSES_AMONEY_TOTAL,
          item?.FNDEKA_TAX,
          item?.FNDEKA_FINE,
          item?.FNEXPENSES_MDATE,
          item?.FNEXPENSES_NUMBER_LIST,
          item?.FNEXACCPAYDATE_DATEPD_LIST,
          item?.FNEXACCPAYDATE_NUMBER_LIST,
          item?.FNDEKA_NAME
        ];
        return values.some(val => String(val ?? '').toLowerCase().includes(term));
      });
    }

    if (this.sortColumn) {
      const col = this.sortColumn;
      const dir = this.sortDirection === 'asc' ? 1 : -1;

      result.sort((a: any, b: any) => {
        if (col === 'NET_AMOUNT') {
          const netA = (Number(a?.FNEXPENSES_AMONEY_TOTAL) || 0) - (Number(a?.FNDEKA_TAX) || 0) - (Number(a?.FNDEKA_FINE) || 0);
          const netB = (Number(b?.FNEXPENSES_AMONEY_TOTAL) || 0) - (Number(b?.FNDEKA_TAX) || 0) - (Number(b?.FNDEKA_FINE) || 0);
          return (netA - netB) * dir;
        }
        if (col === 'FNEXPENSES_AMONEY_TOTAL' || col === 'FNDEKA_TAX' || col === 'FNDEKA_FINE') {
          const numA = parseFloat(String(a?.[col] ?? '0').replace(/,/g, '')) || 0;
          const numB = parseFloat(String(b?.[col] ?? '0').replace(/,/g, '')) || 0;
          return (numA - numB) * dir;
        }
        if (col === 'FNDEKA_DATE1' || col === 'FNEXPENSES_MDATE' || col === 'FNEXACCPAYDATE_DATEPD_LIST') {
          return (this.parseThaiDate(a?.[col]) - this.parseThaiDate(b?.[col])) * dir;
        }
        const valA = String(a?.[col] ?? '');
        const valB = String(b?.[col] ?? '');
        return valA.localeCompare(valB, 'th') * dir;
      });
    }

    return result;
  }

exportexcel(): void {
    const element = document.getElementById('excel-table');
    const ws: XLSX.WorkSheet = XLSX.utils.table_to_sheet(element, { raw: true });
    const range = XLSX.utils.decode_range(ws['!ref']!);

    // ปรับความกว้างคอลัมน์
    const colWidths = [];
    for (let C = range.s.c; C <= range.e.c; ++C) {
      let max_width = 10;
      for (let R = range.s.r; R <= range.e.r; ++R) {
        const cell = ws[XLSX.utils.encode_cell({ c: C, r: R })];
        if (cell && cell.v != null) {
          const length = String(cell.v).toString().length;
          if (length > max_width) max_width = length;
        }
      }
      colWidths.push({ wch: max_width + 2 });
    }
    ws['!cols'] = colWidths;

    const numberCols = [10];

    for (let R = range.s.r; R <= range.e.r; ++R) {
      const isBoldRow = (R === 0);
      const isLastRow = R === range.e.r;

      for (let C = range.s.c; C <= range.e.c; ++C) {
        const cell_ref = XLSX.utils.encode_cell({ c: C, r: R });
        let cell = ws[cell_ref];
        if (!cell) {
          ws[cell_ref] = { t: 's', v: '' };
          cell = ws[cell_ref];
        }
        
        if (cell.t === 'z' || cell.v == null || (typeof cell.v === 'string' && cell.v.trim() === '')) {
          cell.t = 's';
          cell.v = '';
        }

        if (numberCols.includes(C) && R > 0) {
          if (cell.v && typeof cell.v === 'string') {
            const numVal = parseFloat(cell.v.replace(/,/g, ''));
            if (!isNaN(numVal)) {
              cell.v = numVal;
              cell.t = 'n';
            }
          }
        }

        const isNumber = numberCols.includes(C) && cell.t === 'n';

        let horizontalAlign: "left" | "center" | "right" = "left";
        if (R === 0 ) {
          horizontalAlign = "center";
        } else if (C === 0) {
          horizontalAlign = "center";
        } else if (numberCols.includes(C)) {
          horizontalAlign = "right";
        }

        const baseStyle: any = {
          alignment: {
            horizontal: horizontalAlign,
            vertical: "center",
            wrapText: true,
          },
          border: {
            top: { style: "thin", color: { rgb: "000000" } },
            bottom: { style: "thin", color: { rgb: "000000" } },
            left: { style: "thin", color: { rgb: "000000" } },
            right: { style: "thin", color: { rgb: "000000" } },
          },
        };

        // ✅ ใส่ font ตัวหนา
        if (isBoldRow) {
          baseStyle.font = {
            bold: true,
            color: { rgb: '000000' },
          };
        }

        // ✅ ใส่สีหัวตาราง (แถว 2)
        if (R === 0 ) {
          baseStyle.fill = {
            patternType: "solid",
            fgColor: { rgb: "5084f2" },
          };
        }


        // ✅ ใส่ format ตัวเลข
        if (isNumber) {
          baseStyle.numFmt = '#,##0.00';
        }

        cell.s = baseStyle;
      }
    }

    const wb: XLSX.WorkBook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
    XLSX.writeFile(wb, this.fileName || 'รายงาน.xlsx');
  }

  fetchdataexpen(FNDEKA_CODE:any){ 
    this.dataAdd.FNDEKA_CODE=FNDEKA_CODE;
    this.dataAdd.opt = 'reportexpen'; 
    this.datalistdetail=null;
    this.loadingdetail=true;
    this.apiService
      .getdata(this.dataAdd,this.url)
      .pipe(first())
      .subscribe((data: any) => {
        if(data.status==1){
       this.datalistdetail = data.data;
       this.loadingdetail=null; 
        }else{
          this.loadingdetail=null;
           this.toastr.warning("แจ้งเตือน:ไม่มีข้อมูล");
           this.datalistdetail= data.data; 
        }
       });
  
   }

}
