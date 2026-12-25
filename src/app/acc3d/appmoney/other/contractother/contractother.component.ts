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
  selector: 'app-contractother',
  templateUrl: './contractother.component.html',
  styleUrls: ['./contractother.component.scss']
})
export class ContractotherComponent implements OnInit {
  datalist: any;
  loading: any;
  rownum: any;
  file: any;
  dataFac: any;
  dataYear: any;
  datarstatus: any;
  dataName: any;
  dataNameb: any;
  url = "/acc3d/appmoney/other/contractother.php";
  url1 = "/acc3d/appmoney/userpermission.php";
  dataProvince: any;
  rowpbi: any;
  rowpbu: any;
  rownum1: any;
  dataAdd: any = {};
  locale = 'th-be';
  locales = listLocales();
  datalistapp: any;
  page = 1;
  count = 0;
  number = 0;
  tableSize = 20;
  tableSizes = [20, 30, 40, 100, 200];
  searchTerm: any = '';
  activeTab: 'pending' | 'approved' = 'pending';
  sortColumn: string = '';
  sortDirection: 'asc' | 'desc' = 'asc';
  filteredList: any[] = [];
  filteredAppList: any[] = [];
  dataSeq: any;
  datacampus: any;
  dataIncome: any;
  dataProduct: any;
  previewPdfUrl: string = '';
  safePdfUrl: SafeResourceUrl = '';

  get currentTotal(): number {
    return this.activeTab === 'approved' ? this.filteredAppList.length : this.filteredList.length;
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
    this.applyLocale('thBeLocale');
    this.fetchdata();
    this.rownum = 1;
    this.dataAdd.DATENOWS = '';
    this.dataAdd.DATENOWT = '';
    this.dataAdd.DATENOWD = '';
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
    this.dataAdd.FNANNALS_CODE = '';
    this.dataAdd.FNANNALSMAP_CODE = '';
    this.dataAdd.FNANNALS_NUMBER = '';
    this.dataAdd.DATENOWE = '';
    this.dataAdd.DATENOWR = '';
    this.dataAdd.FNANNALS_MONEYC = '';
    this.dataAdd.CAMPUS_CODE = '';
    this.dataAdd.PLINCOME_CODE = '';
    this.dataAdd.PLGPRODUCT_CODE = '';
    this.dataAdd.FNANNALSMAP_DEKA = '';
  }
  // ฟังก์ขันสำหรับการนำข้อมูลมาแสดงเพื่อแก้ไข
  editdata(id: any, money: any, link: any, campus: any, income: any, product: any, deka: any) {
    this.setshowbti();
    this.dataAdd.FNANNALS_CODE = id;
    this.dataAdd.FNANNALS_MONEYC = parseFloat(money).toFixed(2);
    this.dataAdd.EBOOKREQ_LINK = link;
    this.dataAdd.CAMPUS_CODE = campus;
    this.dataAdd.PLINCOME_CODE = income;
    this.dataAdd.PLGPRODUCT_CODE = product;
    this.dataAdd.FNANNALSMAP_DEKA = deka;
    this.rowpbi = true;
    this.rowpbu = '';
  }
  // ฟังก์ขันสำหรับการนำข้อมูลมาแสดงเพื่อแก้ไข
  editdatapp(id: any, link: any, ciz: any, number: any, date1: any, date2: any, code: any, money: any, campus: any, income: any, product: any) {
    this.setshowbti();
    this.dataAdd.FNANNALSMAP_CODE = id;
    this.dataAdd.EBOOKREQ_LINK = link;
    this.dataAdd.CITIZEN_IDA = ciz;
    this.dataAdd.FNANNALS_NUMBER = number;
    this.dataAdd.FNANNALS_CODE = code;
    this.dataAdd.CAMPUS_CODE = campus;
    this.dataAdd.PLINCOME_CODE = income;
    this.dataAdd.PLGPRODUCT_CODE = product;
    this.dataAdd.FNANNALS_MONEYC = parseFloat(money).toFixed(2);
    if (date1 != null) {
      this.dataAdd.DATENOWE = new Date(date1)
      this.dataAdd.DATENOWR = new Date(date2);
    }
    // console.log(date1);
    this.rowpbi = '';
    this.rowpbu = 1;
  }
  onChangepdf(event: any) {
    this.file = event.target.files[0];
  }

  // ฟังก์ขันสำหรับการเพิ่มข้อมูล
  insertdata() {
    if (this.dataAdd.EBOOKREQ_FILE == '') {
      if (this.dataAdd.EBOOKREQ_FILE == '') {
        this.toastr.warning("แจ้งเตือน:กรุณาแนบไฟล์");
      }

    } else {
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
            this.Uploadfiles.uploadcontract(this.file, this.dataAdd.FACULTY_CODE, this.dataAdd.PLYEARBUDGET_CODE, this.dataAdd.FNANNALS_CODE, this.dataAdd.citizen, '26')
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
          this.Uploadfiles.uploadcontract(this.file, this.dataAdd.FACULTY_CODE, this.dataAdd.PLYEARBUDGET_CODE, this.dataAdd.FNANNALS_CODE, this.dataAdd.citizen, '26')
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
  exportpdf(link: any) {
    let url = link;
    window.open(url, '_blank');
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
            item.FNCSTATUS_NAME,
            item.FNANNALS_NUMBER,
            item.FNANNALS_AMOUNT,
            item.FNANNALSMAP_DATEDU1,
            item.FNANNALSMAP_DATER1,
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
        } else if (col === 'FNANNALS_BOOK_SDATE' || col === 'FNANNALSMAP_DATEDU1' || col === 'FNANNALSMAP_DATER1') {
          const da = this.parseThaiDate(a[col]);
          const db = this.parseThaiDate(b[col]);
          if (da > 0 || db > 0) {
            cmp = da - db;
          } else {
            cmp = (a[col] ?? '').toString().localeCompare((b[col] ?? '').toString(), 'th');
          }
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
