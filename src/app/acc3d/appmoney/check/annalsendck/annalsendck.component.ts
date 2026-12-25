import { Component, OnInit, ElementRef, HostListener, ChangeDetectorRef } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { PDFDocument } from 'pdf-lib';
import { ApiPdoService } from '../../../../_services/api-pui.service';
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
import { ModalController } from '@ionic/angular';
import { PdfAnnotatorModalComponent } from 'src/app/shared/pdf-annotator/public-api';
defineLocale('th', thBeLocale);
import Swal from 'sweetalert2';
@Component({
  selector: 'app-annalsendck',
  templateUrl: './annalsendck.component.html',
  styleUrls: ['./annalsendck.component.scss']
})
export class AnnalsendckComponent implements OnInit {
  datalist: any;
  loading: any;
  rownum: any;
  file: any;
  dataFac: any;
  dataYear: any;
  datarstatus: any;
  dataName: any;
  dataNameb: any;
  dataNamea: any;
  url = "/acc3d/appmoney/check/annalsendck.php";
  url1 = "/acc3d/appmoney/userpermission.php";
  dataProvince: any;
  rowpbi: any;
  rowpbu: any;
  rownum1: any;
  dataAdd: any = { FRACCCODE: [], FRACCMONEY: [] };
  locale = 'th-be';
  locales = listLocales();
  datalistapp: any;
  dataEdoc: any;
  datachief: any;
  dataSeq: any;
  searchTerm: any = '';
  activeTab: 'pending' | 'return' | 'approved' = 'pending';
  sortColumn: string = '';
  sortDirection: 'asc' | 'desc' = 'asc';
  filteredList: any[] = [];
  filteredAppList: any[] = [];
  page = 1;
  count = 0;
  number: any = [0, 1, 2, 3];
  tableSize = 40;
  tableSizes = [40, 100, 200];

  get currentTotal(): number {
    return this.rownum1 ? this.filteredAppList.length : this.filteredList.length;
  }

  get displayStart(): number {
    return this.currentTotal === 0 ? 0 : (this.page - 1) * this.tableSize + 1;
  }

  get displayEnd(): number {
    return Math.min(this.page * this.tableSize, this.currentTotal);
  }
  datareceipt: any;
  dataReceiptdetail: any;
  dataAcc: any;
  datacampus: any;
  dataIncome: any;
  dataProduct: any;
  previewPdfUrl: string = '';
  safePdfUrl: SafeResourceUrl = '';
  pdfUrlToView: SafeResourceUrl | null = null;

  get totalMoney(): number {
    let total = 0;
    if (this.dataAdd && this.dataAdd.FRACCMONEY) {
      for (let i of this.number) {
        total += parseFloat(this.dataAdd.FRACCMONEY[i]) || 0;
      }
    }
    return total;
  }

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
    private modalCtrl: ModalController,
    private cdr: ChangeDetectorRef
  ) { }

  ngOnInit(): void {
    this.dataAdd.citizen = this.tokenStorage.getUser().citizen;
    this.dataAdd.search = "";
    this.dataAdd.FNANNALSSEQREQ_DETAIL = "";
    this.fetchdata();
    this.rownum = 1;
    this.dataAdd.DATENOWS = '';
    this.dataAdd.DATENOWT = '';
    this.dataAdd.FNANNALSMAP_RSTATUS = 3;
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
        if (data && data.length > 0) {
          this.dataAdd.PRIVILEGE_RSTATUS = data[0].PRIVILEGE_RSTATUS;
        }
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
            //this.dataAdd.CAMPUS_CODE = data[0].CAMPUS_CODE;
          });
        //รายการปี
        var Table = {
          "opt": "viewyear"
        }
        this.apiService
          .getdata(Table, this.url1)
          .pipe(first())
          .subscribe((datay: any) => {
            this.dataYear = datay;
            if (datay && datay.length > 0) {
              this.dataAdd.PLYEARBUDGET_CODE = datay[0].PLYEARBUDGET_CODE;
            }
            var varNf = {
              "opt": "viewfacreport",
              "citizen": this.tokenStorage.getUser().citizen,
              "PRIVILEGE_RSTATUS": this.dataAdd.PRIVILEGE_RSTATUS || ''
            }
            this.apiService
              .getdata(varNf, this.url1)
              .pipe(first())
              .subscribe((dataf: any) => {
                this.dataFac = dataf;
                // console.log(dataf[0].FACULTY_CODE);
                if (dataf && dataf.length > 0) {
                  this.dataAdd.FACULTY_CODE = dataf[0].FACULTY_CODE;
                }
                var varN1 = {
                  "opt": "viewnamecheckb",
                  "citizen": this.tokenStorage.getUser().citizen,
                  "FACULTY_CODE": this.dataAdd.FACULTY_CODE
                }
                this.apiService
                  .getdata(varN1, this.url1)
                  .pipe(first())
                  .subscribe((data: any) => {
                    this.dataName = data;
                    //  this.dataAdd.CITIZEN_IDB = data[0].CITIZEN_ID;

                  });
                this.fetchdatalist();
                this.fetchdatareportnamea();
              });
          });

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
    this.dataAdd.opt = "viewFRACCE";
    this.apiService
      .getdata(this.dataAdd, this.url1)
      .pipe(first())
      .subscribe((data: any) => {
        this.dataAcc = data;
        //console.log(data);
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
        // this.dataAdd.PLINCOME_CODE = data[0].PLINCOME_CODE;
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
  fetchdatareportnamea() {
    this.dataNamea = null;
    var varN1 = {
      "opt": "viewnamecheckc",
      "citizen": this.tokenStorage.getUser().citizen,
      "FACULTY_CODE": this.dataAdd.FACULTY_CODE
    }
    this.apiService
      .getdata(varN1, this.url1)
      .pipe(first())
      .subscribe((data: any) => {
        this.dataNamea = data;
      });
  }
  onChangeReceiptdetail(id: any) {
    this.dataReceiptdetail = null;
    this.dataAdd.opt = "viewFNREDETAIL";
    this.dataAdd.FNANNALS_CODE = id;
    this.apiService
      .getdata(this.dataAdd, this.url1)
      .pipe(first())
      .subscribe((data: any) => {
        this.dataReceiptdetail = data.data;
      });
  }
  fetchdatareport() {
    this.dataNameb = null;
    var varN1 = {
      "opt": "viewnamecheckb",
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
  fetchdatalist() {
    this.activeTab = 'pending';
    this.page = 1;
    this.datalist = null;
    this.datalistapp = null;
    this.filteredList = [];
    this.filteredAppList = [];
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
        if (data.status == 1) {
          const list = (data.data || []).filter((p: any) => parseFloat(p.FNANNALS_AMOUNT) > 0);
          if (list.length > 0) {
            this.datalist = list;
            this.loading = null;
            this.rownum = 'true';
            this.updateFilteredLists();
            // Count pages for PDFs
            this.datalist.forEach((p: any) => {
              if (p.linkclear) this.countPdfPages(p.linkclear, p, 'linkclear_pages');
            });
          } else {
            this.datalist = [];
            this.loading = null;
            this.rownum = null;
            this.updateFilteredLists();
            this.toastr.warning("แจ้งเตือน:ไม่มีข้อมูล");
          }
        } else {
          this.datalist = data.data;
          this.loading = null;
          this.rownum = null;
          this.updateFilteredLists();
          this.toastr.warning("แจ้งเตือน:ไม่มีข้อมูล");
        }
      });
  }
  fetchdatalistapp() {
    // console.log(1);
    this.activeTab = 'approved';
    this.page = 1;
    this.loading = true;
    this.datalist = null;
    this.datalistapp = null;
    this.filteredList = [];
    this.filteredAppList = [];
    if (this.dataAdd.DATENOWS != '') {
      this.applyLocale('thBeLocale');
      this.dataAdd.DATENOWS1 = this.datenow(this.dataAdd.DATENOWS);
      this.dataAdd.DATENOWT2 = this.datenow(this.dataAdd.DATENOWT);
    } else {
      this.dataAdd.DATENOWS1 = '';
      this.dataAdd.DATENOWT2 = '';
      //console.log(this.dataAdd.DATENOWS);  
    }
    this.loading = true;
    this.rownum = null;
    this.rownum1 = null;
    this.dataAdd.opt = "readapp";
    this.apiService
      .getdata(this.dataAdd, this.url)
      .pipe(first())
      .subscribe((data: any) => {
        if (data.status == '1') {
          this.datalistapp = data.data;
          this.loading = null;
          this.rownum1 = 1;
          this.updateFilteredLists();
          // Count pages for PDFs
          if (this.datalistapp && this.datalistapp.length > 0) {
            this.datalistapp.forEach((p: any) => {

              if (p.linkclear) this.countPdfPages(p.linkclear, p, 'linkclear_pages');

            });
          }
        } else {
          this.rownum1 = null;
          this.loading = null;
          this.datalistapp = data.data;
          this.updateFilteredLists();
          this.toastr.warning("แจ้งเตือน:ไม่มีข้อมูล");
        }
      });
  }
  fetchdatalistreturn() {
    // console.log(1);
    this.activeTab = 'return';
    this.page = 1;
    this.loading = true;
    this.datalist = null;
    this.datalistapp = null;
    this.filteredList = [];
    this.filteredAppList = [];
    if (this.dataAdd.DATENOWS != '') {
      this.applyLocale('thBeLocale');
      this.dataAdd.DATENOWS1 = this.datenow(this.dataAdd.DATENOWS);
      this.dataAdd.DATENOWT2 = this.datenow(this.dataAdd.DATENOWT);
    } else {
      this.dataAdd.DATENOWS1 = '';
      this.dataAdd.DATENOWT2 = '';
      //console.log(this.dataAdd.DATENOWS);  
    }
    this.loading = true;
    this.rownum = null;
    this.rownum1 = null;
    this.dataAdd.opt = "readreturn";
    this.apiService
      .getdata(this.dataAdd, this.url)
      .pipe(first())
      .subscribe((data: any) => {
        if (data.status == '1') {
          this.datalistapp = data.data;
          this.loading = null;
          this.rownum1 = 1;
          this.updateFilteredLists();
          // Count pages for PDFs
          if (this.datalistapp && this.datalistapp.length > 0) {
            this.datalistapp.forEach((p: any) => {
              if (p.linkclear) this.countPdfPages(p.linkclear, p, 'linkclear_pages');
            });
          }
        } else {
          this.rownum1 = null;
          this.loading = null;
          this.datalistapp = data.data;
          this.updateFilteredLists();
          this.toastr.warning("แจ้งเตือน:ไม่มีข้อมูล");
        }
      });
  }
  datenow(datenow: any) {
    const yyyy = datenow.getFullYear();
    let mm = datenow.getMonth() + 1; // Months start at 0!
    let dd = datenow.getDate();
    return yyyy + '-' + mm + '-' + dd;
  }
  applyLocale(pop: any) {
    this.localeService.use(this.locale);
  }

  async countPdfPages(url: string, item: any, propertyName: string) {
    if (!url) return;
    try {
      // Fetch only if not already counted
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
  showinput() {
    this.rowpbi = 1;
    this.rowpbu = '';
  }
  setshowbti() {
    this.dataAdd.EBOOKREQ_FILE = '';
    this.dataAdd.FNANNALS_CODE = '';
    this.dataAdd.FNANNALSMAP_CODE = '';
    this.dataAdd.EBOOKREQ_LINK = '';
    this.dataAdd.DEPARTMENT_CODE = '';
    this.dataAdd.CHIEF_CODE = '';
    this.dataAdd.CITIZEN_IDB = '';
    this.dataAdd.FNANNALS_MONEYC = '';
    this.dataAdd.USERNAME_CISCO = '';
    this.dataAdd.USERNAME_CISCOA = '';
    this.dataAdd.FNANNALS_BOOK_AT = '';
    this.dataAdd.FSTF_FNAME = '';
    this.dataAdd.FNEXACCTD_NOTE = '';
    this.dataAdd.FNRESTATUS_CODE = '2';
    this.dataAdd.FNRESTATUS = '';
    this.dataAdd.CITIZEN_IDP1 = '';
    this.dataAdd.CITIZEN_IDP2 = '';
    this.dataAdd.CITIZEN_IDP3 = '';
    this.dataAdd.CITIZEN_IDP4 = '';
    this.dataAdd.PLINCOME_CODE = '';
    this.dataAdd.PLGPRODUCT_CODE = '';
    this.dataAdd.CAMPUS_CODE = '';
    this.dataAdd.FRACCCODE = [];
    this.dataAdd.FRACCMONEY = [];
  }
  // ฟังก์ขันสำหรับการนำข้อมูลมาแสดงเพื่อแก้ไข
  editdata(code: any, link: any, money: any, name: any, date: any, fname: any, linkclear: any = null, linkreport: any = null, usernameCiscoA: any = '') {
    this.setshowbti();
    this.onChangeedoc();
    this.onChangechief();
    this.fetchdatareportnamea();
    this.dataAdd.EBOOKREQ_LINK = link || linkclear || linkreport || '';
    this.dataAdd.FSTF_FNAME = fname;
    this.dataAdd.FNANNALS_BOOK_AT = date;
    this.dataAdd.USERNAME_CISCO = name;
    this.dataAdd.USERNAME_CISCOA = usernameCiscoA || '';
    this.dataAdd.FNANNALS_CODE = code;
    this.dataAdd.FNANNALS_MONEYC = (money != null && money !== '') ? parseFloat(money).toFixed(2) : '';
    this.dataAdd.linkclear = linkclear;
    this.dataAdd.linkreport = linkreport;
    this.rowpbi = true;
    this.rowpbu = '';
  }
  // ฟังก์ขันสำหรับการนำข้อมูลมาแสดงเพื่อแก้ไข
  editdatapr(id: any, link: any, money: any, mail: any, at: any, name: any, linkclear?: any, linkreport?: any) {
    this.setshowbti();
    this.onChangeedoc();
    this.onChangechief();
    this.fetchdatareport();
    this.fetchdatareportnamea();
    this.dataAdd.FNANNALS_CODE = id;
    this.dataAdd.EBOOKREQ_LINK = link;
    this.dataAdd.USERNAME_CISCO = mail;
    this.dataAdd.FNANNALS_BOOK_AT = at;
    this.dataAdd.FSTF_FNAME = name;
    this.dataAdd.linkclear = linkclear;
    this.dataAdd.linkreport = linkreport;
    if (money != null) {
      this.dataAdd.FNANNALS_MONEYC = parseFloat(money).toFixed(2);
    }
    this.rowpbi = true;

    this.apiService
      .getById(id, this.url)
      .pipe(first())
      .subscribe((data: any) => {
        // this.dataSeq = data.data2;
        this.dataAdd.FNANNALSMAP_RSTATUS = data.data[0].FNANNALSMAP_STATUS;
        this.dataAdd.FNANNALS_MONEYC = parseFloat(data.data[0].FNANNALS_MONEYC).toFixed(2);
        this.dataAdd.CITIZEN_IDB = data.data[0].CITIZEN_IDB;
        this.dataAdd.CHIEF_CODE = data.data[0].CHIEF_CODE;
        this.dataAdd.DEPARTMENT_CODE = data.data[0].DEPARTMENT_CODE;
        this.dataAdd.PLINCOME_CODE = data.data[0].PLINCOME_CODE;
        this.dataAdd.PLGPRODUCT_CODE = data.data[0].PLGPRODUCT_CODE;
        this.dataAdd.CAMPUS_CODE = data.data[0].CAMPUS_CODE;
        this.dataAdd.CITIZEN_IDP1 = data.data[0].CITIZEN_IDP1;
        this.dataAdd.CITIZEN_IDP2 = data.data[0].CITIZEN_IDP2;
        this.dataAdd.CITIZEN_IDP3 = data.data[0].CITIZEN_IDP3;
        this.dataAdd.CITIZEN_IDP4 = data.data[0].CITIZEN_IDP4;
        this.dataAdd.FNANNALSMAP_CODE = data.data[0].FNANNALSMAP_CODE;
        for (let i = 0; i < data.data2.length; i++) {
          this.dataAdd.FRACCCODE[i] = data.data2[i].FRACC_CODE;
          this.dataAdd.FRACCMONEY[i] = parseFloat(data.data2[i].FNANNALSMAPACC_MONEY).toFixed(2);
        }
      });
  }
  // ฟังก์ขันสำหรับการนำข้อมูลมาแสดงเพื่อแก้ไข
  editdatapp(id: any, link: any, ciz: any, code: any, edoc: any, chief: any, money: any, type: any, status: any) {
    this.setshowbti();
    this.onChangeedoc();
    this.onChangechief();
    this.fetchdatareport();
    this.fetchdatareportnamea();
    this.dataAdd.FNANNALSMAP_CODE = id;
    this.dataAdd.EBOOKREQ_LINK = link;
    this.dataAdd.DEPARTMENT_CODE = edoc;
    this.dataAdd.CITIZEN_IDB = ciz;
    this.dataAdd.FNANNALS_CODE = code;
    this.dataAdd.CHIEF_CODE = chief;
    this.dataAdd.FNANNALSMAP_RSTATUS = type;
    this.dataAdd.FNANNALS_MONEYC = parseFloat(money).toFixed(2);
    this.dataAdd.FNRESTATUS_CODE = status;
    this.rowpbi = '';
    this.rowpbu = 1;
  }
  onChangepdf(event: any) {
    this.file = event.target.files[0];
  }
  onChangeRadio(event: any) {
    this.dataAdd.FNRESTATUS = event;
  }
  // ฟังก์ขันสำหรับการเพิ่มข้อมูล
  insertdata() {
    if (this.dataAdd.EBOOKREQ_FILE == '') {
      if (this.dataAdd.EBOOKREQ_FILE == '') {
        this.toastr.warning("แจ้งเตือน:กรุณาแนบไฟล์");
      }


    } else {

      this.Uploadfiles.uploadcheck(this.file, this.dataAdd.FACULTY_CODE, this.dataAdd.PLYEARBUDGET_CODE, this.dataAdd.FNANNALS_CODE, this.dataAdd.citizen, '124')
        .subscribe((event: any) => {
          // 
          if (event.type == 4) {
            this.dataAdd.opt = "insert";
            this.apiService
              .getupdate(this.dataAdd, this.url)
              .pipe(first())
              .subscribe((data: any) => {
                //console.log(data.status);   uploadbook    
                if (data.status == 1) {
                  this.fetchdatalist();
                  this.toastr.success("แจ้งเตือน:ตรวจสอบข้อมูลเรียบร้อยแล้ว");
                  document.getElementById("ModalClose")?.click();
                } else {
                  this.toastr.warning("แจ้งเตือน:ไม่สามารถเพิ่มข้อมูลได้");
                }
              });

          }
        }
        );



    }
  }
  // ฟังก์ขันสำหรับการเพิ่มข้อมูล
  insertdataapp() {
    if (this.dataAdd.FNANNALS_MONEYC == '') {
      this.toastr.warning("แจ้งเตือน:กรุณากรอกจำนวนเงิน");

    } else {
      this.dataAdd.opt = "insertapp";
      this.apiService
        .getupdate(this.dataAdd, this.url)
        .pipe(first())
        .subscribe((data: any) => {
          //console.log(data.status);   uploadbook    
          if (data.status == 1) {
            this.fetchdatalist();
            this.toastr.success("แจ้งเตือน:เพิ่มข้อมูลเรียบร้อยแล้ว");
            document.getElementById("ModalCloseb")?.click();
          } else {
            this.toastr.warning("แจ้งเตือน:ไม่สามารถเพิ่มข้อมูลได้");
          }
        });


    }
  }
  async sendfile(id: any, link: any, link3: any) {
    this.dataAdd.FNANNALSMAP_CODE = id;
    this.dataAdd.link2 = link;
    this.dataAdd.link3 = link3;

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
          // 1. โหลดไฟล์ PDF ทั้งสองไฟล์จาก URL
          const pdf1Bytes = await fetch(link).then(res => res.arrayBuffer());
          const pdf2Bytes = await fetch(link3).then(res => res.arrayBuffer());

          // 2. อ่านข้อมูลไฟล์ PDF
          const pdf1 = await PDFDocument.load(pdf1Bytes);
          const pdf2 = await PDFDocument.load(pdf2Bytes);

          // 3. สร้างไฟล์ PDF ใหม่เพื่อนำหน้ากระดาษมารวมกัน
          const mergedPdf = await PDFDocument.create();

          // นำหน้าทั้งหมดจากไฟล์ที่ 1 มาใส่
          const copiedPages1 = await mergedPdf.copyPages(pdf1, pdf1.getPageIndices());
          copiedPages1.forEach((page) => mergedPdf.addPage(page));

          // นำหน้าทั้งหมดจากไฟล์ที่ 2 มาใส่
          const copiedPages2 = await mergedPdf.copyPages(pdf2, pdf2.getPageIndices());
          copiedPages2.forEach((page) => mergedPdf.addPage(page));

          // 4. บันทึกไฟล์ใหม่และแปลงเป็น File Object
          const mergedPdfBytes = await mergedPdf.save();
          const mergedFile = new File([mergedPdfBytes as any], "merged_document.pdf", { type: "application/pdf" });
          const user = this.tokenStorage.getUser();

          // 5. อัปโหลดไฟล์ที่รวมแล้ว (ใช้ code 57 แบบเดียวกับการแนบไฟล์เบิก)
          this.Uploadfiles.uploadcheck(mergedFile, this.dataAdd.FACULTY_CODE, this.dataAdd.PLYEARBUDGET_CODE, id, user.citizen, '57')
            .subscribe((event: any) => {
              if (event.type == 4) {
                // หลังจากอัปโหลดสำเร็จ ให้บันทึกสถานะ
                this.dataAdd.opt = "sendfile";
                this.apiService.getdata(this.dataAdd, this.url)
                  .pipe(first())
                  .subscribe((data: any) => {
                    if (data.status == 1) {
                      Swal.close();
                      this.toastr.success("แจ้งเตือน:รวมไฟล์เรียบร้อยแล้ว");
                      this.fetchdatalist();
                    } else {
                      Swal.fire('ข้อผิดพลาด', 'อัปเดตสถานะไม่สำเร็จ', 'error');
                    }
                  });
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

    this.dataAdd.opt = "update";
    this.apiService
      .getupdate(this.dataAdd, this.url)
      .pipe(first())
      .subscribe((data: any) => {
        //console.log(data.status);       
        if (data.status == 1) {
          this.Uploadfiles.uploadcheck(this.file, this.dataAdd.FACULTY_CODE, this.dataAdd.PLYEARBUDGET_CODE, this.dataAdd.FNANNALSMAP_CODE, this.dataAdd.citizen, '124')
            .subscribe((event: any) => {
              // 
              if (event.type == 4) {
              }
            }
            );
          this.fetchdatalistapp();
          this.toastr.success("แจ้งเตือน:แก้ไขข้อมูลเรียบร้อยแล้ว");
          document.getElementById("ModalClose")?.click();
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
  updatereceipt() {
    this.dataAdd.opt = "updatereceipt";
    this.apiService
      .getupdate(this.dataAdd, this.url)
      .pipe(first())
      .subscribe((data: any) => {
        //console.log(data.status);       
        if (data.status == 1) {
          this.fetchdatalistapp();
          this.toastr.success("แจ้งเตือน:บันทึกข้อมูลเรียบร้อยแล้ว");
          document.getElementById("ModalClose")?.click();
        }
      });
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
          this.toastr.success("แจ้งเตือน:ส่งอีเมลเรียบร้อยแล้ว");
          document.getElementById("ModalClosemail")?.click();
          this.fetchdatalist();
        });

    }

  }
  exportpdf(link: any) {
    const cacheBuster = new Date().getTime();
    const reportLink = link + (link.includes('?') ? '&' : '?') + 't=' + cacheBuster;
    this.pdfUrlToView = this.sanitizer.bypassSecurityTrustResourceUrl(reportLink);
  }
  onFilterChange(): void {
    if (this.activeTab === 'return') {
      this.fetchdatalistreturn();
    } else if (this.activeTab === 'approved') {
      this.fetchdatalistapp();
    } else {
      this.fetchdatalist();
    }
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
      return 'fa-sort sort-icon-idle';
    }
    return this.sortDirection === 'asc'
      ? 'fa-sort-up sort-icon-active'
      : 'fa-sort-down sort-icon-active';
  }

  updateFilteredLists(): void {
    const term = (this.searchTerm ?? '').toString().trim().toLowerCase();
    const numericCols = new Set(['FNANNALS_AMOUNT', 'FNANNALS_MONEYC']);

    const filterAndSort = (source: any): any[] => {
      let rows = Array.isArray(source) ? [...source] : [];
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
      if (this.sortColumn) {
        const col = this.sortColumn;
        const dir = this.sortDirection === 'asc' ? 1 : -1;
        rows.sort((a: any, b: any) => {
          const va = a?.[col];
          const vb = b?.[col];
          if (numericCols.has(col)) {
            const na = parseFloat(String(va ?? '0').replace(/,/g, '')) || 0;
            const nb = parseFloat(String(vb ?? '0').replace(/,/g, '')) || 0;
            return (na - nb) * dir;
          }
          const sa = (va ?? '').toString().trim();
          const sb = (vb ?? '').toString().trim();
          return sa.localeCompare(sb, 'th', { numeric: true, sensitivity: 'base' }) * dir;
        });
      }
      return rows;
    };

    this.filteredList = filterAndSort(this.datalist);
    this.filteredAppList = filterAndSort(this.datalistapp);
  }

  onTableDataChange(event: any) {
    this.page = event;
  }
  onTableSizeChange(sizeOrEvent: any): void {
    const value = typeof sizeOrEvent === 'object' ? sizeOrEvent?.target?.value : sizeOrEvent;
    const parsed = Number(value);
    this.tableSize = parsed > 0 ? parsed : 40;
    this.page = 1;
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
    const link1 = p.linkclear;
    const link2 = p.linkreport;

    if (!link1 && !link2) {
      this.toastr.warning("ไม่มีไฟล์สำหรับลงนาม");
      return;
    }

    const user = this.tokenStorage.getUser();
    let finalPdfUrl = '';

    if (link1 && link2) {
      Swal.fire({ title: 'กำลังเตรียมไฟล์...', allowOutsideClick: false, didOpen: () => { Swal.showLoading(); } });
      try {
        const pdf1Bytes = await fetch(link1).then(res => res.arrayBuffer());
        const pdf2Bytes = await fetch(link2).then(res => res.arrayBuffer());

        const pdf1 = await PDFDocument.load(pdf1Bytes);
        const pdf2 = await PDFDocument.load(pdf2Bytes);
        const mergedPdf = await PDFDocument.create();

        const count1 = pdf1.getPageCount();
        const count2 = pdf2.getPageCount();

        let firstPdf = pdf1;
        let secondPdf = pdf2;

        if (count2 === 1 && count1 > 1) {
          firstPdf = pdf2;
          secondPdf = pdf1;
        } else if (count2 < count1) {
          firstPdf = pdf2;
          secondPdf = pdf1;
        }

        const copiedPages1 = await mergedPdf.copyPages(firstPdf, firstPdf.getPageIndices());
        copiedPages1.forEach((page) => mergedPdf.addPage(page));

        const copiedPages2 = await mergedPdf.copyPages(secondPdf, secondPdf.getPageIndices());
        copiedPages2.forEach((page) => mergedPdf.addPage(page));

        const finalPdfBytes = await mergedPdf.save();
        const blob = new Blob([finalPdfBytes as any], { type: 'application/pdf' });
        finalPdfUrl = URL.createObjectURL(blob);
        Swal.close();
      } catch (error) {
        console.error("Error merging PDFs:", error);
        Swal.fire('ข้อผิดพลาด', 'ไม่สามารถเตรียมไฟล์ได้', 'error');
        return;
      }
    } else {
      const singleLink = link1 || link2;
      const cacheBuster = new Date().getTime();
      finalPdfUrl = singleLink + (singleLink.includes('?') ? '&' : '?') + 't=' + cacheBuster;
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

    const { data } = await modal.onDidDismiss();
    if (data && data.saved && data.blob) {
      // Create a File object from the blob
      const file = new File([data.blob], 'signed_document.pdf', { type: 'application/pdf' });

      this.Uploadfiles.uploadcheck(file, this.dataAdd.FACULTY_CODE, this.dataAdd.PLYEARBUDGET_CODE, p.FNANNALS_CODE, user.citizen, '124')
        .subscribe((event: any) => {
          if (event.type == 4) {
            // หลังจากอัปโหลดสำเร็จ ให้บันทึกสถานะ
            this.dataAdd.opt = "sendfile";
            this.dataAdd.FNANNALS_CODE = p.FNANNALS_CODE;
            this.apiService.getdata(this.dataAdd, this.url)
              .pipe(first())
              .subscribe((data: any) => {
                if (data.status == 1) {
                  Swal.close();
                  this.toastr.success("แจ้งเตือน:ส่งสารบรรณเรียบร้อยแล้ว");
                  this.fetchdatalist();
                } else {
                  Swal.fire('ข้อผิดพลาด', 'อัปเดตสถานะไม่สำเร็จ', 'error');
                }
              });
          }
        });

    }
  }
  // ฟังก์ชันสำหรับการลบข้อมูล
  deleteData(id: any) {
    this.dataAdd.opt = "delete";
    this.dataAdd.id = id;
    this.dataAdd.CITIZEN_ID = this.tokenStorage.getUser().citizen;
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
  async openPdfAnnotator1(p: any) {
    const link1 = p.linkclear;
    const link2 = p.linkreport;
    const linkReq = p.EBOOKREQ_LINK;

    if (!link1 && !link2 && !linkReq) {
      this.toastr.warning("ไม่มีไฟล์สำหรับลงนาม");
      return;
    }

    const user = this.tokenStorage.getUser();
    let finalPdfUrl = '';

    if (link1 && link2) {
      Swal.fire({ title: 'กำลังเตรียมไฟล์...', allowOutsideClick: false, didOpen: () => { Swal.showLoading(); } });
      try {
        const pdf1Bytes = await fetch(link1).then(res => res.arrayBuffer());
        const pdf2Bytes = await fetch(link2).then(res => res.arrayBuffer());

        const pdf1 = await PDFDocument.load(pdf1Bytes);
        const pdf2 = await PDFDocument.load(pdf2Bytes);
        const mergedPdf = await PDFDocument.create();

        const count1 = pdf1.getPageCount();
        const count2 = pdf2.getPageCount();

        let firstPdf = pdf1;
        let secondPdf = pdf2;

        if (count2 === 1 && count1 > 1) {
          firstPdf = pdf2;
          secondPdf = pdf1;
        } else if (count2 < count1) {
          firstPdf = pdf2;
          secondPdf = pdf1;
        }

        const copiedPages1 = await mergedPdf.copyPages(firstPdf, firstPdf.getPageIndices());
        copiedPages1.forEach((page) => mergedPdf.addPage(page));

        const copiedPages2 = await mergedPdf.copyPages(secondPdf, secondPdf.getPageIndices());
        copiedPages2.forEach((page) => mergedPdf.addPage(page));

        const finalPdfBytes = await mergedPdf.save();
        const blob = new Blob([finalPdfBytes as any], { type: 'application/pdf' });
        finalPdfUrl = URL.createObjectURL(blob);
        Swal.close();
      } catch (error) {
        console.error("Error merging PDFs:", error);
        Swal.fire('ข้อผิดพลาด', 'ไม่สามารถเตรียมไฟล์ได้', 'error');
        return;
      }
    } else {
      const singleLink = link1 || link2 || linkReq;
      const cacheBuster = new Date().getTime();
      finalPdfUrl = singleLink + (singleLink.includes('?') ? '&' : '?') + 't=' + cacheBuster;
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
      this.toastr.success("ลงนามเอกสารเรียบร้อยแล้ว แนบไฟล์พร้อมบันทึก");
    }
  }

}
