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
import { UploadfileserviceService } from '../../../../acc3d/_services/uploadfileservice.service';
import { PDFDocument } from 'pdf-lib';

@Component({
  selector: 'app-epschool-load',
  templateUrl: './epschool-load.component.html',
  styleUrls: ['./epschool-load.component.scss']
})
export class EpschoolLoadComponent implements OnInit {
  title = 'angular-app';
  fileName = 'report.xlsx';
  userList = [{}]

  dataYear: any;
  dataCam: any;
  dataFac: any;
  datalist: any;
  datalistdetail: any;
  datalistlink: any;
  loading: any;
  loadingdetail: any;
  dataNameb: any;
  dataAdd: any = { check: [], FEREIM_CODE: [], FEREIMDT_WMONEY: [], FEREIMDT_LINK: [] , FEREIMREC_LINK:[]};
  searchTerm: any;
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
  url = "/acc3d/welfare/load/epschool_load.php";
  url1 = "/acc3d/welfare/userpermission.php";
  page = 1;
  count = 0;
  number = 0;
  tableSize = 20;
  tableSizes = [10, 20, 30, 50, 100];
  rowpbi: any;
  rowpbu: any;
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
    private localeService: BsLocaleService,
    private sanitizer: DomSanitizer,
    private Uploadfiles: UploadfileserviceService
  ) { }

  ngOnInit(): void {
    this.localeService.use(this.locale);
    this.dataAdd.citizen = this.tokenStorage.getUser().citizen;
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
        this.fetchdataFac();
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
            this.fetchdatalist();
          });
      });

  }
  showinput() {
    this.rowpbi = 1;
    this.rowpbu = '';
  }
    fetchdatareport() {
    this.dataNameb = null;
    var varN1 = {
      "opt": "viewnamereportload",
      "citizen": this.tokenStorage.getUser().citizen,
      "FACULTY_CODE": this.dataAdd.FACULTY_CODE,
      "PRIVILEGE_RSTATUS": this.dataAdd.PRIVILEGE_RSTATUS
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
  fetchdataFac() {
    this.dataFac = null;
    this.dataAdd.opt = "viewfacloade";
    this.apiService
      .getdata(this.dataAdd, this.url1)
      .pipe(first())
      .subscribe((data: any) => {
        this.dataFac = data;
        this.dataAdd.FACULTY_CODE = data[0].FACULTY_CODE;
      });
  }
  fetchdataload() {
    this.datalistdetail = null;
    this.datalistlink = null;
    this.dataAdd.FEREIM_CODE = [];
    this.dataAdd.FEREIMDT_WMONEY = [];
    this.dataAdd.check = [];
    this.dataAdd.FEREIMDT_LINK = [];
    this.dataAdd.opt = "viewepschooload";
    this.apiService
      .getdata(this.dataAdd, this.url1)
      .pipe(first())
      .subscribe((data: any) => {
        if (data.status == '1') {
          this.datalistdetail = data.data;
          this.datalistlink = data.data2;
          for (let i = 0; i < this.datalistdetail.length; i++) {
            this.dataAdd.FEREIM_CODE[i] = this.datalistdetail[i].FEREIM_CODE;
            this.dataAdd.FEREIMDT_WMONEY[i] = this.datalistdetail[i].FEREIMDT_WMONEY;
            if(this.datalistdetail[i].FEPSTATE_CODE==''){
            this.dataAdd.check[i] = false;
            }
            if(this.datalistdetail[i].FEPSTATE_CODE=='1'){
              this.dataAdd.check[i] = true;
              }
          }
          for (let i = 0; i < this.datalistlink.length; i++) {
            this.dataAdd.FEREIMDT_LINK[i] = this.datalistlink[i].link;
           // console.log(this.dataAdd.FEREIMDT_LINK[i]);

          }
        }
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
        if (data && data.status == '1') {
          this.datalist = Array.isArray(data.data) ? data.data : [];
          this.dataAdd.CAMPUS_NAME = data.CAMPUS_NAME;
          this.dataAdd.PLINCOME_NAME = data.PLINCOME_NAME;
          this.loading = null;
          this.rownum = this.datalist.length > 0 ? 1 : null;
          this.page = 1;
          this.updateFilteredList();
        } else {
          this.rownum = null;
          this.loading = null;
          this.datalist = [];
          this.page = 1;
          this.updateFilteredList();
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
              this.fetchdatalist();
            }
          });
      } else if (result.dismiss === Swal.DismissReason.cancel) {
        Swal.fire('ยกเลิก', 'ยกเลิกการลบข้อมูล', 'error');
      }
    });
  }
  // ฟังก์ขันสำหรับการนำข้อมูลมาแสดงเพื่อแก้ไข
  editdata(id: any) {
    this.setshowbti();
    this.apiService
      .getById(id, this.url)
      .pipe(first())
      .subscribe((data: any) => {
        this.dataAdd.FACULTY_CODE = data.data[0].FACULTY_CODE;
        this.dataAdd.FEPSTATE_CODE = data.data[0].FEPSTATE_CODE;
        this.dataAdd.FEPSTATE_NDEKA = data.data[0].FEPSTATE_NDEKA;
         this.dataAdd.CITIZEN_IDP1 = data.data[0].CITIZEN_IDP;
        //this.datalistdetail = null;
        this.fetchdataload();
        if (data.data[0].FEPSTATE_SAVE != null) {
          this.dataAdd.DATENOWS = new Date(data.data[0].FEPSTATE_SAVE);
        } else {
          this.dataAdd.DATENOWS = '';
        }  


       /* this.dataAdd.opt = "readone2";
        this.apiService
          .getdata(this.dataAdd, this.url)
          .pipe(first())
          .subscribe((data: any) => {
           //console.log(data.data2.length);this.dataAdd.FEREIM_CODE[i]
            for (let i = 0; i < data.data2.length; i++) {
                for (var j = 0; j < data.data.length; j++) {
                  if (data.data2[i].FEREIM_CODE == data.data[j].FEREIM_CODE) {
                    //console.log(data.data[j].FEREIM_CODE);
                    this.dataAdd.check[i] = true;
                  }else{
                    //this.dataAdd.check[i] = false;
                  } 
                }
                
            }
           console.log(this.dataAdd.FEREIM_CODE.length);
                for (let i = 0; i < 10; i++) {
                  for (var j = 0; j < data.data.length; j++) {
                    if (this.dataAdd.FEREIM_CODE[i]== data.data[j].FEREIM_CODE) {
                      console.log(data.data[j].FEREIM_CODE);
                      this.dataAdd.check[i] = true;
                    }else{
                      //this.dataAdd.check[i] = false;
                    } 
                  }
                  
              }
          });*/

      });
    this.rowpbi = null;
    this.rowpbu = true;
  }
  setshowbti() {
    this.dataAdd.FEPSTATE_CODE = '';
    this.dataAdd.DATENOWS = '';
    this.dataAdd.FEPSTATE_NDEKA = '';
    this.dataAdd.CITIZEN_IDP1 = '';
    this.fetchdatareport();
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
    if (num == 0) {
      this.toastr.warning("แจ้งเตือน:ยังไม่ได้เลือกข้อมูล");
    } else {
      if (this.dataAdd.DATENOWS != '') {
        this.dataAdd.FEPSTATE_DSAVE = this.datenow(this.dataAdd.DATENOWS);
      } else {
        this.dataAdd.FEPSTATE_DSAVE = '';
      }
      this.dataAdd.opt = "insert";
      this.apiService
        .getupdate(this.dataAdd, this.url)
        .pipe(first())
        .subscribe((data: any) => {
          //console.log(data.status);       
          if (data.status == 1) {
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
      if (this.dataAdd.DATENOWS != '') {
        this.dataAdd.FEPSTATE_DSAVE = this.datenow(this.dataAdd.DATENOWS);
      } else {
        this.dataAdd.FEPSTATE_DSAVE = '';
      }
      this.dataAdd.opt = "update";
      this.apiService
        .getupdate(this.dataAdd, this.url)
        .pipe(first())
        .subscribe((data: any) => {
          //console.log(data.status);       
          if (data.status == 1) {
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
  async sendfile(id: any, link: any) {
    this.editdata(id);
    this.dataAdd.link2 = link;
    Swal.fire({
      title: 'ต้องการรวมไฟล์',
      text: 'กำลังรวมไฟล์ PDF...',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'ตกลง',
      cancelButtonText: 'ยกเลิก',
    }).then(async (result) => {
      if (result.value) {
        Swal.fire({ title: 'กำลังรวมไฟล์...', allowOutsideClick: false, didOpen: () => { Swal.showLoading(); } });
        try {
          const pdf1Bytes = await fetch(link).then(res => res.arrayBuffer());
          const pdf1 = await PDFDocument.load(pdf1Bytes);
          const mergedPdf = await PDFDocument.create();

          const copiedPages1 = await mergedPdf.copyPages(pdf1, pdf1.getPageIndices());
          copiedPages1.forEach((page) => mergedPdf.addPage(page));

          if (this.dataAdd.FEREIMDT_LINK && this.dataAdd.FEREIMDT_LINK.length > 0) {
            for (let i = 0; i < this.dataAdd.FEREIMDT_LINK.length; i++) {
              if (this.dataAdd.FEREIMDT_LINK[i]) {
                const pdfBytes = await fetch(this.dataAdd.FEREIMDT_LINK[i]).then(res => res.arrayBuffer());
                const pdfDoc = await PDFDocument.load(pdfBytes);
                const copiedPages = await mergedPdf.copyPages(pdfDoc, pdfDoc.getPageIndices());
                copiedPages.forEach((page) => mergedPdf.addPage(page));
              }
            }
          }

          const mergedPdfBytes = await mergedPdf.save();
          const mergedFile = new File([mergedPdfBytes as any], "merged_document.pdf", { type: "application/pdf" });
          const user = this.tokenStorage.getUser();

          this.Uploadfiles.uploadcontract(mergedFile, this.dataAdd.FACULTY_CODE, this.dataAdd.PLYEARBUDGET_CODE, id, user.citizen, '122')
            .subscribe((event: any) => {
              if (event.type == 4) {
                Swal.close();
                this.toastr.success("แจ้งเตือน:รวมไฟล์เรียบร้อยแล้ว");
                this.fetchdatalist();
              }
            });
        } catch (error) {
          console.error("Error merging PDFs:", error);
          Swal.fire('ข้อผิดพลาด', 'ไม่สามารถรวมไฟล์ได้ (อาจเกิดจากไฟล์ไม่มีอยู่จริง หรือติดปัญหา Cross-Origin)', 'error');
        }
      } else if (result.dismiss === Swal.DismissReason.cancel) {
        Swal.fire('ยกเลิก', 'ยกเลิกการรวมไฟล์', 'error');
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
  private parseDateValue(value: any): number {
    if (!value) {
      return 0;
    }
    const text = String(value).trim();
    const slashMatch = text.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    if (slashMatch) {
      const day = Number(slashMatch[1]);
      const month = Number(slashMatch[2]) - 1;
      let year = Number(slashMatch[3]);
      if (year > 2400) {
        year -= 543;
      }
      return new Date(year, month, day).getTime();
    }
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
    const numericCols = ['FEPSTATE_TMONEY'];
    const dateCols = ['FEDUCATION_RDATE', 'FEPSTATE_DSAVE'];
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
        if (dateCols.includes(col)) {
          return (this.parseDateValue(a?.[col]) - this.parseDateValue(b?.[col])) * dir;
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
  previewPdf(url: string) {
    this.previewPdfUrl = url;
    this.safePdfUrl = this.sanitizer.bypassSecurityTrustResourceUrl(url + '#navpanes=0');
  }
  closePdfPreview() {
    this.previewPdfUrl = '';
    this.safePdfUrl = '';
  }
}
