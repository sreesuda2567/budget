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
  selector: 'app-financecheck',
  templateUrl: './financecheck.component.html',
  styleUrls: ['./financecheck.component.scss']
})
export class FinancecheckComponent implements OnInit {
  datalist: any;
  loading: any;
  rownum: any;
  file: any;
  dataFac: any;
  dataYear: any;
  datarstatus: any;
  dataName: any;
  url = "/acc3d/appmoney/annal/financecheck.php";
  url1 = "/acc3d/appmoney/userpermission.php";
  dataProvince: any;
  rowpbi: any;
  rowpbu: any;
  rownum1: any;
  dataAdd: any = { FRACCCODE: [], FRACCMONEY: [], FRACCMONEYP: [] };
  locale = 'th-be';
  locales = listLocales();
  dataEdoc: any;
  datachief: any;
  datalistapp: any;
  datareceipt: any;
  dataReceiptdetail: any;
  dataAcc: any;
  dataNamea: any;
  dataIncome: any;
  datacampus: any;
  dataProduct: any;
  page = 1;
  count = 0;
  number: any = [0, 1, 2, 3];
  tableSize = 20;
  tableSizes = [20, 30, 40, 100, 200];
  searchTerm: any = '';
  activeTab: 'pending' | 'approved' = 'pending';
  sortColumn: string = '';
  sortDirection: 'asc' | 'desc' = 'asc';
  filteredList: any[] = [];
  filteredAppList: any[] = [];
  dataSeq: any;
  previewPdfUrl: string = '';
  safePdfUrl: SafeResourceUrl = '';
  pdfUrlToView: SafeResourceUrl | null = null;

  get currentTotal(): number {
    return this.activeTab === 'approved' ? this.filteredAppList.length : this.filteredList.length;
  }

  get displayStart(): number {
    return this.currentTotal === 0 ? 0 : (this.page - 1) * this.tableSize + 1;
  }

  get displayEnd(): number {
    return Math.min(this.page * this.tableSize, this.currentTotal);
  }

  get totalMoney(): number {
    let total = 0;
    if (this.dataAdd && this.dataAdd.FRACCMONEY) {
      for (let i of this.number) {
        total += parseFloat(this.dataAdd.FRACCMONEY[i]) || 0;
      }
    }
    return total;
  }

  get totalMoneyP(): number {
    let total = 0;
    if (this.dataAdd && this.dataAdd.FRACCMONEYP) {
      for (let i of this.number) {
        total += parseFloat(this.dataAdd.FRACCMONEYP[i]) || 0;
      }
    }
    return total;
  }

  onAmountChange(i: number) {
    if (this.dataAdd.FRACCMONEY[i]) {
      if (this.dataAdd.FRACCMONEYP[i] === undefined || this.dataAdd.FRACCMONEYP[i] === null || this.dataAdd.FRACCMONEYP[i] === '') {
        this.dataAdd.FRACCMONEYP[i] = 0;
      }
    } else {
       if (this.dataAdd.FRACCMONEYP[i] === 0 || this.dataAdd.FRACCMONEYP[i] === '0') {
         this.dataAdd.FRACCMONEYP[i] = '';
       }
    }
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
    private cdr: ChangeDetectorRef,
    private modalCtrl: ModalController,
  ) { }

  ngOnInit(): void {
    this.dataAdd.citizen = this.tokenStorage.getUser().citizen;
    this.dataAdd.search = "";
    this.dataAdd.FNANNALSSEQREQ_DETAIL = "";
    this.fetchdata();
    this.rownum = 1;
    this.dataAdd.DATENOWS = '';
    this.dataAdd.DATENOWT = '';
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
        if (data && data.length > 0) {
          this.dataAdd.UFACULTY_CODE = data[0].FACULTY_CODE;
          this.dataAdd.UCAMPUS_CODE = data[0].CAMPUS_CODE;
        }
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
        if (data && data.length > 0) {
          this.dataAdd.PRIVILEGE_RSTATUS = data[0].PRIVILEGE_RSTATUS;
        }
        //หน่วยเบิกจ่าย
        var Tablein = {
          "opt": "viewCAMPUS",
          "PRIVILEGE_RSTATUS": this.dataAdd.PRIVILEGE_RSTATUS || '',
          "citizen": this.tokenStorage.getUser().citizen
        }
        this.apiService
          .getdata(Tablein, this.url1)
          .pipe(first())
          .subscribe((datac: any) => {
            this.datacampus = datac;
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
                this.fetchdatalist();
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

  fetchdatalist() {
    this.activeTab = 'pending';
    this.page = 1;
    this.filteredList = [];
    this.datalist = null;
    this.datalistapp = null;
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
          this.datalist = data.data;
          this.loading = null;
          this.rownum = 'true';
          this.updateFilteredLists();
          // Count pages for PDFs
          if (this.datalist && this.datalist.length > 0) {
            this.datalist.forEach((p: any) => {
              if (p.clearcheck) this.countPdfPages(p.clearcheck, p, 'clearcheck_pages');
              if (p.disbursemente) this.countPdfPages(p.disbursemente, p, 'disbursemente_pages');
              if (p.linkreport) this.countPdfPages(p.linkreport, p, 'linkreport_pages');
            });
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
    this.filteredAppList = [];
    this.loading = true;
    this.datalist = null;
    this.datalistapp = null;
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
              if (p.disbursement) this.countPdfPages(p.disbursement, p, 'disbursement_pages');
              if (p.clearcheck) this.countPdfPages(p.clearcheck, p, 'clearcheck_pages');
              if (p.linkreport) this.countPdfPages(p.linkreport, p, 'linkreport_pages');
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
  datenow(datenow: any) {
    const yyyy = datenow.getFullYear();
    let mm = datenow.getMonth() + 1; // Months start at 0!
    let dd = datenow.getDate();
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
    this.dataAdd.FNANNALS_CODE = '';
    this.dataAdd.FNANNALSMAP_CODE = '';
    this.dataAdd.CHIEF_CODE = '';
    this.dataAdd.DEPARTMENT_CODE = '';
    this.dataAdd.FNANNALS_MONEYC = '';
    this.dataAdd.FNRESTATUS_CODE = '2';
    this.dataAdd.CITIZEN_IDP1 = '';
    this.dataAdd.CITIZEN_IDP2 = '';
    this.dataAdd.CITIZEN_IDP3 = '';
    this.dataAdd.CITIZEN_IDP4 = '';
    this.dataAdd.PLINCOME_CODE = '';
    this.dataAdd.PLGPRODUCT_CODE = '';
    this.dataAdd.CAMPUS_CODE = '';
    this.dataAdd.FRACCCODE = [];
    this.dataAdd.FRACCMONEY = [];
    this.dataAdd.FRACCMONEYP = [];
    for (let i = 0; i < this.number.length; i++) {
      this.dataAdd.FRACCCODE[i] = '';
      this.dataAdd.FRACCMONEY[i] = '';
      this.dataAdd.FRACCMONEYP[i] = '';
    }
  }

  clearAccRow(index: number) {
    if (this.dataAdd && this.dataAdd.FRACCCODE) {
      this.dataAdd.FRACCCODE[index] = '';
    }
    if (this.dataAdd && this.dataAdd.FRACCMONEY) {
      this.dataAdd.FRACCMONEY[index] = '';
    }
    if (this.dataAdd && this.dataAdd.FRACCMONEYP) {
      this.dataAdd.FRACCMONEYP[index] = '';
    }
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
  // ฟังก์ขันสำหรับการนำข้อมูลมาแสดงเพื่อแก้ไข
  editdata(id: any, id2: any, money: any, mail: any, bookdate: any, name: any, clearcheck: any, linkreport: any = null) {
    this.setshowbti();
    this.onChangeedoc();
    this.onChangechief();
    this.onChangeReceiptdetail(id2);
    this.dataAdd.FNANNALSMAP_CODE = id;
    this.dataAdd.FNANNALS_CODE = id2;
    this.dataAdd.FNANNALS_MONEYC = parseFloat(money).toFixed(2);
    this.dataAdd.USERNAME_CISCO = mail;
    this.dataAdd.FNANNALS_BOOK_AT = bookdate;
    this.dataAdd.FSTF_FNAME = name;
    this.dataAdd.EBOOKREQ_LINK = clearcheck;
    this.dataAdd.linkreport = linkreport;
    //console.log(id2);
    this.rowpbi = true;
  }
  // ฟังก์ขันสำหรับการนำข้อมูลมาแสดงเพื่อแก้ไข
  editdatapp(id: any, link: any, money: any, status: any, linkreport: any = null) {
    this.setshowbti();
    this.onChangeedoc();
    this.onChangechief();
    this.dataAdd.FNANNALSMAP_CODE = id;
    this.dataAdd.EBOOKREQ_LINK = link;
    this.dataAdd.FNANNALS_MONEYC = parseFloat(money).toFixed(2);
    this.dataAdd.FNRESTATUS_CODE = status;
    this.dataAdd.linkreport = linkreport;
    this.rowpbi = '';
    this.rowpbu = 1;
  }
  // ฟังก์ขันสำหรับการนำข้อมูลมาแสดงเพื่อแก้ไข
  editdatapr(id: any, id2: any, money: any, mail: any, bookdate: any, name: any, linkclear: any = null) {

    this.setshowbti();
    this.onChangeedoc();
    this.onChangechief();
    this.fetchdatareportnamea();
    this.onChangeReceiptdetail(id2);
    this.dataAdd.FNANNALSMAP_CODE = id;
    this.dataAdd.FNANNALS_CODE = id2;
    this.dataAdd.FNANNALS_MONEYC = parseFloat(money).toFixed(2);
    this.dataAdd.USERNAME_CISCO = mail;
    this.dataAdd.FNANNALS_BOOK_AT = bookdate;
    this.dataAdd.FSTF_FNAME = name;
    this.dataAdd.linkclear = linkclear;
    this.rowpbi = true;

    this.apiService
      .getById(id2, this.url)
      .pipe(first())
      .subscribe((data: any) => {
        // this.dataSeq = data.data2;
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
        if (data && data.data2 && data.data2.length) {
          for (let i = 0; i < data.data2.length; i++) {
            const rawCode = data.data2[i].FRACC_CODE;
            this.dataAdd.FRACCCODE[i] = typeof rawCode === 'string' ? rawCode.trim() : rawCode;
            const m = parseFloat(data.data2[i].FNANNALSMAPACC_MONEY);
            const mp = parseFloat(data.data2[i].FNANNALSMAPACC_MONEYP);
            this.dataAdd.FRACCMONEY[i] = isNaN(m) ? '' : m.toFixed(2);
            this.dataAdd.FRACCMONEYP[i] = isNaN(mp) ? '' : mp.toFixed(2);
          }
        }
      });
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
          this.Uploadfiles.uploadcheck(mergedFile, this.dataAdd.FACULTY_CODE, this.dataAdd.PLYEARBUDGET_CODE, id, user.citizen, '81')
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
  onChangepdf(event: any) {
    this.file = event.target.files[0];
  }

  // ฟังก์ขันสำหรับการเพิ่มข้อมูล
  insertdata() {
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
      this.apiService
        .getupdate(this.dataAdd, this.url)
        .pipe(first())
        .subscribe((data: any) => {
          //console.log(data.status);   uploadbook    
          if (data.status == 1) {
            this.Uploadfiles.uploadcontract(this.file, this.dataAdd.FACULTY_CODE, this.dataAdd.PLYEARBUDGET_CODE, data.id, this.dataAdd.citizen, '81')
              .subscribe((event: any) => {
                // 
                if (event.type == 4) {
                  this.fetchdatalist();
                }
              }
              );
            if (this.dataAdd.FNRESTATUS_CODE == '0') {
              this.dataAdd.opt = "sendemailNRE";
              this.apiService
                .getupdate(this.dataAdd, this.url)
                .pipe(first())
                .subscribe((data: any) => {
                });
            }

            this.fetchdatalist();
            this.toastr.success("แจ้งเตือน:เพิ่มข้อมูลเรียบร้อยแล้ว");
            document.getElementById("ModalClose")?.click();
          } else {
            this.toastr.warning("แจ้งเตือน:ไม่สามารถเพิ่มข้อมูลได้");
          }
        });


    }
  }
  updatedata() {

    this.dataAdd.opt = "update";
    this.apiService
      .getupdate(this.dataAdd, this.url)
      .pipe(first())
      .subscribe((data: any) => {
        //console.log(data.status);       
        if (data.status == 1) {
          this.Uploadfiles.uploadcontract(this.file, this.dataAdd.FACULTY_CODE, this.dataAdd.PLYEARBUDGET_CODE, this.dataAdd.FNANNALSMAP_CODE, this.dataAdd.citizen, '81')
            .subscribe((event: any) => {
              // 
              if (event.type == 4) {
                this.fetchdatalistapp();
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
  onChangeRadio(event: any) {
    this.dataAdd.FNRESTATUS = event;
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
  exportpdf(link: any) {
    const cacheBuster = new Date().getTime();
    const reportLink = link + (link.includes('?') ? '&' : '?') + 't=' + cacheBuster;
    this.pdfUrlToView = this.sanitizer.bypassSecurityTrustResourceUrl(reportLink);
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
          this.toastr.success("แจ้งเตือน:ส่งอีเมลสถานะใบเสร็จเรียบร้อย");
        });

    }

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
          document.getElementById("ModalCloseReceipt")?.click();
        }
      });
  }
  // ฟังก์ชัน การแสดงข้อมูลตามต้องการ
  onFilterChange() {
    if (this.activeTab === 'approved') {
      this.fetchdatalistapp();
    } else {
      this.fetchdatalist();
    }
  }
  onSearchChange() {
    this.page = 1;
    this.updateFilteredLists();
  }
  clearSearch() {
    this.searchTerm = '';
    this.page = 1;
    this.updateFilteredLists();
  }
  sortBy(column: string) {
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
      return 'fa-solid fa-sort sort-icon-idle';
    }
    return this.sortDirection === 'asc'
      ? 'fa-solid fa-sort-up sort-icon-active'
      : 'fa-solid fa-sort-down sort-icon-active';
  }
  updateFilteredLists() {
    this.filteredList = this.filterAndSort(Array.isArray(this.datalist) ? this.datalist : []);
    this.filteredAppList = this.filterAndSort(Array.isArray(this.datalistapp) ? this.datalistapp : []);
  }
  private filterAndSort(items: any[]): any[] {
    const term = (this.searchTerm || '').toString().trim().toLowerCase();
    let result = term
      ? items.filter((item) => {
          const fields = [
            item.FNANNALS_BOOK_SDATE,
            item.FSTF_FNAME,
            item.FACULTY_TNAME,
            item.FNANNALS_BOOK_SUB,
            item.FNTYPESUBJECT_NAME,
            item.FNANNALS_NUMBER,
            item.FNANNALS_AMOUNT,
            item.FNRESTATUS_NAME,
          ];
          return fields.some((f) => (f !== null && f !== undefined ? String(f).toLowerCase().includes(term) : false));
        })
      : [...items];

    if (this.sortColumn) {
      const col = this.sortColumn;
      const dir = this.sortDirection === 'asc' ? 1 : -1;
      result.sort((a, b) => {
        let cmp = 0;
        if (col === 'FNANNALS_AMOUNT') {
          const va = parseFloat(a[col]) || 0;
          const vb = parseFloat(b[col]) || 0;
          cmp = va - vb;
        } else if (col === 'FNANNALS_BOOK_SDATE') {
          cmp = this.parseThaiDate(a[col]) - this.parseThaiDate(b[col]);
        } else {
          const sa = (a[col] ?? '').toString();
          const sb = (b[col] ?? '').toString();
          cmp = sa.localeCompare(sb, 'th');
        }
        return cmp * dir;
      });
    }
    return result;
  }
  private parseThaiDate(val: any): number {
    if (!val) return 0;
    const firstPart = String(val).split('-')[0].trim();
    const parts = firstPart.split('/');
    if (parts.length === 3) {
      const d = parseInt(parts[0], 10) || 0;
      const m = parseInt(parts[1], 10) || 0;
      const y = parseInt(parts[2], 10) || 0;
      return y * 10000 + m * 100 + d;
    }
    return 0;
  }
  onTableDataChange(event: any) {
    this.page = event;
  }
  onTableSizeChange(event: any): void {
    this.tableSize = Number(event.target.value);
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
  async openPdfAnnotator(p: any) {
    const link1 = p.EBOOKREQ_LINK || p.clearcheck;
    const link2 = p.linkreport;

    if (!link1) {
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

        // Determine the order: put the single-page file first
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
      const cacheBuster = new Date().getTime();
      finalPdfUrl = link1 + (link1.includes('?') ? '&' : '?') + 't=' + cacheBuster;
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
    }
  }
  async openPdfAnnotator1(p: any) {
    const link1 = p.clearcheck;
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

        // Determine the order: put the single-page file first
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
      const link = link1 || link2;
      const cacheBuster = new Date().getTime();
      finalPdfUrl = link + (link.includes('?') ? '&' : '?') + 't=' + cacheBuster;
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
             
          this.Uploadfiles.uploadcheck(file, this.dataAdd.FACULTY_CODE, this.dataAdd.PLYEARBUDGET_CODE, p.FNANNALSMAP_CODE, user.citizen, '81')
            .subscribe((event: any) => {
              if (event.type == 4) {
                              // หลังจากอัปโหลดสำเร็จ ให้บันทึกสถานะ
                              this.dataAdd.opt = "sendfile";
                              this.dataAdd.FNANNALSMAP_CODE=p.FNANNALSMAP_CODE;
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
}
