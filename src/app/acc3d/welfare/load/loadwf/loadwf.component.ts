import { Component, OnInit, ElementRef, HostListener, ChangeDetectorRef  } from '@angular/core';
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
defineLocale('th', thBeLocale);
import Swal from 'sweetalert2';
import { PDFDocument } from 'pdf-lib';
import { ModalController } from '@ionic/angular';
import { PdfAnnotatorModalComponent } from 'src/app/shared/pdf-annotator/public-api';
@Component({
  selector: 'app-loadwf',
  templateUrl: './loadwf.component.html',
  styleUrls: ['./loadwf.component.scss']
})
export class LoadwfComponent implements OnInit {
 datalist: any;
  loading: any;
  rownum: any;
  file: any;
  dataFac: any;
  dataYear: any;
  datarstatus: any;
  dataName: any;
  url = "/acc3d/welfare/load/load3wf.php";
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
        this.dataAdd.UFACULTY_CODE = data[0].FACULTY_CODE;
        this.dataAdd.UCAMPUS_CODE = data[0].CAMPUS_CODE;
        var varN1 = {
          "opt": "viewnamereport",
          "citizen": this.tokenStorage.getUser().citizen,
          "FACULTY_CODE": data[0].FACULTY_CODE
        }
        this.apiService
          .getdata(varN1, this.url1)
          .pipe(first())
          .subscribe((data: any) => {
            this.dataName = data;
            this.dataAdd.CITIZEN_IDD1 = data[0].CITIZEN_ID;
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
  fetchdatareportnamea() {
    this.dataName = null;
    var varN1 = {
      "opt": "viewnamereport",
      "citizen": this.tokenStorage.getUser().citizen,
      "FACULTY_CODE": this.dataAdd.FACULTY_CODE
    }
    this.apiService
      .getdata(varN1, this.url1)
      .pipe(first())
      .subscribe((data: any) => {
        this.dataName = data;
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
          // Count pages for PDFs
          if (this.datalist && this.datalist.length > 0) {
            this.datalist.forEach((p: any) => {
              if (p.load3d) this.countPdfPages(p.load3d, p, 'load3d_pages');
              if (p.load3df) this.countPdfPages(p.load3df, p, 'load3df_pages');
            });
          }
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
          // Count pages for PDFs
          if (this.datalistapp && this.datalistapp.length > 0) {
            this.datalistapp.forEach((p: any) => {
              if (p.load3d) this.countPdfPages(p.load3d, p, 'load3d_pages');
              if (p.load3df) this.countPdfPages(p.load3df, p, 'load3df_pages');
              if (p.load3dl) this.countPdfPages(p.load3dl, p, 'load3dl_pages');
            });
          }
        } else {
          this.rownum1 = null;
          this.datalistapp = Array.isArray(data?.data) ? data.data : [];
          this.toastr.warning("แจ้งเตือน:ไม่มีข้อมูล");
        }
        this.updateFilteredList();
      });
  }
  async sendfile(id: any, link: any, link3: any) {
    this.dataAdd.FNANNALSMAP_CODE = id;
    //  this.editdata(id);
    this.dataAdd.link2 = link;
    this.dataAdd.link3 = link3;
    Swal.fire({
      title: 'ต้องการรวมไฟล์ส่งเบิกจ่าย',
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

          // 5. อัปโหลดไฟล์ที่รวมแล้ว (ใช้ code 32 แบบเดียวกับการแนบไฟล์)
          this.Uploadfiles.uploadcontract(mergedFile, this.dataAdd.FACULTY_CODE, this.dataAdd.PLYEARBUDGET_CODE, id, user.citizen, '32')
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
    this.dataAdd.CITIZEN_IDD1 = '';
    this.dataAdd.DEPARTMENT_CODE = '';
    this.dataAdd.CHIEF_CODE = '';
  }
  // ฟังก์ขันสำหรับการนำข้อมูลมาแสดงเพื่อแก้ไข
  editdata(id: any, link: any) {
    this.setshowbti();
    this.onChangeedoc();
    this.onChangechief();
    this.fetchdatareportnamea();
    this.dataAdd.FNANNALSMAP_CODE = id;
    this.dataAdd.EBOOKREQ_LINK = link;
    this.rowpbi = true;
    this.rowpbu = '';
  }
  // ฟังก์ขันสำหรับการนำข้อมูลมาแสดงเพื่อแก้ไข
  editdatapp(id: any, link: any, ciz: any) {
    this.setshowbti();
    this.onChangeedoc();
    this.onChangechief();
    this.fetchdatareportnamea();
    this.dataAdd.FNANNALSMAP_CODE = id;
    this.dataAdd.EBOOKREQ_LINK = link;
    this.dataAdd.CITIZEN_IDD1 = ciz;
    this.rowpbi = '';
    this.rowpbu = 1;
  }
  onChangepdf(event: any) {
    this.file = event.target.files[0];
  }

  // ฟังก์ขันสำหรับการเพิ่มข้อมูล
  insertdata() {
    if (this.dataAdd.EBOOKREQ_FILE == '' || this.dataAdd.CHIEF_CODE == '' || this.dataAdd.DEPARTMENT_CODE == '') {
      if (this.dataAdd.EBOOKREQ_FILE == '') {
        this.toastr.warning("แจ้งเตือน:กรุณาแนบไฟล์");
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
            this.Uploadfiles.uploadcontract(this.file, this.dataAdd.FACULTY_CODE, this.dataAdd.PLYEARBUDGET_CODE, this.dataAdd.FNANNALSMAP_CODE, this.dataAdd.citizen, '32')
              .subscribe((event: any) => {
                // 
                if (event.type == 4) {
                  this.fetchdatalist();
                }
              }
              );

            this.dataAdd.opt = "sendemail";
            this.apiService
              .getupdate(this.dataAdd, this.url)
              .pipe(first())
              .subscribe((data: any) => {
                //console.log(data.status);       
                if (data.status == 1) {
                  // this.toastr.success("แจ้งเตือน:ส่งอีเรียบร้อยแล้ว");
                }
              });
            this.fetchdatalist();
            this.toastr.success("แจ้งเตือน:เพิ่มข้อมูลเรียบร้อยแล้ว");
            document.getElementById("ModalClose")?.click();
          } else {
            this.toastr.warning("แจ้งเตือน:ไม่สามารถเพิ่มข้อมูลได้");
          }
        });


    }
  }
  // ฟังก์ขันสำหรับการเพิ่มข้อมูล
  insertdataload() {
    if (this.dataAdd.CITIZEN_IDD1 == '') {
      if (this.dataAdd.CITIZEN_IDD1 == '') {
        this.toastr.warning("แจ้งเตือน:กรุณาเลือกผู้รับผิดชอบโหลด KTB");
      }


    } else {
      this.dataAdd.opt = "insertload";
      this.apiService
        .getupdate(this.dataAdd, this.url)
        .pipe(first())
        .subscribe((data: any) => {
          //console.log(data.status);   uploadbook    
          if (data.status == 1) {
            this.Uploadfiles.uploadcontract(this.file, this.dataAdd.FACULTY_CODE, this.dataAdd.PLYEARBUDGET_CODE, this.dataAdd.FNANNALSMAP_CODE, this.dataAdd.citizen, '32')
              .subscribe((event: any) => {
                // 
                if (event.type == 4) {
                  this.fetchdatalist();
                }
              }
              );

            this.dataAdd.opt = "sendemail";
            this.apiService
              .getupdate(this.dataAdd, this.url)
              .pipe(first())
              .subscribe((data: any) => {
                //console.log(data.status);       
                if (data.status == 1) {
                  // this.toastr.success("แจ้งเตือน:ส่งอีเรียบร้อยแล้ว");
                }
              });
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
          this.Uploadfiles.uploadcontract(this.file, this.dataAdd.FACULTY_CODE, this.dataAdd.PLYEARBUDGET_CODE, this.dataAdd.FNANNALSMAP_CODE, this.dataAdd.citizen, '32')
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
  }
  closePdfPreview() {
    this.previewPdfUrl = '';
    this.safePdfUrl = '';
  }
  async openPdfAnnotator(p: any) {
    //console.log(p.EBOOKREQ_LINK);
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
