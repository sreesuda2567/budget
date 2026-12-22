import { Component, OnInit, ElementRef, HostListener } from '@angular/core';
import { ApiPdoService } from '../../../../_services/api-pui.service';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { TokenStorageService } from '../../../../_services/token-storage.service';
import { first, map, startWith } from 'rxjs/operators';
import { ToastrService } from 'ngx-toastr';
import { Router, ActivatedRoute, ParamMap } from '@angular/router';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { UploadfileserviceService } from '../../../../acc3d/_services/uploadfileservice.service';
import { BsLocaleService } from 'ngx-bootstrap/datepicker';
import { listLocales } from 'ngx-bootstrap/chronos';
import { defineLocale } from 'ngx-bootstrap/chronos';
import { thBeLocale } from 'ngx-bootstrap/locale';
defineLocale('th-be', thBeLocale);
import Swal from 'sweetalert2';
import { PDFDocument } from 'pdf-lib';
import { ModalController } from '@ionic/angular';
import { PdfAnnotatorModalComponent } from 'src/app/shared/pdf-annotator/public-api';

@Component({
  selector: 'app-loadw',
  templateUrl: './loadw.component.html',
  styleUrls: ['./loadw.component.scss']
})
export class LoadwComponent implements OnInit {
  datalist: any;
  loading: any;
  rownum: any;
  file: any;
  dataFac: any;
  dataYear: any;
  datarstatus: any;
  dataName: any;
  dataNameb: any;
  url = "/acc3d/welfare/load/load3w.php";
  url1 = "/acc3d/welfare/userpermission.php";
  dataProvince: any;
  rowpbi: any;
  rowpbu: any;
  rownum1: any;
  dataAdd: any = {};
  locale = 'th-be';
  locales = listLocales();
  datalistapp: any;
  dataEdoc: any;
  datachief: any;
  page = 1;
  count = 0;
  number = 0;
  tableSize = 20;
  tableSizes = [10, 20, 30, 50, 100];
  searchTerm: string = '';
  activeView: 'list' | 'app' = 'list';
  sortColumn: string = '';
  sortDirection: 'asc' | 'desc' = 'asc';
  filteredList: any[] = [];
  filteredAppList: any[] = [];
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
    private sanitizer: DomSanitizer,
    private modalCtrl: ModalController
  ) { }

  ngOnInit(): void {
    this.dataAdd.citizen = this.tokenStorage.getUser().citizen;
    this.dataAdd.search = "";
    this.dataAdd.FNANNALSSEQREQ_DETAIL = "";
    this.fetchdata();
    this.rownum = 1;
    this.dataAdd.DATENOWS = '';
    this.dataAdd.DATENOWT = '';
    this.dataAdd.DATENOWST = '';
  }
  fetchdata() {
    //ดึงคณะตามสังกัด
    var varN = {
      "opt": "viewufac",
      "citizen": this.tokenStorage.getUser().citizen
    }
    this.apiService
      .getdata(varN, this.url1)
      .pipe(first())
      .subscribe((data: any) => {
        this.dataAdd.UFACULTY_CODE = data[0].FACULTY_CODE;
        this.dataAdd.UCAMPUS_CODE = data[0].CAMPUS_CODE;
        var varN1 = {
          "opt": "viewnamecheckc1",
          "citizen": this.tokenStorage.getUser().citizen,
          "FACULTY_CODE": data[0].FACULTY_CODE
        }
        this.apiService
          .getdata(varN1, this.url1)
          .pipe(first())
          .subscribe((data: any) => {
            this.dataName = data;
            this.dataAdd.CITIZEN_IDC1 = data[0].CITIZEN_ID;
            this.dataAdd.CITIZEN_IDC2 = data[1].CITIZEN_ID;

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
        //รายการปี
        var Table = {
          "opt": "viewyear"
        }
        this.apiService
          .getdata(Table, this.url1)
          .pipe(first())
          .subscribe((datay: any) => {
            this.dataYear = datay;
            this.dataAdd.PLYEARBUDGET_CODE = datay[0].PLYEARBUDGET_CODE;
            var varNf = {
              "opt": "viewfacapp",
              "citizen": this.tokenStorage.getUser().citizen,
              "PRIVILEGE_RSTATUS": data[0].PRIVILEGE_RSTATUS
            }
            this.apiService
              .getdata(varNf, this.url1)
              .pipe(first())
              .subscribe((data: any) => {
                this.dataFac = data;
                // console.log(data[0].FACULTY_CODE);
                this.dataAdd.FACULTY_CODE = data[0].FACULTY_CODE;
                this.fetchdatalist();

              });

          });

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
  fetchdatalist() {
    this.activeView = 'list';
    this.datalist = [];
    this.datalistapp = [];
    this.filteredList = [];
    this.sortColumn = '';
    this.sortDirection = 'asc';
    this.page = 1;
    this.loading = true;
    this.dataAdd.opt = "readAll";
    if (this.dataAdd.DATENOWS != '') {
      this.applyLocale('thBeLocale');
      this.dataAdd.DATENOWS1 = this.datenow(this.dataAdd.DATENOWS);
      this.dataAdd.DATENOWT2 = this.datenow(this.dataAdd.DATENOWT);
    } else {
      this.dataAdd.DATENOWS1 = '';
      this.dataAdd.DATENOWT2 = '';
      //console.log(this.dataAdd.DATENOWS);  
    }
    this.rownum = null;
    this.rownum1 = null;
    this.apiService.getdata(this.dataAdd, this.url)
      .pipe(first())
      .subscribe((data: any) => {
        this.loading = null;
        if (data && data.status == 1 && Array.isArray(data.data)) {
          this.datalist = data.data;
          this.rownum = 'true';
        } else {
          this.datalist = Array.isArray(data?.data) ? data.data : [];
          this.rownum = null;
          this.toastr.warning("แจ้งเตือน:ไม่มีข้อมูล");
        }
        this.updateFilteredList();
      });
  }
  fetchdatalistapp() {
    // console.log(1);
    this.activeView = 'app';
    this.loading = true;
    this.datalist = [];
    this.datalistapp = [];
    this.filteredAppList = [];
    this.sortColumn = '';
    this.sortDirection = 'asc';
    this.page = 1;
    if (this.dataAdd.DATENOWS != '') {
      this.applyLocale('thBeLocale');
      this.dataAdd.DATENOWS1 = this.datenow(this.dataAdd.DATENOWS);
      this.dataAdd.DATENOWT2 = this.datenow(this.dataAdd.DATENOWT);
    } else {
      this.dataAdd.DATENOWS1 = '';
      this.dataAdd.DATENOWT2 = '';
      //console.log(this.dataAdd.DATENOWS);  
    }
    this.rownum = null;
    this.rownum1 = null;
    this.dataAdd.opt = "readapp";
    this.apiService
      .getdata(this.dataAdd, this.url)
      .pipe(first())
      .subscribe((data: any) => {
        this.loading = null;
        if (data && data.status == '1' && Array.isArray(data.data)) {
          this.datalistapp = data.data;
          this.rownum1 = 1;
        } else {
          this.datalistapp = Array.isArray(data?.data) ? data.data : [];
          this.rownum1 = null;
          this.toastr.warning("แจ้งเตือน:ไม่มีข้อมูล");
        }
        this.updateFilteredList();
      });
  }
  datenow(datenow: any) {
    if (!datenow) return '';
    const d = datenow instanceof Date ? datenow : new Date(datenow);
    if (isNaN(d.getTime())) return '';
    const yyyy = d.getFullYear();
    let mm = d.getMonth() + 1; // Months start at 0!
    let dd = d.getDate();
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
    this.dataAdd.DEPARTMENT_CODE = '';
    this.dataAdd.FNANNALS_CODE = '';
    this.dataAdd.FNANNALSMAP_CODE = '';
    this.dataAdd.CITIZEN_IDC1 = '';
    this.dataAdd.CITIZEN_IDC2 = '';
    this.dataAdd.CHIEF_CODE = '';
    this.dataAdd.FNANNALSMAP_DEKA = '';
    this.dataAdd.FNANNALSMAP_DEKA_NUM = '';
    this.dataAdd.FNANNALSMAP_DOC = '';
    this.dataAdd.DATENOWS = '';
  }
  // ฟังก์ขันสำหรับการนำข้อมูลมาแสดงเพื่อแก้ไข
  editdata(id: any, id2: any, link: any) {
    this.setshowbti();
    this.onChangeedoc();
    this.onChangechief();
    this.dataAdd.FNANNALS_CODE = id;
    this.dataAdd.FNANNALSMAP_CODE = id2;
    this.dataAdd.EBOOKREQ_LINK = link;
    /*this.dataAdd.EBOOKREQ_LINK = link;
    this.dataAdd.CITIZEN_IDA = ciz;
    this.dataAdd.FNANNALS_BOOK_SUB = sub;*/
    this.rowpbi = true;
  }
  // ฟังก์ขันสำหรับการนำข้อมูลมาแสดงเพื่อแก้ไข
  editdatapp(id: any, ciz1: any, ciz2: any, code: any, edoc: any, chief: any, deka: any, load3d: any, ddate: any, doc: any) {
    this.setshowbti();
    this.onChangeedoc();
    this.onChangechief();
    this.dataAdd.FNANNALSMAP_CODE = id;
    this.dataAdd.CITIZEN_IDC1 = ciz1;
    this.dataAdd.CITIZEN_IDC2 = ciz2;
    this.dataAdd.DEPARTMENT_CODE = edoc;
    this.dataAdd.FNANNALS_CODE = code;
    this.dataAdd.CHIEF_CODE = chief;
    this.dataAdd.FNANNALSMAP_DEKA = deka;
    this.initDekaFromExisting(deka);
    this.dataAdd.EBOOKREQ_LINK = load3d;
    this.dataAdd.DATENOWST = new Date(ddate);
    this.dataAdd.FNANNALSMAP_DOC = doc;
    this.dataAdd.code = id;
    this.rowpbi = '';
    this.rowpbu = 1;
  }
  onChangepdf(event: any) {
    this.file = event.target.files[0];
  }

  // ฟังก์ชันตรวจสอบการคีย์ตัวเลข
  checkNum(event: any): boolean {
    const charCode = event.which ? event.which : event.keyCode;
    // อนุญาตเฉพาะ 0-9 (ASCII 48 - 57)
    if (charCode < 48 || charCode > 57) {
      event.preventDefault();
      return false;
    }
    return true;
  }

  CheckNum(event: any): boolean {
    return this.checkNum(event);
  }

  // ฟังก์ชันกรองเฉพาะตัวเลขและจำกัดไม่เกิน 10 หลัก (รองรับกรณี Copy-Paste)
  onNumberInput(field: string) {
    if (this.dataAdd && this.dataAdd[field] !== undefined && this.dataAdd[field] !== null) {
      this.dataAdd[field] = this.dataAdd[field].toString().replace(/\D/g, '').slice(0, 10);
    }
  }

  getYearSuffix(): string {
    const year = String(this.dataAdd?.PLYEARBUDGET_CODE || '').trim();
    return year.length >= 2 ? year.slice(-2) : year;
  }

  getDekaPrefix(): string {
    return 'P' + this.getYearSuffix();
  }

  initDekaFromExisting(deka: any) {
    if (!deka) {
      this.dataAdd.FNANNALSMAP_DEKA_NUM = '';
    } else {
      const str = deka.toString().trim();
      if (/^[pP]/i.test(str)) {
        this.dataAdd.FNANNALSMAP_DEKA_NUM = str.slice(3).replace(/\D/g, '').slice(0, 7);
      } else {
        this.dataAdd.FNANNALSMAP_DEKA_NUM = str.replace(/\D/g, '').slice(-7);
      }
    }
    this.updateFullDeka();
  }

  onDekaNumberInput() {
    if (this.dataAdd && this.dataAdd.FNANNALSMAP_DEKA_NUM !== undefined && this.dataAdd.FNANNALSMAP_DEKA_NUM !== null) {
      let val = this.dataAdd.FNANNALSMAP_DEKA_NUM.toString().trim();
      if (/^[pP]/i.test(val)) {
        val = val.substring(1);
        const ySuffix = this.getYearSuffix();
        if (val.startsWith(ySuffix)) {
          val = val.substring(ySuffix.length);
        }
      }
      this.dataAdd.FNANNALSMAP_DEKA_NUM = val.replace(/\D/g, '').slice(0, 7);
      this.updateFullDeka();
    }
  }

  updateFullDeka() {
    const num = (this.dataAdd?.FNANNALSMAP_DEKA_NUM || '').toString().trim();
    if (num) {
      this.dataAdd.FNANNALSMAP_DEKA = this.getDekaPrefix() + num;
    } else {
      this.dataAdd.FNANNALSMAP_DEKA = '';
    }
  }

  // ฟังก์ขันสำหรับการเพิ่มข้อมูล
  insertdata() {
    this.updateFullDeka();
    const deka = (this.dataAdd.FNANNALSMAP_DEKA || '').toString().trim();
    const dekaNum = (this.dataAdd.FNANNALSMAP_DEKA_NUM || '').toString().trim();

    if (!dekaNum) {
      this.toastr.warning("แจ้งเตือน:กรุณากรอกเลขฎีกา");
      return;
    }
    if (dekaNum.length !== 7 || !/^\d{7}$/.test(dekaNum)) {
      this.toastr.warning("แจ้งเตือน:กรุณากรอกเลขฎีกาเป็นตัวเลขให้ครบ 7 หลัก (รวมคำนำหน้าเป็น 10 หลัก)");
      return;
    }
    if (deka.length !== 10) {
      this.toastr.warning("แจ้งเตือน:เลขฎีกาต้องครบ 10 หลัก");
      return;
    }
    if (this.dataAdd.EBOOKREQ_FILE == '' || this.dataAdd.DEPARTMENT_CODE == '' || this.dataAdd.CHIEF_CODE == '') {
      if (this.dataAdd.EBOOKREQ_FILE == '') {
        this.toastr.warning("แจ้งเตือน:กรุณาแนบไฟล์");
      }
      if (this.dataAdd.DEPARTMENT_CODE == '') {
        this.toastr.warning("แจ้งเตือน:กรุณาเลือกสารบรรณ");
      }
      if (this.dataAdd.CHIEF_CODE == '') {
        this.toastr.warning("แจ้งเตือน:กรุณาเลือกเรียน");
      }

    } else {
      this.dataAdd.opt = "insert";
      if (this.dataAdd.DATENOWST != '') {
        this.dataAdd.FNANNALSMAP_DDATE = this.datenow(this.dataAdd.DATENOWST);
      } else {
        this.dataAdd.FNANNALSMAP_DDATE = '';
      }
      this.apiService
        .getupdate(this.dataAdd, this.url)
        .pipe(first())
        .subscribe((data: any) => {
          //console.log(data.status);   uploadbook    
          if (data.status == 1) {

            this.Uploadfiles.uploadcontract(this.file, this.dataAdd.FACULTY_CODE, this.dataAdd.PLYEARBUDGET_CODE, this.dataAdd.FNANNALSMAP_CODE, this.dataAdd.citizen, '27')
              .subscribe((event: any) => {
                // 
                if (event.type == 4) {
                  this.fetchdatalist();
                }
              }
              );

            this.fetchdatalist();
            this.toastr.success("แจ้งเตือน:เพิ่มข้อมูลเรียบร้อยแล้ว");
            document.getElementById("ModalClose")?.click();
          } else {
            this.toastr.warning("แจ้งเตือน:ไม่สามารถเพิ่มข้อมูลได้");
          }
        });


    }
  }
  async sendfile(id: any, link: any, link2: any) {
    this.dataAdd.FNANNALSMAP_CODE = id;
    this.dataAdd.link1 = link;
    this.dataAdd.link2 = link2;
    Swal.fire({
      title: 'ต้องการรวมไฟล์ส่งสารบรรณ',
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

          if (link2) {
            const pdf2Bytes = await fetch(link2).then(res => res.arrayBuffer());
            const pdf2 = await PDFDocument.load(pdf2Bytes);
            const copiedPages2 = await mergedPdf.copyPages(pdf2, pdf2.getPageIndices());
            copiedPages2.forEach((page) => mergedPdf.addPage(page));
          }

          const mergedPdfBytes = await mergedPdf.save();
          const mergedFile = new File([mergedPdfBytes as any], "merged_document.pdf", { type: "application/pdf" });
          const user = this.tokenStorage.getUser();

          // หมายเหตุ: ใช้รหัสอัปโหลด '119' (เพราะ insertdata ใช้ 118) หากต้องใช้รหัสอื่นสามารถแก้ได้เลยครับ
          this.Uploadfiles.uploadcontract(mergedFile, this.dataAdd.FACULTY_CODE, this.dataAdd.PLYEARBUDGET_CODE, id, user.citizen, '27')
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
  updatedata() {
    this.updateFullDeka();
    const deka = (this.dataAdd.FNANNALSMAP_DEKA || '').toString().trim();
    const dekaNum = (this.dataAdd.FNANNALSMAP_DEKA_NUM || '').toString().trim();

    if (!dekaNum) {
      this.toastr.warning("แจ้งเตือน:กรุณากรอกเลขฎีกา");
      return;
    }
    if (dekaNum.length !== 7 || !/^\d{7}$/.test(dekaNum)) {
      this.toastr.warning("แจ้งเตือน:กรุณากรอกเลขฎีกาเป็นตัวเลขให้ครบ 7 หลัก (รวมคำนำหน้าเป็น 10 หลัก)");
      return;
    }
    if (deka.length !== 10) {
      this.toastr.warning("แจ้งเตือน:เลขฎีกาต้องครบ 10 หลัก");
      return;
    }

    this.dataAdd.opt = "update";
    if (this.dataAdd.DATENOWST != '') {
      this.dataAdd.FNANNALSMAP_DDATE = this.datenow(this.dataAdd.DATENOWST);
    } else {
      this.dataAdd.FNANNALSMAP_DDATE = '';
    }
    this.apiService
      .getupdate(this.dataAdd, this.url)
      .pipe(first())
      .subscribe((data: any) => {
        //console.log(data.status);       
        if (data.status == 1) {
          this.Uploadfiles.uploadcontract(this.file, this.dataAdd.FACULTY_CODE, this.dataAdd.PLYEARBUDGET_CODE, this.dataAdd.FNANNALSMAP_CODE, this.dataAdd.citizen, '27')
            .subscribe((event: any) => {
              // 
              if (event.type == 4) {
                //this.fetchdatalistapp();
              }
            }
            );
          document.getElementById("ModalClose")?.click();
          this.fetchdatalistapp();
          this.toastr.success("แจ้งเตือน:แก้ไขข้อมูลเรียบร้อยแล้ว");

        }
      });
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
        this.dataAdd.CHIEF_CODE = data[0].CHIEF_CODE;
      });
  }
  // ฟังก์ชัน การแสดงข้อมูลตามต้องการ
  onFilterChange(): void {
    if (this.activeView === 'app') {
      this.fetchdatalistapp();
    } else {
      this.fetchdatalist();
    }
  }
  onTableDataChange(event: any): void {
    this.page = event;
  }
  onTableSizeChange(sizeOrEvent: any): void {
    const val = sizeOrEvent?.target ? sizeOrEvent.target.value : sizeOrEvent;
    this.tableSize = Number(val) || 20;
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
    const source = this.activeView === 'app'
      ? (Array.isArray(this.datalistapp) ? this.datalistapp : [])
      : (Array.isArray(this.datalist) ? this.datalist : []);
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
      result = [...result].sort((a: any, b: any) => {
        if (col === 'FNANNALS_AMOUNT') {
          const numA = Number(String(a?.[col] || 0).replace(/,/g, '')) || 0;
          const numB = Number(String(b?.[col] || 0).replace(/,/g, '')) || 0;
          return (numA - numB) * dir;
        }
        if (col === 'FNANNALS_BOOK_SDATE') {
          return (this.parseDateValue(a?.[col]) - this.parseDateValue(b?.[col])) * dir;
        }
        const valA = String(a?.[col] ?? '');
        const valB = String(b?.[col] ?? '');
        return valA.localeCompare(valB, 'th') * dir;
      });
    }

    if (this.activeView === 'app') {
      this.filteredAppList = result;
    } else {
      this.filteredList = result;
    }
    this.count = result.length;
    const maxPage = Math.max(1, Math.ceil(result.length / this.tableSize));
    if (this.page > maxPage) {
      this.page = maxPage;
    }
  }
  get filteredTotal(): number {
    return this.activeView === 'app' ? this.filteredAppList.length : this.filteredList.length;
  }
  get displayStart(): number {
    return this.filteredTotal === 0 ? 0 : (this.page - 1) * this.tableSize + 1;
  }
  get displayEnd(): number {
    return Math.min(this.page * this.tableSize, this.filteredTotal);
  }
  previewPdf(url: string) {
    this.previewPdfUrl = url;
    this.safePdfUrl = this.sanitizer.bypassSecurityTrustResourceUrl(url + '#navpanes=0');
    setTimeout(() => {
      const panel = this.eRef.nativeElement.querySelector('.pdf-preview-panel');
      if (panel) panel.classList.add('open');
    }, 50);
  }
  closePdfPreview() {
    this.previewPdfUrl = '';
    this.safePdfUrl = '';
    const panel = this.eRef.nativeElement.querySelector('.pdf-preview-panel');
    if (panel) panel.classList.remove('open');
  }
  async openPdfAnnotator(p: any) {
    //  console.log(p.EBOOKREQ_LINK);
    const cacheBuster = new Date().getTime();
    const reportLink = p.EBOOKREQ_LINK + (p.EBOOKREQ_LINK.includes('?') ? '&' : '?') + 't=' + cacheBuster;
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
}
