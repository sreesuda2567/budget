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
import { UploadfileserviceService } from '../../../../acc3d/_services/uploadfileservice.service';
import * as XLSX from 'xlsx';
import Swal from 'sweetalert2';
import { PDFDocument } from 'pdf-lib';
import { ModalController } from '@ionic/angular';
import { PdfAnnotatorModalComponent } from 'src/app/shared/pdf-annotator/public-api';


@Component({
  selector: 'app-appepschool',
  templateUrl: './appepschool.component.html',
  styleUrls: ['./appepschool.component.scss']
})
export class AppepschoolComponent implements OnInit {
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
  dataAdd: any = { check: [], FEREIM_CODE: [], FEREIMDT_WMONEY: [], FEREIMDT_LINK: [], FRACCCODE: [], FRACCMONEY: [] };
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
  url = "/acc3d/welfare/load/appepschool.php";
  url1 = "/acc3d/welfare/userpermission.php";
  page = 1;
  count = 0;
  tableSize = 20;
  tableSizes = [10, 20, 30, 50, 100];
  rowpbi: any;
  rowpbu: any;
  file: any;
  dataNameb: any;
  dataEdoc: any;
  datachief: any;
  dataIncome: any;
  number: any = [0, 1, 2,3];
  get totalMoney(): number {
    let total = 0;
    if (this.dataAdd && this.dataAdd.FRACCMONEY) {
      for (let i of this.number) {
        const val = this.dataAdd.FRACCMONEY[i];
        if (val !== undefined && val !== null && val !== '') {
          const num = typeof val === 'string' ? parseFloat(val.replace(/,/g, '')) : Number(val);
          total += isNaN(num) ? 0 : num;
        }
      }
    }
    return total;
  }
  datacampus: any;
  dataAcc: any;
  dataProduct: any;
  dataSeq: any;
  pdfUrlToView: any;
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
    private Uploadfiles: UploadfileserviceService,
    private sanitizer: DomSanitizer,
    private modalCtrl: ModalController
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

        //หน่วยเบิกจ่าย
        var Tablein = {
          "opt": "viewCAMPUS",
          "PRIVILEGE_RSTATUS": this.dataAdd.PRIVILEGE_RSTATUS,
          "citizen": this.tokenStorage.getUser().citizen
        }
        this.apiService
          .getdata(Tablein, this.url1)
          .pipe(first())
          .subscribe((data: any) => {
            this.datacampus = data;
            this.dataAdd.CAMPUS_CODE = data[0].CAMPUS_CODE;
          });

        this.dataFac = null;
        this.dataAdd.opt = "viewfacapp";
        this.apiService
          .getdata(this.dataAdd, this.url1)
          .pipe(first())
          .subscribe((data: any) => {
            this.dataFac = data;
            this.dataAdd.FACULTY_CODE = data[0].FACULTY_CODE;
            this.fetchdatareport();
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

      });
    //รายการประเภทเงิน
    var Tablein = {
      "opt": "viewPLINCOME"
    }
    this.apiService
      .getdata(Tablein, this.url1)
      .pipe(first())
      .subscribe((data: any) => {
        this.dataIncome = data;
        this.dataAdd.PLINCOME_CODE = data[0].PLINCOME_CODE;
        // console.log(data[0].PLINCOME_CODE);
      });
    //ประเภทบุคลากร
    var Tablein = {
      "opt": "viewFNANNALSMAPTS"
    }
    this.apiService
      .getdata(Tablein, this.url1)
      .pipe(first())
      .subscribe((data: any) => {
        this.dataStafftype = data;
      });
    this.dataAdd.opt = "viewFRACCE";
    this.apiService
      .getdata(this.dataAdd, this.url1)
      .pipe(first())
      .subscribe((data: any) => {
        this.dataAcc = data;
        //console.log(data);
      });
    //รายการผลผลิต
    var Tablein = {
      "opt": "viewPLGPRODUCT"
    }
    this.apiService
      .getdata(Tablein, this.url1)
      .pipe(first())
      .subscribe((data: any) => {
        this.dataProduct = data;
        // this.dataAdd.PLGPRODUCT_CODE = data[0].PLGPRODUCT_CODE;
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
  onChangepdf(event: any) {
    this.file = event.target.files[0];
  }

  showinput() {
    this.rowpbi = 1;
    this.rowpbu = '';
  }
  fetchdataFac() {
    this.dataFac = null;
    this.dataAdd.opt = "viewfacload";
    this.apiService
      .getdata(this.dataAdd, this.url1)
      .pipe(first())
      .subscribe((data: any) => {
        this.dataFac = data;
        this.dataAdd.FACULTY_CODE = data[0].FACULTY_CODE;
      });
  }
  fetchdataloadshow(id: any) {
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
  fetchdataload() {
    this.datalistdetail = null;
    this.datalistlink = null;
    this.dataAdd.FEREIM_CODE = [];
    this.dataAdd.FEREIMDT_WMONEY = [];
    this.dataAdd.check = [];
    this.dataAdd.FEREIMDT_LINK = [];
    this.dataAdd.opt = "viewpschoolapp";
    this.apiService
      .getdata(this.dataAdd, this.url1)
      .pipe(first())
      .subscribe((data: any) => {
        if (data.status == '1') {
          this.datalistdetail = data.data;
          this.datalistlink = data.data2;
          for (let i = 0; i < this.datalistdetail.length; i++) {
            this.dataAdd.FEREIM_CODE[i] = this.datalistdetail[i].FEPSTATE_CODE;
            this.dataAdd.FEREIMDT_WMONEY[i] = this.datalistdetail[i].FEPSTATE_TMONEY;
            if (this.datalistdetail[i].FNANNALSMAP_CODE == '') {
              this.dataAdd.check[i] = false;
            }
            if (this.datalistdetail[i].FNANNALSMAP_CODE == '1') {
              this.dataAdd.check[i] = true;
            }
            for (let i = 0; i < this.datalistlink.length; i++) {
              this.dataAdd.FEREIMDT_LINK[i] = this.datalistlink[i].link;

            }
            //console.log( this.dataAdd.FEREIMDT_LINK);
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
        this.dataAdd.FNANNALSMAP_CODE = data.data[0].FNANNALSMAP_CODE;
        this.dataAdd.DEPARTMENT_CODE = data.data[0].DEPARTMENT_CODE;
        this.dataAdd.CHIEF_CODE = data.data[0].CHIEF_CODE;
        this.dataAdd.PLGPRODUCT_CODE = data.data[0].PLGPRODUCT_CODE;
        this.dataAdd.FNANNALSMAPTS_CODE = data.data[0].FNANNALSMAPTS_CODE;
        this.dataAdd.CAMPUS_CODE = data.data[0].CAMPUS_CODE;
        this.dataAdd.CITIZEN_IDP1 = data.data[0].CITIZEN_IDP1;
        this.dataAdd.CITIZEN_IDP2 = data.data[0].CITIZEN_IDP2;
        this.dataAdd.CITIZEN_IDP3 = data.data[0].CITIZEN_IDP3;
        this.dataAdd.CITIZEN_IDP4 = data.data[0].CITIZEN_IDP4;
        for (let i = 0; i < data.data2.length; i++) {

          this.dataAdd.FRACCCODE[i] = data.data2[i].FRACC_CODE;
          this.dataAdd.FRACCMONEY[i] = parseFloat(data.data2[i].FNANNALSMAPACC_MONEY).toFixed(2);

        }
        this.fetchdataload();
      });
    this.rowpbi = null;
    this.rowpbu = true;
  }
  setshowbti() {
    this.onChangeedoc();
    this.onChangechief();
    this.fetchdatareport();
    this.dataAdd.FNANNALSMAP_CODE = '';
    this.dataAdd.DEPARTMENT_CODE = '';
    this.dataAdd.CHIEF_CODE = '';
    this.dataAdd.PLINCOME_CODE = '01';
    this.dataAdd.FNANNALSMAPTS_CODE = '';
    this.dataAdd.CAMPUS_CODE = '';
    this.dataAdd.CITIZEN_IDP1 = '';
    this.dataAdd.CITIZEN_IDP2 = '';
    this.dataAdd.CITIZEN_IDP3 = '';
    this.dataAdd.CITIZEN_IDP4 = '';
    this.dataAdd.PLGPRODUCT_CODE = '';
    this.dataAdd.PLGPRODUCT_CODE = '';
    this.dataAdd.PLGPRODUCT_CODE = '';
    this.dataAdd.PLGPRODUCT_CODE = '';
    this.dataAdd.PLGPRODUCT_CODE = '';
    for (let i = 0; i < this.number.length; i++) {
      this.dataAdd.FRACCCODE[i] = '';
      this.dataAdd.FRACCMONEY[i] = '';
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
    if (num == 0) {
      this.loading = false;
      this.toastr.warning("แจ้งเตือน:ยังไม่ได้เลือกข้อมูล");
    } else if (Number(this.totalMoney.toFixed(2)) !== Number(this.getTotalSelected().toFixed(2))) {
      this.loading = false;
      this.toastr.warning("แจ้งเตือน: ยอดรวมไม่เท่ากัน (ยอดรวมบัญชีแยกประเภท ไม่ตรงกับ ยอดรวมเงินที่เลือก)");
    } else if (this.dataAdd.EBOOKREQ_FILE == '') {
      this.loading = false;
      this.toastr.warning("แจ้งเตือน:ยังไม่ได้แนบไฟล์");
    } else {
      this.dataAdd.opt = "insert";
      this.apiService
        .getupdate(this.dataAdd, this.url)
        .pipe(first())
        .subscribe((data: any) => {
          //console.log(data.status);       
          if (data.status == 1) {
            this.Uploadfiles.uploadcheck(this.file, this.dataAdd.FACULTY_CODE, this.dataAdd.PLYEARBUDGET_CODE, data.id, this.dataAdd.citizen, '116')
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
    } else if (Number(this.totalMoney.toFixed(2)) !== Number(this.getTotalSelected().toFixed(2))) {
      this.toastr.warning("แจ้งเตือน: ยอดรวมไม่เท่ากัน (ยอดรวมบัญชีแยกประเภท ไม่ตรงกับ ยอดรวมเงินที่เลือก)");
    } else {

      this.dataAdd.opt = "update";
      this.apiService
        .getupdate(this.dataAdd, this.url)
        .pipe(first())
        .subscribe((data: any) => {
          //console.log(data.status);       
          if (data.status == 1) {
            this.Uploadfiles.uploadcheck(this.file, this.dataAdd.FACULTY_CODE, this.dataAdd.PLYEARBUDGET_CODE, data.id, this.dataAdd.citizen, '116')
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
  async sendfile(id: any, link3: any) {
    this.editdata(id);
    // this.dataAdd.link2 = link;
    this.dataAdd.link3 = link3;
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
          const pdf1Bytes = await fetch(link3).then(res => res.arrayBuffer());
          const pdf1 = await PDFDocument.load(pdf1Bytes);
          const mergedPdf = await PDFDocument.create();

          const copiedPages1 = await mergedPdf.copyPages(pdf1, pdf1.getPageIndices());
          copiedPages1.forEach((page) => mergedPdf.addPage(page));

          // if (link3) {
          //   const pdf3Bytes = await fetch(link3).then(res => res.arrayBuffer());
          //   const pdf3 = await PDFDocument.load(pdf3Bytes);
          //   const copiedPages3 = await mergedPdf.copyPages(pdf3, pdf3.getPageIndices());
          //   copiedPages3.forEach((page) => mergedPdf.addPage(page));
          // }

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

          // หมายเหตุ: ใช้รหัสอัปโหลด '117' (เนื่องจากฟังก์ชันเพิ่มข้อมูลใช้ 116) หากต้องใช้รหัสอื่นสามารถแก้ได้เลยครับ
          this.Uploadfiles.uploadcontract(mergedFile, this.dataAdd.FACULTY_CODE, this.dataAdd.PLYEARBUDGET_CODE, id, user.citizen, '117')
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
    const dateCols = ['FEDUCATION_RDATE'];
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
  async openPdfAnnotator(p: any) {
    this.editdata(p.FNANNALSMAP_CODE);
    const user = this.tokenStorage.getUser();
    let finalPdfUrl = '';

    Swal.fire({ title: 'กำลังเตรียมไฟล์...', allowOutsideClick: false, didOpen: () => { Swal.showLoading(); } });

    try {
      const data: any = await this.apiService.getById(p.FNANNALSMAP_CODE, this.url).pipe(first()).toPromise();
      if (data && data.data && data.data.length > 0) {
          this.dataAdd.FACULTY_CODE = data.data[0].FACULTY_CODE;
          if (data.data[0].PLYEARBUDGET_CODE) {
            this.dataAdd.PLYEARBUDGET_CODE = data.data[0].PLYEARBUDGET_CODE;
          }
      }

      if (p.link) {
        const cacheBuster = new Date().getTime();
        finalPdfUrl = p.link + (p.link.includes('?') ? '&' : '?') + 't=' + cacheBuster;
        Swal.close();
      } else {
        const mainLink = p.link3;
        
        this.dataAdd.FNANNALSMAP_CODE = p.FNANNALSMAP_CODE;
        this.dataAdd.opt = "viewpschoolapp";
        const dataLoad: any = await this.apiService.getdata(this.dataAdd, this.url1).pipe(first()).toPromise();
        
        let linkArray: any[] = [];
        if (dataLoad && dataLoad.status == '1' && dataLoad.data2) {
           linkArray = dataLoad.data2.map((item: any) => item.link);
        }

        const pdf1Bytes = await fetch(mainLink).then(res => res.arrayBuffer());
        const pdf1 = await PDFDocument.load(pdf1Bytes);
        const mergedPdf = await PDFDocument.create();

        const copiedPages1 = await mergedPdf.copyPages(pdf1, pdf1.getPageIndices());
        copiedPages1.forEach((page) => mergedPdf.addPage(page));

        if (linkArray && linkArray.length > 0) {
          for (let i = 0; i < linkArray.length; i++) {
            if (linkArray[i]) {
              const pdfBytes = await fetch(linkArray[i]).then(res => res.arrayBuffer());
              const pdfDoc = await PDFDocument.load(pdfBytes);
              const copiedPages = await mergedPdf.copyPages(pdfDoc, pdfDoc.getPageIndices());
              copiedPages.forEach((page) => mergedPdf.addPage(page));
            }
          }
        }

        const finalPdfBytes = await mergedPdf.save();
        const blob = new Blob([finalPdfBytes as any], { type: 'application/pdf' });
        finalPdfUrl = URL.createObjectURL(blob);
        Swal.close();
      }

    } catch (error) {
      console.error("Error merging PDFs:", error);
      Swal.fire('ข้อผิดพลาด', 'ไม่สามารถเตรียมไฟล์ได้', 'error');
      return;
    }

    const modal = await this.modalCtrl.create({
      component: PdfAnnotatorModalComponent,
      componentProps: {
        pdfUrl: finalPdfUrl,
        userId: user.citizen,
        userName: user.fullname || user.username
      },
      cssClass: 'pdf-modal-right-side'
    });
    await modal.present();

    const { data: modalData } = await modal.onDidDismiss();
    if (modalData && modalData.saved && modalData.blob) {
      // Create a File object from the blob
      const file = new File([modalData.blob], 'signed_document.pdf', { type: 'application/pdf' });

      this.Uploadfiles.uploadcheck(file, this.dataAdd.FACULTY_CODE, this.dataAdd.PLYEARBUDGET_CODE, p.FNANNALSMAP_CODE, user.citizen, '117')
        .subscribe((event: any) => {
          if (event.type == 4) { // HttpEventType.Response
            this.toastr.success("แจ้งเตือน: อัปเดตข้อมูลเรียบร้อยพร้อมส่งสารบรรณ");
            this.fetchdatalist();
          }
        });
    }
  }
  exportpdf(link: any) {
    const cacheBuster = new Date().getTime();
    const reportLink = link + (link.includes('?') ? '&' : '?') + 't=' + cacheBuster;
    this.pdfUrlToView = this.sanitizer.bypassSecurityTrustResourceUrl(reportLink);
  }

  updateTotalMoney() {
    this.dataAdd.FRACCMONEY[0] = this.getTotalSelected();
  }

  getTotalSelected(): number {
    let total = 0;
    if (this.dataAdd && this.dataAdd.check && this.dataAdd.FEREIMDT_WMONEY) {
      for (let i = 0; i < this.dataAdd.check.length; i++) {
        if (this.dataAdd.check[i]) {
          total += Number(this.dataAdd.FEREIMDT_WMONEY[i]) || 0;
        }
      }
    }
    return total;
  }
  deliver(id: any) {
    this.dataAdd.opt = "deliver";
    this.dataAdd.id = id;
    Swal.fire({
      title: 'ต้องการนำส่งสารบรรณ?',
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
              Swal.fire('นำส่งข้อมูล!', 'นำส่งข้อมูลเรียบร้อยแล้ว', 'success');
              this.fetchdatalist();
            }
          });
      }
    });
  }
}
