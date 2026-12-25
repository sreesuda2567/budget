import { Component, OnInit, OnDestroy, ElementRef, HostListener, ViewChild } from '@angular/core';
import { ApiPdoService } from '../../../../_services/api-pui.service';
import { TokenStorageService } from '../../../../_services/token-storage.service';
import { DomSanitizer, SafeResourceUrl, SafeUrl } from '@angular/platform-browser';
import { PDFDocument } from 'pdf-lib';
import { resolveAllocationWatermark, stampReportPages } from '../../../../_helpers/pdf-stamp.util';
import { generateProjectDiffPdfBlob, ProjectDiffResponse } from '../../../../_helpers/project-diff-pdf.util';
import { first, map, startWith } from 'rxjs/operators';
import { ToastrService } from 'ngx-toastr';
import { Router, ActivatedRoute, ParamMap } from '@angular/router';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import Swal from 'sweetalert2';


@Component({
  selector: 'app-mgtsignproject',
  templateUrl: './mgtsignproject.component.html',
  styleUrls: ['./mgtsignproject.component.scss']
})
export class MgtsignprojectComponent implements OnInit, OnDestroy {
  dataFac: any;
  dataIncome: any;
  dataCrpart: any;
  dataYear: any;
  datarstatus: any;
  rownum: any;
  datalist: any;
  searchTerm: string = '';
  sortColumn: string = '';
  sortDirection: 'asc' | 'desc' = 'asc';
  filteredList: any[] = [];
  loading: any;
  loadingapp: any;
  datalistapp: any;
  clickshow: any;
  datastatus: any
  dataAdd: any = { check: [], PRASSET_CODEA: [], PRASSET_MONEY: [] };
  get totalAmount(): number {
    if (!this.datalistapp) return 0;
    return this.datalistapp.reduce((sum: number, item: any, index: number) => {
      if (this.dataAdd.check[index]) {
        const amountStr = this.dataAdd.PRASSET_MONEY[index] ? this.dataAdd.PRASSET_MONEY[index].toString().replace(/,/g, '') : '0';
        return sum + (Number(amountStr) || 0);
      }
      return sum;
    }, 0);
  }
  url = "/acc3d/mgtbudget/submit/signproject.php";
  url1 = "/acc3d/mgtbudget/userpermission.php";
  diffUrl = "/acc3d/mgtbudget/budget/project_diff.php";
  previewPdfUrl: string = '';
  safePdfUrl: SafeResourceUrl | undefined;
  safePdfOpenUrl: SafeUrl = '';
  currentBlobUrl: string = '';
  loadingPdf: boolean = false;
  private pdfRequestSeq: number = 0;
 constructor(
     private tokenStorage: TokenStorageService,
     private apiService: ApiPdoService,
     private toastr: ToastrService,
     private route: ActivatedRoute,
     private router: Router,
     private eRef: ElementRef,
     private formBuilder: FormBuilder,
     private sanitizer: DomSanitizer
   ) { }
 
   ngOnInit(): void {
     document.getElementById("ModalClose")?.click();
     this.datastatus='';
     this.dataAdd.CITIZEN_ID = this.tokenStorage.getUser().citizen;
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
         this.datarstatus =  data[0].PRIVILEGE_RSTATUS;
         this.dataAdd.PRIVILEGE_RSTATUS = data[0].PRIVILEGE_RSTATUS;
        // this.datastatus = this.dataAdd.PRIVILEGE_RSTATUS
         // console.log(this.dataAdd.PRIVILEGE_RSTATUS);
         var varN = {
           "opt": "viewfac",
           "citizen": this.tokenStorage.getUser().citizen,
           "PRIVILEGERSTATUS": data[0].PRIVILEGE_RSTATUS
         }
         this.apiService
           .getdata(varN, this.url1)
           .pipe(first())
           .subscribe((datafac: any) => {
             this.dataFac = datafac;
             // console.log(data[0].FACULTY_CODE);
             this.dataAdd.FACULTY_CODE = datafac[0].FACULTY_CODE;
           //  this.datastatus = this.dataAdd.PRIVILEGE_RSTATUS
             this.fetchdatalistapp();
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
         this.dataAdd.PRYEARASSET_CODE = '';//data[0].PLYEARBUDGET_CODE;   
         //this.fetchdatalistapp();
       });
     //สถานะ
     var Tabletar = {
       "opt": "viewstatusfac"
     }
     this.apiService
       .getdata(Tabletar, this.url1)
       .pipe(first())
       .subscribe((data: any) => {
         this.datastatus = data;
         this.dataAdd.PRSTATUS_CODE = data[0].PRSTATUS_CODE;
       });
 
   }
   //  ฟังก์ขันสำหรับการดึงข้อมูลสิ่งก่อสร้าง
   fetchdatalistapp() {
     this.dataAdd.opt = "readAllapp";
 
     this.loadingapp = true;
     this.datalistapp = [];
     this.filteredList = [];
     this.sortColumn = '';
     this.sortDirection = 'asc';
     this.dataAdd.check = [];
     this.dataAdd.PRASSET_CODEA = [];
     this.dataAdd.PRASSET_MONEY = [];
     this.dataAdd.checkall = false;
     // console.log(1);
     this.apiService
       .getdata(this.dataAdd, this.url)
       .pipe(first())
       .subscribe((data: any) => {
         if (data.status == 1) {
           this.datalistapp = data.data || [];
           this.loadingapp = null;
           this.rownum = true;
           for (let i = 0; i < this.datalistapp.length; i++) {
             this.datalistapp[i]._origIndex = i;
             this.dataAdd.PRASSET_CODEA[i] = this.datalistapp[i].PRPLPROJECT_CODE;
             this.dataAdd.PRASSET_MONEY[i] = this.datalistapp[i].PRPLPROJECT_MONEY;
             this.dataAdd.check[i] = false;
           }
           this.updateFilteredList();
         } else {
           this.datalistapp = [];
           this.filteredList = [];
           this.loadingapp = null;
           this.rownum = null;
           this.toastr.warning("แจ้งเตือน:ไม่มีข้อมูล");
         }
       });
   }
   showapp(code: any, name: any) {
     this.clickshow = true;
     this.dataAdd.PRASSET_CODE = code;
     this.dataAdd.htmlStringd = name;
     this.dataAdd.PRASSETFAC_NOTE = '';
   }
   insertappfac() {
     this.dataAdd.opt = "approvefac";
     this.apiService
       .getupdate(this.dataAdd, this.url)
       .pipe(first())
       .subscribe((data: any) => {
         //console.log(data.status);       
         if (data.status == 1) {
           this.clickshow = null;
           this.fetchdatalistapp();
           //this.fetchdatalist();
           this.toastr.success("แจ้งเตือน:อนุมัติข้อมูลเรียบร้อยแล้ว");
         }
       });
   }
   numberWithCommas(x: any) {
     var parts = x.toString().split(".");
     parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
     return parts.join(".");
   }
   insertdataapp() {
    this.dataAdd.opt = "deliver";
    
    let num = 0;
    let count = 0;
    if (this.datalistapp) {
      for (let i = 0; i < this.datalistapp.length; i++) {
        if (this.dataAdd.check[i]) {
          count++;
          const amountStr = this.dataAdd.PRASSET_MONEY[i] ? this.dataAdd.PRASSET_MONEY[i].toString().replace(/,/g, '') : '0';
          num += Number(amountStr) || 0;
        }
      }
    }

    if (count == 0) {
      this.toastr.warning("แจ้งเตือน:ยังไม่ได้เลือกข้อมูลนำส่ง");
    } else {
      Swal.fire({
        title: 'ต้องการลงนามรายการโครงการ ทั้งหมด ' + count + ' รายการ จำนวนเงิน ' + this.numberWithCommas(num.toFixed(2)) + ' บาท',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'ตกลง',
        cancelButtonText: 'ยกเลิก',
       }).then((result) => {
         if (result.value) {
           this.apiService
             .getupdate(this.dataAdd, this.url)
             .pipe(first())
             .subscribe((data: any) => {
               //console.log(data.status);       
               if (data.status == 1) {
                 this.fetchdatalistapp();
                 this.toastr.success("แจ้งเตือน:ลงนามโครงการเรียบร้อยแล้ว");
               }else{
                 this.toastr.warning("แจ้งเตือน:ไม่สามารถลงนามโครงการได้");
               }
             });
         }
       });
     }
   }
   checkall() {
     const checked = !!this.dataAdd.checkall;
     for (const row of this.filteredList) {
       if (row && row._origIndex !== undefined) {
         this.dataAdd.check[row._origIndex] = checked;
       }
     }
   }

   syncCheckAll() {
     if (!this.filteredList.length) {
       this.dataAdd.checkall = false;
       return;
     }
     this.dataAdd.checkall = this.filteredList.every(
       (row: any) => row && row._origIndex !== undefined && !!this.dataAdd.check[row._origIndex]
     );
   }

   onSearchChange() {
     this.updateFilteredList();
   }

   clearSearch() {
     this.searchTerm = '';
     this.updateFilteredList();
   }

   sortBy(column: string) {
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

   updateFilteredList() {
     const source = Array.isArray(this.datalistapp) ? this.datalistapp : [];
     const term = (this.searchTerm || '').toString().trim().toLowerCase();

     let list = source;
     if (term) {
       list = source.filter((item: any) =>
         Object.entries(item || {}).some(([key, val]) =>
           key !== '_origIndex' && val !== null && val !== undefined && String(val).toLowerCase().includes(term)
         )
       );
     }

     if (this.sortColumn) {
       const col = this.sortColumn;
       const dir = this.sortDirection === 'asc' ? 1 : -1;
       const numericCols = ['PRPLPROJECT_MONEY', 'PLYEARBUDGET_CODE'];
       list = [...list].sort((a: any, b: any) => {
         const valA = a?.[col] ?? '';
         const valB = b?.[col] ?? '';
         if (numericCols.includes(col)) {
           const numA = parseFloat(String(valA).replace(/,/g, '')) || 0;
           const numB = parseFloat(String(valB).replace(/,/g, '')) || 0;
           return (numA - numB) * dir;
         }
         return String(valA).localeCompare(String(valB), 'th', { numeric: true }) * dir;
       });
     }

     this.filteredList = list;
     this.syncCheckAll();
   }
       returnedit(id: any, name: any) {
         
         this.dataAdd.opt = "returnedit";
         this.dataAdd.htmlStringd = name;
         this.dataAdd.id = id;
         Swal.fire({
           
           title: 'ต้องการส่งคืนข้อมูล?'+name,
           icon: 'warning',
           showCancelButton: true,
           confirmButtonText: 'ตกลง',
           cancelButtonText: 'ยกเลิก',
         }).then((result) => {
           if (result.value) {
             this.loading = true;  
             this.apiService
               .getdata(this.dataAdd, this.url)
               .pipe(first())
               .subscribe((data: any) => {
                 if (data.status == 1) {
                   this.loading = null;  
                   Swal.fire('ส่งคืนข้อมูล!', 'ส่งคืนข้อมูลเรียบร้อยแล้ว', 'success');
                   this.fetchdatalistapp();
                 }
               });
           } else if (result.dismiss === Swal.DismissReason.cancel) {
             Swal.fire('ยกเลิก', 'ยกเลิกการส่งคืนข้อมูล', 'error');
           }
         });
       }
   ngOnDestroy(): void {
     if (this.currentBlobUrl) {
       URL.revokeObjectURL(this.currentBlobUrl);
       this.currentBlobUrl = '';
     }
   }

   async previewPdf(url: string, item?: any) {
     if (!url) {
       Swal.fire('แจ้งเตือน', 'ไม่พบลิงก์ไฟล์ PDF (ข้อมูล p.link ไม่มีค่าส่งมา)', 'warning');
       console.log('ข้อมูล datalistapp: ', this.datalistapp);
       return;
     }
     const cleanUrl = String(url).trim();
     const watermarkText = resolveAllocationWatermark(item, 'project');
     const reqId = ++this.pdfRequestSeq;

     if (this.currentBlobUrl) {
       URL.revokeObjectURL(this.currentBlobUrl);
       this.currentBlobUrl = '';
     }

     this.previewPdfUrl = cleanUrl;
     this.safePdfUrl = undefined;
     this.safePdfOpenUrl = this.sanitizer.bypassSecurityTrustUrl(cleanUrl);
     this.loadingPdf = true;

     try {
       const res = await fetch(cleanUrl);
       if (!res.ok) {
         throw new Error(`HTTP ${res.status}`);
       }
       const pdfBytes = await res.arrayBuffer();
       if (reqId !== this.pdfRequestSeq) {
         return;
       }

       const pdfDoc = await PDFDocument.load(pdfBytes, { ignoreEncryption: true });
       await stampReportPages(pdfDoc, pdfDoc.getPages(), { qrUrl: cleanUrl, watermarkText });

       const stampedBytes = await pdfDoc.save();
       if (reqId !== this.pdfRequestSeq) {
         return;
       }

       const blob = new Blob([stampedBytes as any], { type: 'application/pdf' });
       const blobUrl = URL.createObjectURL(blob);
       this.currentBlobUrl = blobUrl;
       this.safePdfUrl = this.sanitizer.bypassSecurityTrustResourceUrl(blobUrl + '#navpanes=0');
       this.safePdfOpenUrl = this.sanitizer.bypassSecurityTrustUrl(blobUrl);
     } catch (err) {
       console.warn('ไม่สามารถฝังลายน้ำ/QR Code ใน PDF ได้ กำลังแสดงไฟล์ต้นฉบับ:', err);
       if (reqId !== this.pdfRequestSeq) {
         return;
       }
       this.safePdfUrl = this.sanitizer.bypassSecurityTrustResourceUrl(cleanUrl + '#navpanes=0');
       this.safePdfOpenUrl = this.sanitizer.bypassSecurityTrustUrl(cleanUrl);
     } finally {
       if (reqId === this.pdfRequestSeq) {
         this.loadingPdf = false;
       }
     }
   }

   closePdfPreview() {
     this.pdfRequestSeq++;
     if (this.currentBlobUrl) {
       URL.revokeObjectURL(this.currentBlobUrl);
       this.currentBlobUrl = '';
     }
     this.previewPdfUrl = '';
     this.safePdfUrl = undefined;
     this.safePdfOpenUrl = '';
     this.loadingPdf = false;
   }

   previewDiffPdf(item: any, source: 'request' | 'app' = 'request') {
     const code = item?.PRPLPROJECT_CODE;
     if (!code) {
       Swal.fire('แจ้งเตือน', 'ไม่พบรหัสโครงการสำหรับเปรียบเทียบ', 'warning');
       return;
     }
     const reqId = ++this.pdfRequestSeq;
     if (this.currentBlobUrl) {
       URL.revokeObjectURL(this.currentBlobUrl);
       this.currentBlobUrl = '';
     }
     this.previewPdfUrl = 'diff://' + code;
     this.safePdfUrl = undefined;
     this.safePdfOpenUrl = '';
     this.loadingPdf = true;

     this.apiService
       .getdata({ opt: 'readdiff', PRPLPROJECT_CODE: code, source }, this.diffUrl)
       .pipe(first())
       .subscribe(
         async (res: any) => {
           if (reqId !== this.pdfRequestSeq) {
             return;
           }
           if (!res || res.status != 1) {
             this.closePdfPreview();
             Swal.fire('แจ้งเตือน', res?.message || 'ไม่พบข้อมูลเปรียบเทียบการเปลี่ยนแปลง', 'warning');
             return;
           }
           try {
             const blob = await generateProjectDiffPdfBlob(res as ProjectDiffResponse);
             if (reqId !== this.pdfRequestSeq) {
               return;
             }
             const blobUrl = URL.createObjectURL(blob);
             this.currentBlobUrl = blobUrl;
             this.safePdfUrl = this.sanitizer.bypassSecurityTrustResourceUrl(blobUrl + '#navpanes=0');
             this.safePdfOpenUrl = this.sanitizer.bypassSecurityTrustUrl(blobUrl);
           } catch (err) {
             console.error('สร้างรายงานเปรียบเทียบ PDF ไม่สำเร็จ:', err);
             if (reqId === this.pdfRequestSeq) {
               this.closePdfPreview();
               Swal.fire('ผิดพลาด', 'ไม่สามารถสร้างไฟล์ PDF เปรียบเทียบได้', 'error');
             }
           } finally {
             if (reqId === this.pdfRequestSeq) {
               this.loadingPdf = false;
             }
           }
         },
         () => {
           if (reqId === this.pdfRequestSeq) {
             this.closePdfPreview();
             Swal.fire('ผิดพลาด', 'ไม่สามารถโหลดข้อมูลเปรียบเทียบจากเซิร์ฟเวอร์ได้', 'error');
           }
         }
       );
   }

}
