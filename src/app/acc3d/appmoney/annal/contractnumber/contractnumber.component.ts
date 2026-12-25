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
import { defineLocale } from 'ngx-bootstrap/chronos';
import { thLocale } from 'ngx-bootstrap/locale'; // ✅ เปลี่ยนเป็น path ที่ถูกต้อง
import { BsLocaleService } from 'ngx-bootstrap/datepicker';
defineLocale('th', thLocale); // โหลด locale ภาษาไทย
import { ModalController } from '@ionic/angular';
import { PdfAnnotatorModalComponent } from 'src/app/shared/pdf-annotator/public-api';

@Component({
  selector: 'app-contractnumber',
  templateUrl: './contractnumber.component.html',
  styleUrls: ['./contractnumber.component.scss']
})
export class ContractnumberComponent implements OnInit {
  datalist: any;
  loading: any;
  rownum: any;
  file: any;
  dataFac: any;
  dataYear: any;
  datarstatus: any;
  dataName: any;
  dataNameb: any;
  url = "/acc3d/appmoney/annal/contractnumber.php";
  url1 = "/acc3d/appmoney/userpermission.php";
  dataProvince: any;
  rowpbi: any;
  rowpbu: any;
  rownum1: any;
  dataAdd: any = {};
  locale = 'th-be';
  dataSeq: any;
  //locales = listLocales();
  datalistapp: any;
  page = 1;
  count = 0;
  number = 0;
  tableSize = 40;
  tableSizes = [40, 100, 200];
  searchTerm: any = '';
  activeTab: 'pending' | 'approved' = 'pending';
  sortColumn: string = '';
  sortDirection: 'asc' | 'desc' = 'asc';
  filteredList: any[] = [];
  filteredAppList: any[] = [];

  get currentTotal(): number {
    return this.rownum1 ? this.filteredAppList.length : this.filteredList.length;
  }

  get displayStart(): number {
    return this.currentTotal === 0 ? 0 : (this.page - 1) * this.tableSize + 1;
  }

  get displayEnd(): number {
    return Math.min(this.page * this.tableSize, this.currentTotal);
  }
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
    private modalCtrl: ModalController,
    private cdr: ChangeDetectorRef
  ) { }

  ngOnInit(): void {
    this.localeService.use('th');
    this.dataAdd.citizen = this.tokenStorage.getUser().citizen;
    this.dataAdd.search = "";
    this.dataAdd.FNANNALSSEQREQ_DETAIL = "";
    this.fetchdata();
    this.rownum = 1;
    this.dataAdd.DATENOWS = '';
    this.dataAdd.DATENOWT = '';
    this.dataAdd.CITIZEN_IDA = '';
    this.dataAdd.CITIZEN_IDB = '';
    this.dataAdd.DATENOWE = '';
    this.dataAdd.DATENOWR = '';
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
                this.fetchdatareport();

              });
          });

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
        //this.dataAdd.CITIZEN_IDA = data[0].CITIZEN_ID;
        //this.dataAdd.CITIZEN_IDB = data[1].CITIZEN_ID;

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
          this.datalist = data.data;
          this.loading = null;
          this.rownum = 'true';
          this.updateFilteredLists();
          // Count pages for PDFs
          if (this.datalist && this.datalist.length > 0) {
            this.datalist.forEach((p: any) => {
              if (p.link3) this.countPdfPages(p.link3, p, 'link3_pages');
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
              if (p.CONTRACT_LINK) this.countPdfPages(p.CONTRACT_LINK, p, 'CONTRACT_LINK_pages');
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
  showinput() {
    this.rowpbi = 1;
    this.rowpbu = '';
  }
  setshowbti() {
    this.dataAdd.EBOOKREQ_FILE = '';
    this.dataAdd.FNANNALS_MONEYC = '';
    this.dataAdd.FNANNALS_NUMBER = '';
  }
  // ฟังก์ขันสำหรับการนำข้อมูลมาแสดงเพื่อแก้ไข
  editdata(id: any, link: any, number: any, date: any, date1: any, money: any, mail: any) {
    this.setshowbti();
    this.fetchdatareport();
    this.dataAdd.FNANNALS_CODE = id;
    this.dataAdd.FNANNALS_NUMBER = number;
    this.dataAdd.EBOOKREQ_LINK = link;
    this.dataAdd.DATENOWE = new Date(date)
    this.dataAdd.DATENOWR = new Date(date1);
    this.dataAdd.FNANNALS_MONEYC = parseFloat(money).toFixed(2);
    this.dataAdd.EBOOKREQ_LINK = link;
    this.dataAdd.USERNAME_CISCO = mail;
    this.rowpbi = true;
  }
  // ฟังก์ขันสำหรับการนำข้อมูลมาแสดงเพื่อแก้ไข
  editdatapp(id: any, link: any, ciz1: any, ciz2: any, number: any, code: any, date: any, date1: any, money: any) {
    this.setshowbti();
    this.fetchdatareport();
    this.dataAdd.FNANNALSMAP_CODE = id;
    this.dataAdd.EBOOKREQ_LINK = link;
    this.dataAdd.FNANNALS_NUMBER = number;
    this.dataAdd.CITIZEN_IDA = ciz1;
    this.dataAdd.CITIZEN_IDB = ciz2;
    this.dataAdd.FNANNALS_CODE = code;
    this.dataAdd.DATENOWE = new Date(date)
    this.dataAdd.DATENOWR = new Date(date1);
    this.dataAdd.FNANNALS_MONEYC = parseFloat(money).toFixed(2);
    //console.log(number);
    this.rowpbi = '';
    this.rowpbu = 1;
  }
  onChangepdf(event: any) {
    this.file = event.target.files[0];
  }

  // ฟังก์ขันสำหรับการเพิ่มข้อมูล
  insertdata() {
    if (this.dataAdd.EBOOKREQ_FILE == '' || this.dataAdd.FNANNALS_NUMBER == '' || this.dataAdd.CITIZEN_IDA == '' || this.dataAdd.CITIZEN_IDB == '') {
      if (this.dataAdd.EBOOKREQ_FILE == '') {
        this.toastr.warning("แจ้งเตือน:กรุณาแนบไฟล์");
      }
      if (this.dataAdd.FNANNALS_NUMBER == '') {
        this.toastr.warning("แจ้งเตือน:กรุณากรอกเลขสัญญา");
      }
      if (this.dataAdd.CITIZEN_IDA == '') {
        this.toastr.warning("แจ้งเตือน:กรุณาเลือกการเงินผู้รับผิดชอบ");
      }
      if (this.dataAdd.CITIZEN_IDB == '') {
        this.toastr.warning("แจ้งเตือน:กรุณากรอกเลือกผู้เสนอเขียนเช็ค");
      }

    } else {

      this.Uploadfiles.uploadcontract(this.file, this.dataAdd.FACULTY_CODE, this.dataAdd.PLYEARBUDGET_CODE, this.dataAdd.FNANNALS_CODE, this.dataAdd.citizen, '21')
        .subscribe((event: any) => {
          // 
          if (event.type == 4) {
            this.dataAdd.opt = "insert";
            if (this.dataAdd.DATENOWR == '') {
              this.dataAdd.DATENOWR1 = '';
              this.dataAdd.DATENOWE1 = '';
            } else {
              this.dataAdd.DATENOWR1 = this.datenow(this.dataAdd.DATENOWR);
              this.dataAdd.DATENOWE1 = this.datenow(this.dataAdd.DATENOWE);
            }
            this.apiService
              .getupdate(this.dataAdd, this.url)
              .pipe(first())
              .subscribe((data: any) => {
                //console.log(data.status);   uploadbook    
                if (data.status == 1) {
                  this.fetchdatalist();
                  this.toastr.success("แจ้งเตือน:เพิ่มข้อมูลเรียบร้อยแล้ว");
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
  updatedata() {

    this.dataAdd.opt = "update";
    if (this.dataAdd.DATENOWR == '') {
      this.dataAdd.DATENOWR1 = '';
      this.dataAdd.DATENOWE1 = '';
    } else {
      this.dataAdd.DATENOWR1 = this.datenow(this.dataAdd.DATENOWR);
      this.dataAdd.DATENOWE1 = this.datenow(this.dataAdd.DATENOWE);
    }
    this.apiService
      .getupdate(this.dataAdd, this.url)
      .pipe(first())
      .subscribe((data: any) => {
        //console.log(data.status);       
        if (data.status == 1) {
          this.Uploadfiles.uploadcontract(this.file, this.dataAdd.FACULTY_CODE, this.dataAdd.PLYEARBUDGET_CODE, this.dataAdd.FNANNALS_CODE, this.dataAdd.citizen, '21')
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
  fetchdataloadshow(id: any) {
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
      return 'fa-sort sort-icon-idle';
    }
    return this.sortDirection === 'asc'
      ? 'fa-sort-up sort-icon-active'
      : 'fa-sort-down sort-icon-active';
  }

  updateFilteredLists(): void {
    const term = (this.searchTerm ?? '').toString().trim().toLowerCase();
    const numericCols = new Set(['FNANNALS_AMOUNT']);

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

  // ฟังก์ชัน การแสดงข้อมูลตามต้องการ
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
}
