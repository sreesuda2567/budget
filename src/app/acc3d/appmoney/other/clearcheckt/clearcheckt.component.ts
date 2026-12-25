import { Component, OnInit, ElementRef, HostListener, ChangeDetectorRef } from '@angular/core';
import { ApiPdoService } from '../../../../_services/api-pui.service';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { TokenStorageService } from '../../../../_services/token-storage.service';
import { PDFDocument } from 'pdf-lib';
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

@Component({
  selector: 'app-clearcheckt',
  templateUrl: './clearcheckt.component.html',
  styleUrls: ['./clearcheckt.component.scss']
})
export class ClearchecktComponent implements OnInit {
  datalist: any;
  loading: any;
  rownum: any;
  file: any;
  dataFac: any;
  dataYear: any;
  datarstatus: any;
  dataName: any;
  dataNameb: any;
  url = "/acc3d/appmoney/other/clearother.php";
  url1 = "/acc3d/appmoney/userpermission.php";
  dataProvince: any;
  rowpbi: any;
  rowpbu: any;
  rownum1: any;
  dataAdd: any = {};
  locale = 'th-be';
  locales = listLocales();
  datalistapp: any;
  datachief: any;
  dataEdoc: any;
  searchTerm: any;
  dataSeq: any;
  activeTab: 'pending' | 'approved' = 'pending';
  sortColumn: string = '';
  sortDirection: 'asc' | 'desc' = 'asc';
  filteredList: any[] = [];
  filteredAppList: any[] = [];
  page = 1;
  count = 0;
  number = 0;
  tableSize = 20;
  tableSizes = [20, 30, 40, 100, 200];
  previewPdfUrl: string = '';
  safePdfUrl: SafeResourceUrl = '';
  pdfUrlToView: SafeResourceUrl | null = null;

  get currentTotal(): number {
    return (this.activeTab === 'pending' ? this.filteredList : this.filteredAppList).length;
  }

  get displayStart(): number {
    return this.currentTotal === 0 ? 0 : (this.page - 1) * this.tableSize + 1;
  }

  get displayEnd(): number {
    return Math.min(this.page * this.tableSize, this.currentTotal);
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
          var varN2 = {
            "opt": "viewnamecheckm",
            "citizen": this.tokenStorage.getUser().citizen,
            "FACULTY_CODE": data[0].FACULTY_CODE
          }
          this.apiService
            .getdata(varN2, this.url1)
            .pipe(first())
            .subscribe((data2: any) => {
              this.dataNameb = data2;
              if (data2 && data2.length > 0) {
                this.dataAdd.CITIZEN_IDA = data2[0].CITIZEN_IA;
              }
            });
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



  }
  onChangechief() {
    this.datachief = null;
    this.dataAdd.opt = "viewCHIEFANNAL";
    this.apiService
      .getdata(this.dataAdd, this.url1)
      .pipe(first())
      .subscribe((data: any) => {
        this.datachief = data;
        //  this.dataAdd.CHIEF_CODE = data[0].CHIEF_CODE;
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
        // this.dataAdd.DEPARTMENT_CODE = data.data[0].mapSectionCode;
      });
  }
  fetchdatareport() {
    this.dataNameb = null;
    var varN1 = {
      "opt": "viewnamecheckm",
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
      .subscribe({
        next: (data: any) => {
          if (data && data.status == 1) {
            this.datalist = data.data || [];
            this.loading = null;
            this.rownum = 'true';
            this.updateFilteredLists();
            // Count pages for PDFs
            if (this.datalist && this.datalist.length > 0) {
              this.datalist.forEach((p: any) => {
                //  if (p.CONTRACT_LINK) this.countPdfPages(p.CONTRACT_LINK, p, 'CONTRACT_LINK_pages');
                if (p.linkclear) this.countPdfPages(p.linkclear, p, 'linkclear_pages');
              });
            }
          } else {
            this.datalist = (data && Array.isArray(data.data)) ? data.data : [];
            this.loading = null;
            this.rownum = null;
            this.updateFilteredLists();
            this.toastr.warning("แจ้งเตือน:ไม่มีข้อมูล");
          }
        },
        error: () => {
          this.datalist = [];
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
    this.rownum = null;
    this.rownum1 = null;
    this.dataAdd.opt = "readapp";
    this.apiService
      .getdata(this.dataAdd, this.url)
      .pipe(first())
      .subscribe({
        next: (data: any) => {
          if (data && data.status == '1') {
            this.datalistapp = data.data || [];
            this.loading = null;
            this.rownum1 = 1;
            this.updateFilteredLists();
            // Count pages for PDFs
            if (this.datalistapp && this.datalistapp.length > 0) {
              this.datalistapp.forEach((p: any) => {
                if (p.clearcheck) this.countPdfPages(p.clearcheck, p, 'clearcheck_pages');
              });
            }
          } else {
            this.rownum1 = null;
            this.loading = null;
            this.datalistapp = (data && Array.isArray(data.data)) ? data.data : [];
            this.updateFilteredLists();
            this.toastr.warning("แจ้งเตือน:ไม่มีข้อมูล");
          }
        },
        error: () => {
          this.rownum1 = null;
          this.loading = null;
          this.datalistapp = [];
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
  showinput() {
    this.rowpbi = 1;
    this.rowpbu = '';
  }
  setshowbti() {
    this.dataAdd.EBOOKREQ_FILE = '';
    this.dataAdd.FNANNALSMAP_CODE = '';
    this.dataAdd.FNANNALS_MONEYC = '';
    this.dataAdd.FNANNALS_MONEYRE = 0;
    this.dataAdd.CHIEF_CODE = '';
    this.dataAdd.DEPARTMENT_CODE = '';
    this.dataAdd.FNEXACCTD_NOTE = '';
  }
  // ฟังก์ขันสำหรับการนำข้อมูลมาแสดงเพื่อแก้ไข
  editdata(id: any, id2: any, no: any, link: any) {
    this.setshowbti();
    this.fetchdatareport();
    this.onChangeedoc();
    this.onChangechief();
    this.dataAdd.FNANNALS_CODE = id;
    this.dataAdd.FNANNALSMAP_CODE = id2;
    this.dataAdd.FNANNALS_NUMBER = no;
    this.dataAdd.EBOOKREQ_LINK = link;
    this.rowpbi = true;
    this.rowpbu = '';
  }
  // ฟังก์ขันสำหรับการนำข้อมูลมาแสดงเพื่อแก้ไขFNANNALSMAP_CODE
  editdatapp(id: any, id2: any, link: any, ciz: any, mon1: any, mon2: any, edoc: any, chief: any) {
    this.setshowbti();
    this.fetchdatareport();
    this.onChangeedoc();
    this.onChangechief();
    this.dataAdd.FNANNALS_CODE = id;
    this.dataAdd.FNANNALSMAP_CODE = id2;
    this.dataAdd.EBOOKREQ_LINK = link;
    this.dataAdd.CITIZEN_IDA = ciz;
    this.dataAdd.FNANNALS_MONEYC =  parseFloat(mon1).toFixed(2);;
    this.dataAdd.FNANNALS_MONEYRE =  parseFloat(mon2).toFixed(2);
    this.dataAdd.CHIEF_CODE = chief;
    this.dataAdd.DEPARTMENT_CODE = edoc;
    this.rowpbi = '';
    this.rowpbu = 1;
  }
  onChangepdf(event: any) {
    this.file = event.target.files[0];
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
  // ฟังก์ขันสำหรับการเพิ่มข้อมูล
  insertdata() {
    if (this.dataAdd.EBOOKREQ_FILE == '' || this.dataAdd.FNANNALS_MONEYC == '' || this.dataAdd.CHIEF_CODE == '' || this.dataAdd.DEPARTMENT_CODE == '') {
      if (this.dataAdd.EBOOKREQ_FILE == '') {
        this.toastr.warning("แจ้งเตือน:กรุณาแนบไฟล์");
      }
      if (this.dataAdd.FNANNALS_MONEYC == '') {
        this.toastr.warning("แจ้งเตือน:กรุณากรอกจำนวนเงิน");
      }
      if (this.dataAdd.CHIEF_CODE == '') {
        this.toastr.warning("แจ้งเตือน:กรุณาเลือกเรียน");
      }
      if (this.dataAdd.DEPARTMENT_CODE == '') {
        this.toastr.warning("แจ้งเตือน:กรุณาเลือกสารบรรณ");
      }

    } else {
      this.dataAdd.opt = "insert";
      this.apiService
        .getupdate(this.dataAdd, this.url)
        .pipe(first())
        .subscribe((data: any) => {
          //console.log(data.status);   uploadbook    
          if (data.status == 1) {
            this.Uploadfiles.uploadcontract(this.file, this.dataAdd.FACULTY_CODE, this.dataAdd.PLYEARBUDGET_CODE, data.id, this.dataAdd.citizen, '56')
              .subscribe((event: any) => {
                // 
                if (event.type == 4) {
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
  updatedata() {

    this.dataAdd.opt = "update";
    this.apiService
      .getupdate(this.dataAdd, this.url)
      .pipe(first())
      .subscribe((data: any) => {
        //console.log(data.status);       
        if (data.status == 1) {
          this.Uploadfiles.uploadcontract(this.file, this.dataAdd.FACULTY_CODE, this.dataAdd.PLYEARBUDGET_CODE, this.dataAdd.FNANNALSMAP_CODE, this.dataAdd.citizen, '56')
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
  onFilterChange(): void {
    if (this.activeTab === 'approved') {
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
      return 'fa-sort';
    }
    return this.sortDirection === 'asc' ? 'fa-sort-up' : 'fa-sort-down';
  }

  updateFilteredLists(): void {
    this.filteredList = this.filterAndSort(Array.isArray(this.datalist) ? this.datalist : [], false);
    this.filteredAppList = this.filterAndSort(Array.isArray(this.datalistapp) ? this.datalistapp : [], true);
    const total = this.currentTotal;
    const maxPage = Math.max(1, Math.ceil(total / (this.tableSize || 20)));
    if (this.page > maxPage) {
      this.page = maxPage;
    }
    if (this.page < 1) {
      this.page = 1;
    }
  }

  private parseThaiDate(value: any): number {
    if (!value) {
      return 0;
    }
    const raw = String(value).trim();
    const firstPart = raw.split('-')[0].trim();

    const slashMatch = firstPart.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    if (slashMatch) {
      const day = parseInt(slashMatch[1], 10);
      const month = parseInt(slashMatch[2], 10) - 1;
      let year = parseInt(slashMatch[3], 10);
      if (year > 2400) {
        year -= 543;
      }
      return new Date(year, month, day).getTime() || 0;
    }

    const thaiMonths: { [key: string]: number } = {
      'ม.ค.': 0, 'มกราคม': 0,
      'ก.พ.': 1, 'กุมภาพันธ์': 1,
      'มี.ค.': 2, 'มีนาคม': 2,
      'เม.ย.': 3, 'เมษายน': 3,
      'พ.ค.': 4, 'พฤษภาคม': 4,
      'มิ.ย.': 5, 'มิถุนายน': 5,
      'ก.ค.': 6, 'กรกฎาคม': 6,
      'ส.ค.': 7, 'สิงหาคม': 7,
      'ก.ย.': 8, 'กันยายน': 8,
      'ต.ค.': 9, 'ตุลาคม': 9,
      'พ.ย.': 10, 'พฤศจิกายน': 10,
      'ธ.ค.': 11, 'ธันวาคม': 11
    };
    const thaiMatch = firstPart.match(/(\d{1,2})\s+([^\s]+)\s+(\d{4})/);
    if (thaiMatch && thaiMonths[thaiMatch[2]] !== undefined) {
      const day = parseInt(thaiMatch[1], 10);
      const month = thaiMonths[thaiMatch[2]];
      let year = parseInt(thaiMatch[3], 10);
      if (year > 2400) {
        year -= 543;
      }
      return new Date(year, month, day).getTime() || 0;
    }

    const parsed = Date.parse(raw);
    return isNaN(parsed) ? 0 : parsed;
  }

  private filterAndSort(source: any[], isApproved: boolean): any[] {
    const term = (this.searchTerm || '').toString().trim().toLowerCase();
    let result = source.slice();

    if (term) {
      result = result.filter((item: any) => {
        const fields = isApproved
          ? [
              item.FNANNALS_BOOK_SDATE,
              item.FSTF_FNAME,
              item.FSTF_LNAME,
              item.FACULTY_TNAME,
              item.FNANNALS_BOOK_SUB,
              item.FNTYPESUBJECT_NAME,
              item.FNALLBW_CTNO,
              item.FNANNALS_AMOUNT,
              item.FNANNALS_MONEYRE
            ]
          : [
              item.FNANNALS_BOOK_SDATE,
              item.FSTF_FNAME,
              item.FSTF_LNAME,
              item.FACULTY_TNAME,
              item.FNANNALS_BOOK_SUB,
              item.FNTYPESUBJECT_NAME,
              item.FNALLBW_CTNO,
              item.FNANNALSMAP_DATEDU1,
              item.FNANNALS_AMOUNT
            ];
        return fields.some((val: any) =>
          val !== null && val !== undefined && String(val).toLowerCase().includes(term)
        );
      });
    }

    if (this.sortColumn) {
      const col = this.sortColumn;
      const dir = this.sortDirection === 'asc' ? 1 : -1;
      result.sort((a: any, b: any) => {
        if (col === 'FNANNALS_AMOUNT' || col === 'FNANNALS_MONEYRE') {
          const aNum = parseFloat(String(a[col] ?? '').replace(/,/g, '')) || 0;
          const bNum = parseFloat(String(b[col] ?? '').replace(/,/g, '')) || 0;
          return (aNum - bNum) * dir;
        }
        if (col === 'FNANNALS_BOOK_SDATE' || col === 'FNANNALSMAP_DATEDU1') {
          return (this.parseThaiDate(a[col]) - this.parseThaiDate(b[col])) * dir;
        }
        if (col === 'FSTF_FNAME') {
          const aName = `${a.FSTF_FNAME ?? ''} ${a.FSTF_LNAME ?? ''}`.trim();
          const bName = `${b.FSTF_FNAME ?? ''} ${b.FSTF_LNAME ?? ''}`.trim();
          return aName.localeCompare(bName, 'th') * dir;
        }
        const aVal = String(a[col] ?? '');
        const bVal = String(b[col] ?? '');
        return aVal.localeCompare(bVal, 'th') * dir;
      });
    }

    return result;
  }

  // ฟังก์ชัน การแสดงข้อมูลตามต้องการ
  onTableDataChange(event: any) {
    this.page = event;
  }
  onTableSizeChange(event: any): void {
    this.tableSize = Number(event.target.value) || 20;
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
      console.log(p.EBOOKREQ_LINK);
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

  async countPdfPages(url: string, item: any, propertyName: string) {
    if (!url) return;
    try {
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
}
