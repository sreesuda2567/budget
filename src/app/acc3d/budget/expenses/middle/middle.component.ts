import { Component, OnInit,ElementRef, HostListener } from '@angular/core';
import { ApiPdoService } from '../../../../_services/api-pui.service';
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
defineLocale('th', thBeLocale);

@Component({
  selector: 'app-middle',
  templateUrl: './middle.component.html',
  styleUrls: ['./middle.component.scss']
})
export class MiddleComponent implements OnInit {
  url = "/acc3d/budget/expenses/middle.php";
  url1 = "/acc3d/budget/userpermission.php";
  dataAdd:any = {};
  datarstatus:any ;
  dataFac :any;
  dataYear :any;
  dataMiddle:any;
  loading:any;
  page = 1;
  count = 0;
  tableSize = 10;
  tableSizes = [10, 20, 30, 40, 50];
  searchTerm: any;
  rownum: any;
  sortColumn: string = '';
  sortDirection: 'asc' | 'desc' = 'asc';
  rowpbi:any;
  rowpbu:any;
  datalist:any ;
  constructor(
    private tokenStorage: TokenStorageService,
    private apiService: ApiPdoService,
    private toastr: ToastrService,
    private route: ActivatedRoute,
    private router: Router,
    private eRef: ElementRef,
    private formBuilder: FormBuilder,
    private localeService: BsLocaleService,
  ) { }

  ngOnInit(): void {
    this.fetchdata();
    this.dataAdd.citizen =this.tokenStorage.getUser().citizen; 
  }
  fetchdata(){

var varP = {
  "opt": "viewp",
  "citizen":this.tokenStorage.getUser().citizen
}
   //ดึงรายการคณะตามสิทธิ์
this.apiService.getdata(varP,this.url1)
.pipe(first())
.subscribe((data: any) => {
  //console.log(this.datarstatus);
  this.datarstatus = data;
  this.dataAdd.PRIVILEGE_RSTATUS = data[0].PRIVILEGE_RSTATUS;
   var varN = {
    "opt": "viewfac",
    "citizen":this.tokenStorage.getUser().citizen,
     "PRIVILEGERSTATUS":data[0].PRIVILEGE_RSTATUS
  }
  this.apiService
.getdata(varN,this.url1)
.pipe(first())
.subscribe((data: any) => {
  this.dataFac = data;
 // console.log(data[0].FACULTY_CODE);
  this.dataAdd.FACULTY_CODE = data[0].FACULTY_CODE;
  //รายการปี
var Table = {
  "opt": "viewyear"
}
this.apiService
.getdata(Table,this.url1)
.pipe(first())
.subscribe((datay: any) => {
  this.dataYear = datay;
  this.dataAdd.PLYEARBUDGET_CODE = datay[0].PLYEARBUDGET_CODE;  
  this.fetchdatalist() 
    //รายการงบกลาง
var Tablem = {
  "opt": "viewmiddle",
  "PLYEARBUDGET_CODE":datay[0].PLYEARBUDGET_CODE,
  "FACULTY_CODE":data[0].FACULTY_CODE
}
this.apiService
.getdata(Tablem,this.url1)
.pipe(first())
.subscribe((datam: any) => {
  if(datam.length>0){
  this.dataMiddle = datam;
  this.dataAdd.PLMIDDLEBUDGET_CODE = datam[0].PLMIDDLEBUDGET_CODE;  
  }
  });

  });

});
});

 
  
  } 
  // ฟังก์ขันสำหรับการดึงข้อมูลครุภัณฑ์
  fetchdatalist(){
     this.dataAdd.opt = "viewmiddle";
    this.apiService
    .getdata(this.dataAdd,this.url1)
    .pipe(first())
    .subscribe((datam: any) => {
      this.dataMiddle = datam;
      if (datam && datam.length > 0) {
        this.dataAdd.PLMIDDLEBUDGET_CODE = datam[0].PLMIDDLEBUDGET_CODE;
      }
    });
    this.dataAdd.opt = "readAll";
    this.page = 1;
    this.sortColumn = '';
    this.loading = true;
   this.apiService
     .getdata(this.dataAdd,this.url)
     .pipe(first())
     .subscribe((data: any) => {
       if (data && data.status == 1) {
         this.datalist = data.data || [];
         this.rownum = this.datalist.length > 0 ? 'true' : null;
         this.loading = null;
       } else {
         this.datalist = [];
         this.rownum = null;
         this.loading = null;
         this.toastr.warning("แจ้งเตือน:ไม่มีข้อมูล");
       }
     });
  }
 // ฟังก์ชันสำหรับการลบข้อมูล
 deleteData(id: any){
  Swal.fire({
    title: 'ต้องการลบข้อมูล?',
    icon: 'warning',
    showCancelButton: true,
    confirmButtonText: 'ตกลง',
    cancelButtonText: 'ยกเลิก',
  }).then((result) => {
    if (result.value) {
  
      this.apiService
      .delete(id,this.url)
      .pipe(first())
      .subscribe((data: any) => {
      if(data.status==1){
        Swal.fire('ลบข้อมูล!', 'ลบข้อมูลเรียบร้อยแล้ว', 'success');   
        this.fetchdatalist();
      }else{
       // console.log(data.status);
        Swal.fire('ยกเลิก', 'ไม่สามารถลบข้อมูลได้ เนื่องจากมีการใช้งาน', 'error');
      }
       }); 
    } else if (result.dismiss === Swal.DismissReason.cancel) {
      Swal.fire('ยกเลิก', 'ยกเลิกการลบข้อมูล', 'error');
    }
  });
} 
numberWithCommas(x:any) {
  var parts = x.toString().split(".");
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return parts.join(".");
} 
  // ฟังก์ขันสำหรับการนำข้อมูลมาแสดงเพื่อแก้ไข
  editdata(id: any){  
    this.apiService
    .getById(id,this.url)
    .pipe(first())
    .subscribe((data: any) => {
      this.dataAdd.PLMIDDLEBUDGET_CODE=data[0].PLMIDDLEBUDGET_CODE;
      this.dataAdd.PLTRBUDGET_CODE=data[0].PLTRBUDGET_CODE;
      this.dataAdd.PLMIDDLEBUDGET_BOOK=data[0].PLMIDDLEBUDGET_BOOK;
      this.dataAdd.PLMIDDLEBUDGET_NAME=data[0].PLMIDDLEBUDGET_NAME;
      this.dataAdd.PLMIDDLEBUDGET_NOTE=data[0].PLMIDDLEBUDGET_NOTE;
      this.dataAdd.PLMIDDLEBUDGET_MONEY= this.numberWithCommas(parseFloat(data[0].PLMIDDLEBUDGET_MONEY).toFixed(2)); 
      this.rowpbi='';
      this.rowpbu=1;
      //console.log(data[0].PLTRBUDGET_CODE);
    });
   }
   setshowbti(){
    this.dataAdd.PLMIDDLEBUDGET_CODE = '';
    this.dataAdd.PLTRBUDGET_CODE = '';
    this.dataAdd.PLMIDDLEBUDGET_BOOK = '';
    this.dataAdd.PLMIDDLEBUDGET_NAME = '';
    this.dataAdd.PLMIDDLEBUDGET_NOTE = '';
    this.dataAdd.PLMIDDLEBUDGET_MONEY = '';
  } 
    // ฟังก์ชัน โชว์ปุ่ม
showinput(){
  this.rowpbi=1;
  this.rowpbu='';
} 
  CheckNum(num: any){
    //console.log(num.keyCode); 
          if (num.keyCode < 46 || num.keyCode > 57){
        alert('กรุณากรอกข้อมูล ที่เป็นตัวเลข');
            num.returnValue = false;
            }
       }  
// ฟังก์ขันสำหรับการเพิ่มข้อมูล/และแก้ไขข้อมูล
insertdata(){  
  if(this.dataAdd.PLTRBUDGET_CODE =='' || this.dataAdd.PLMIDDLEBUDGET_BOOK =='' || this.dataAdd.PLMIDDLEBUDGET_NAME ==''  
  || this.dataAdd.PLMIDDLEBUDGET_MONEY < 0 ){
     if(this.dataAdd.PLTRBUDGET_CODE ==''){
      this.toastr.warning("แจ้งเตือน:กรุณาเลือกหมวดรายจ่ายย่อย");
     }
     if(this.dataAdd.PLMIDDLEBUDGET_BOOK ==''){
      this.toastr.warning("แจ้งเตือน:กรุณากรอกเลขที่หนังสือ");
     }
     if(this.dataAdd.PLMIDDLEBUDGET_NAME ==''){
      this.toastr.warning("แจ้งเตือน:กรุณากรอกชื่อเรื่อง");
     }
     if(this.dataAdd.PLMIDDLEBUDGET_MONEY < 0){
      this.toastr.warning("แจ้งเตือน:กรุณากรอกจำนวนเงิน");
     }
     
  }else{
    this.dataAdd.opt = "insert";
  //  this.searchTerm=this.dataAdd.FNCREDITOR_NAME;
    this.apiService
     .getupdate(this.dataAdd,this.url)
     .pipe(first())
     .subscribe((data: any) => {
       //console.log(data);       
     if (data.status == 1) {
       this.toastr.success("แจ้งเตือน::เพิ่มข้อมูลเรียบร้อยแล้ว ");
       this.fetchdatalist();
       document.getElementById("ModalClose")?.click();

     } else {
      this.toastr.warning("แจ้งเตือน:ไม่สามารถเพิ่มข้อมูลได้");

     }
     });
   }  
 }
 //แก้ไขข้อมูล
 updatedata(){ 
 // console.log(this.dataAdd);  
  if(this.dataAdd.PLTRBUDGET_CODE =='' || this.dataAdd.PLMIDDLEBUDGET_BOOK =='' || this.dataAdd.PLMIDDLEBUDGET_NAME ==''  
  || this.dataAdd.PLMIDDLEBUDGET_MONEY <0 ){
     if(this.dataAdd.PLTRBUDGET_CODE ==''){
      this.toastr.warning("แจ้งเตือน:กรุณาเลือกหมวดรายจ่ายย่อย");
     }
     if(this.dataAdd.PLMIDDLEBUDGET_BOOK ==''){
      this.toastr.warning("แจ้งเตือน:กรุณากรอกเลขที่หนังสือ");
     }
     if(this.dataAdd.PLMIDDLEBUDGET_NAME ==''){
      this.toastr.warning("แจ้งเตือน:กรุณากรอกชื่อเรื่อง");
     }
     if(this.dataAdd.PLMIDDLEBUDGET_MONEY <0){
      this.toastr.warning("แจ้งเตือน:กรุณากรอกจำนวนเงิน");
     }
    // console.log(this.dataAdd);   
  }else{
     this.dataAdd.opt = "update"; 
    this.apiService
     .getupdate(this.dataAdd,this.url)
     .pipe(first())
     .subscribe((data: any) => {      
     if (data.status == 1) {
       this.toastr.success("แจ้งเตือน:แก้ไขข้อมูลเรียบร้อยแล้ว");
       this.fetchdatalist();
      document.getElementById("ModalClose")?.click();
     } 
     });
   }
}
  // ฟังก์ชัน การแสดงข้อมูลตามต้องการ
onTableDataChange(event: any) {
  this.page = Number(event) || 1;
}

onTableSizeChange(size: any): void {
  const nextSize = size && size.target ? size.target.value : size;
  this.tableSize = Number(nextSize) || 10;
  this.page = 1;
}

private parseSortableDate(val: any): number | null {
  if (!val) {
    return null;
  }
  const str = String(val).trim();
  const slashParts = str.split('/');
  if (slashParts.length === 3) {
    const d = parseInt(slashParts[0], 10);
    const m = parseInt(slashParts[1], 10);
    const y = parseInt(slashParts[2], 10);
    if (!isNaN(d) && !isNaN(m) && !isNaN(y)) {
      return y * 10000 + m * 100 + d;
    }
  }
  const dashParts = str.split('-');
  if (dashParts.length === 3) {
    const y = parseInt(dashParts[0], 10);
    const m = parseInt(dashParts[1], 10);
    const d = parseInt(dashParts[2], 10);
    if (!isNaN(d) && !isNaN(m) && !isNaN(y)) {
      return y * 10000 + m * 100 + d;
    }
  }
  return null;
}

sortBy(column: string) {
  if (this.sortColumn === column) {
    this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
  } else {
    this.sortColumn = column;
    this.sortDirection = 'asc';
  }

  if (!Array.isArray(this.datalist) || this.datalist.length === 0) {
    return;
  }

  const numericCols = new Set(['PLMIDDLEBUDGET_MONEY', 'PLMIDDLEBUDGET_AMONEY']);
  const dir = this.sortDirection === 'asc' ? 1 : -1;

  this.datalist = [...this.datalist].sort((a: any, b: any) => {
    const valA = a?.[column];
    const valB = b?.[column];

    if (numericCols.has(column)) {
      const numA = parseFloat(valA) || 0;
      const numB = parseFloat(valB) || 0;
      return (numA - numB) * dir;
    }

    if (column === 'PLMIDDLEBUDGET_ADATE1') {
      const dA = this.parseSortableDate(valA);
      const dB = this.parseSortableDate(valB);
      if (dA !== null && dB !== null) {
        return (dA - dB) * dir;
      }
      if (dA === null && dB !== null) return 1 * dir;
      if (dA !== null && dB === null) return -1 * dir;
    }

    const strA = valA === null || valA === undefined ? '' : String(valA).trim();
    const strB = valB === null || valB === undefined ? '' : String(valB).trim();
    return strA.localeCompare(strB, 'th', { numeric: true, sensitivity: 'base' }) * dir;
  });

  this.page = 1;
}

getSortIcon(column: string): string {
  if (this.sortColumn !== column) {
    return 'fa-sort sort-icon-idle';
  }
  return this.sortDirection === 'asc' ? 'fa-sort-up sort-icon-active' : 'fa-sort-down sort-icon-active';
}

get filteredList(): any[] {
  if (!Array.isArray(this.datalist)) {
    return [];
  }
  const term = (this.searchTerm || '').toString().trim().toLowerCase();
  if (!term) {
    return this.datalist;
  }
  return this.datalist.filter(
    (item: any) =>
      item &&
      Object.values(item).some(
        (v: any) => v !== null && v !== undefined && String(v).toLowerCase().includes(term)
      )
  );
}

get filteredTotal(): number {
  return this.filteredList.length;
}

get displayStart(): number {
  if (this.filteredTotal === 0) {
    return 0;
  }
  return (this.page - 1) * Number(this.tableSize) + 1;
}

get displayEnd(): number {
  if (this.filteredTotal === 0) {
    return 0;
  }
  return Math.min(this.page * Number(this.tableSize), this.filteredTotal);
}

get selectedMiddleItem(): any {
  if (!Array.isArray(this.dataMiddle) || !this.dataAdd?.PLTRBUDGET_CODE) {
    return null;
  }
  return (
    this.dataMiddle.find(
      (m: any) => String(m.PLTRBUDGET_CODE) === String(this.dataAdd.PLTRBUDGET_CODE)
    ) || null
  );
}
}
