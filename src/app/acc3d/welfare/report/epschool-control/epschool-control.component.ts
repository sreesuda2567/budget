import { Component, OnInit, ElementRef, HostListener, ViewChild } from '@angular/core';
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
import * as XLSX from 'xlsx-js-style';
import Swal from 'sweetalert2';
@Component({
  selector: 'app-epschool-control',
  templateUrl: './epschool-control.component.html',
  styleUrls: ['./epschool-control.component.scss']
})
export class EpschoolControlComponent implements OnInit {
  title = 'angular-app';
  fileName = 'ทะเบียนคุมเงินสวัสดิการการศึกษาบุตร.xlsx';
  userList = [{}]

  dataYear: any;
  dataCam: any;
  dataFac: any;
  datalist: any;
  loading: any;
  loadingdetail: any;
  dataAdd: any = { };
  clickshow: any;
  searchTerm: string = '';
  sortColumn: string = '';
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
  url = "/acc3d/welfare/report/epschool_control.php";
  url1 = "/acc3d/welfare/userpermission.php";
  keyword = 'name';
  datacomplete = [];
  number: any = [1, 2, 3];
  constructor(
    private tokenStorage: TokenStorageService,
    private apiService: ApiPdoService,
    private toastr: ToastrService,
    private route: ActivatedRoute,
    private router: Router,
    private eRef: ElementRef,
    private formBuilder: FormBuilder,
    private localeService: BsLocaleService,
  ) { }

  ngOnInit(): void {
    this.localeService.use(this.locale);
    this.dataAdd.citizen = this.tokenStorage.getUser().citizen;
    this.dataAdd.STAFFTYPE_ID = '';
    this.dataAdd.PLTYPE = '1';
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
            this.fetchdataCam();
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
      });
      var Tablesub = {
        "opt": "viewSTAFFTYPE"
      }
      // console.log(Tablesub);
      this.apiService
        .getdata(Tablesub, this.url1)
        .pipe(first())
        .subscribe((data: any) => {
          this.dataStafftype = data;
          this.dataAdd.STAFFTYPE_ID = '';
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
    this.datalist = [];
    this.filteredList = [];
    this.sortColumn = '';
    this.sortDirection = 'asc';
    this.dataAdd.opt = "readAll";
    this.apiService
      .getdata(this.dataAdd, this.url)
      .pipe(first())
      .subscribe((data: any) => {
        this.loading = null;
        if (data && data.status == '1' && Array.isArray(data.data)) {
          this.datalist = data.data;
          this.dataAdd.CAMPUS_NAME = data.CAMPUS_NAME;
          this.dataAdd.PLINCOME_NAME = data.PLINCOME_NAME;
          this.rownum = 1;
        } else {
          this.rownum = null;
          this.datalist = Array.isArray(data?.data) ? data.data : [];
          this.toastr.warning("แจ้งเตือน:ไม่มีข้อมูล");
        }
        this.updateFilteredList();
      });
  }
  exportexcel(): void {
    const element = document.getElementById('excel-table');
    if (!element) {
      this.toastr.warning("ไม่พบตารางข้อมูลสำหรับส่งออก");
      return;
    }

    const ws: XLSX.WorkSheet = XLSX.utils.table_to_sheet(element, { raw: true });
    const range = XLSX.utils.decode_range(ws['!ref']!);

    // ปรับความกว้างคอลัมน์อัตโนมัติ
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
      colWidths.push({ wch: Math.min(Math.max(max_width + 4, 10), 60) });
    }
    ws['!cols'] = colWidths;

    const isBudgetYear = this.dataAdd.PLTYPE == '2';
    const numberCols = isBudgetYear ? [6] : [10, 13];
    const centerCols = isBudgetYear ? [0, 3] : [0, 3, 7, 11, 12, 14, 15];

    for (let R = range.s.r; R <= range.e.r; ++R) {
      const isHeader = (R === 0);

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

        // แปลงคอลัมน์ตัวเลขเงินให้เป็น number
        if (numberCols.includes(C) && R > 0) {
          if (cell.v && typeof cell.v === 'string') {
            const numVal = parseFloat(cell.v.replace(/,/g, ''));
            if (!isNaN(numVal)) {
              cell.v = numVal;
              cell.t = 'n';
            }
          }
        }

        // แปลงคอลัมน์ลำดับ ให้เป็น number ถ้าเป็นตัวเลข
        if (C === 0 && R > 0) {
          if (cell.v && typeof cell.v === 'string') {
            const intVal = parseInt(cell.v.replace(/,/g, ''), 10);
            if (!isNaN(intVal)) {
              cell.v = intVal;
              cell.t = 'n';
            }
          }
        }

        const isNumber = numberCols.includes(C) && cell.t === 'n';

        let horizontalAlign: "left" | "center" | "right" = "left";
        if (R === 0) {
          horizontalAlign = "center";
        } else if (centerCols.includes(C)) {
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

        // สไตล์หัวตาราง (แถว 0) - ตัวหนา, สีพื้นหลังฟ้า bg-info
        if (isHeader) {
          baseStyle.font = {
            bold: true,
            color: { rgb: '000000' },
          };
          baseStyle.fill = {
            patternType: "solid",
            fgColor: { rgb: "5BC0DE" },
          };
        }

        // รูปแบบตัวเลขเงิน #,##0.00
        if (isNumber) {
          baseStyle.numFmt = '#,##0.00';
        }

        cell.s = baseStyle;
      }
    }

    const sheetName = isBudgetYear ? 'ปีงบประมาณ' : 'ปีการศึกษา';
    const wb: XLSX.WorkBook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, sheetName);
    XLSX.writeFile(wb, this.fileName || 'ทะเบียนคุมเงินสวัสดิการการศึกษาบุตร.xlsx');
  }
  onSearchChange(): void {
    this.updateFilteredList();
  }
  clearSearch(): void {
    this.searchTerm = '';
    this.updateFilteredList();
  }
  sortBy(column: string): void {
    if (this.sortColumn === column) {
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      this.sortColumn = column;
      this.sortDirection = 'asc';
    }
    this.updateFilteredList();
  }
  getSortIcon(column: string): string {
    if (this.sortColumn !== column) {
      return 'fa-sort';
    }
    return this.sortDirection === 'asc' ? 'fa-sort-up' : 'fa-sort-down';
  }
  private parseDateValue(value: any): number {
    if (!value) {
      return 0;
    }
    const raw = String(value).trim();
    if (!raw) {
      return 0;
    }
    const leading = raw.split(/\s*-\s*/)[0].trim();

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

    const slashMatch = leading.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?/);
    if (slashMatch) {
      const day = Number(slashMatch[1]);
      const month = Number(slashMatch[2]) - 1;
      let year = Number(slashMatch[3]);
      if (year >= 2400) {
        year -= 543;
      }
      const hour = Number(slashMatch[4] || 0);
      const min = Number(slashMatch[5] || 0);
      const sec = Number(slashMatch[6] || 0);
      return new Date(year, month, day, hour, min, sec).getTime();
    }

    const thaiMatch = leading.match(/^(\d{1,2})\s+([^\s\d]+)\s+(\d{4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?/);
    if (thaiMatch && thaiMonths[thaiMatch[2]] !== undefined) {
      const day = Number(thaiMatch[1]);
      const month = thaiMonths[thaiMatch[2]];
      let year = Number(thaiMatch[3]);
      if (year >= 2400) {
        year -= 543;
      }
      const hour = Number(thaiMatch[4] || 0);
      const min = Number(thaiMatch[5] || 0);
      const sec = Number(thaiMatch[6] || 0);
      return new Date(year, month, day, hour, min, sec).getTime();
    }

    const parsed = Date.parse(leading);
    return isNaN(parsed) ? 0 : parsed;
  }
  updateFilteredList(): void {
    const source = Array.isArray(this.datalist) ? this.datalist : [];
    const keyword = (this.searchTerm || '').toString().trim().toLowerCase();

    let result = source.filter((item: any) => {
      if (!keyword) {
        return true;
      }
      return Object.values(item || {}).some((val: any) =>
        val !== null && val !== undefined && String(val).toLowerCase().includes(keyword)
      );
    });

    if (this.sortColumn) {
      const col = this.sortColumn;
      const dir = this.sortDirection === 'asc' ? 1 : -1;
      const numericCols = ['FEDUCAPIO_RMONEY1', 'FEDUCAPIO_RMONEY2', 'FEDUCAPIO_YEAR'];
      const dateCols = ['date1', 'date2'];
      result = [...result].sort((a: any, b: any) => {
        if (numericCols.includes(col)) {
          const numA = Number(String(a?.[col] || 0).replace(/,/g, '')) || 0;
          const numB = Number(String(b?.[col] || 0).replace(/,/g, '')) || 0;
          return (numA - numB) * dir;
        }
        if (dateCols.includes(col)) {
          return (this.parseDateValue(a?.[col]) - this.parseDateValue(b?.[col])) * dir;
        }
        const valA = String(a?.[col] ?? '');
        const valB = String(b?.[col] ?? '');
        return valA.localeCompare(valB, 'th', { numeric: true }) * dir;
      });
    }

    this.filteredList = result;
  }
}
