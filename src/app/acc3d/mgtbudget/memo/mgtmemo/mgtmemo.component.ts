import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { DomSanitizer, SafeResourceUrl, SafeUrl } from '@angular/platform-browser';
import { first } from 'rxjs/operators';
import { ToastrService } from 'ngx-toastr';
import Swal from 'sweetalert2';
import { ApiPdoService } from '../../../../_services/api-pui.service';
import { TokenStorageService } from '../../../../_services/token-storage.service';
import { defineLocale } from 'ngx-bootstrap/chronos';
import { thBeLocale } from 'ngx-bootstrap/locale';
import { BsLocaleService } from 'ngx-bootstrap/datepicker';
defineLocale('th-be', thBeLocale);
import {
  BudgetMemoData,
  BudgetMemoItem,
  MemoCategory,
  MemoMultiStyle,
  MemoType,
  fetchAndStampExternalReportBytes,
  generateBudgetMemoPdfBlob,
  mergePdfByteParts,
  resolveMemoItemWatermarks
} from '../../../../_helpers/budget-memo-pdf.util';
import {
  BudgetDiffCategory,
  ProjectDiffResponse,
  generateBudgetDiffPdfBlob
} from '../../../../_helpers/project-diff-pdf.util';

interface SelectableDiffTopic {
  label: string;
  checked: boolean;
  isCustom?: boolean;
}

@Component({
  selector: 'app-mgtmemo',
  templateUrl: './mgtmemo.component.html',
  styleUrls: ['./mgtmemo.component.scss']
})
export class MgtmemoComponent implements OnInit, OnDestroy {
  readonly memoApiUrl = '/acc3d/mgtbudget/memo/mgtmemo.php';
  readonly permApiUrl = '/acc3d/mgtbudget/userpermission.php';

  category: MemoCategory = 'project';
  memoType: MemoType = '1';

  citizenId: string = '';
  privilegeRstatus: string = '';
  dataFac: any[] = [];
  dataMyear: any[] = [];
  filterFacultyCode: string = '';
  filterYear: string = '';
  onlyMyItems: boolean = false;
  searchTerm: string = '';

  memos: any[] = [];
  loadingMemos: boolean = false;

  // Modal state
  isEditing: boolean = false;
  loadingEligible: boolean = false;
  savingMemo: boolean = false;
  eligibleItems: any[] = [];
  eligibleSearch: string = '';
  selectedItemCodes: Set<string> = new Set<string>();
  selectedItems: BudgetMemoItem[] = [];

  // Change diff topics keyed by ITEM_CODE
  itemDiffTopicsMap: { [itemCode: string]: SelectableDiffTopic[] } = {};
  itemDiffLoadingMap: { [itemCode: string]: boolean } = {};
  itemCustomTopicDraftMap: { [itemCode: string]: string } = {};

  // Ref books (MASSAGEBOX / viewannalreq)
  showRefBookPicker: boolean = false;
  loadingRefBooks: boolean = false;
  refBookSearch: string = '';
  refBooks: any[] = [];
  showRefAutocomplete: boolean = false;
  loadingRefAutocomplete: boolean = false;
  refAutocompleteItems: any[] = [];
  private refSearchTimer: any = null;
  private refBlurTimer: any = null;

  // Signers (viewCHIEFANNAL)
  chiefSigners: any[] = [];
  loadingChiefSigners: boolean = false;
  selectedForemanCode: string = '';

  // Form model
  form: BudgetMemoData = this.createEmptyForm();
  memoDateObj: Date | null = new Date();
  refBookDateObj: Date | null = null;

  // PDF preview panel
  previewPdfUrl: string = '';
  safePdfUrl: SafeResourceUrl | '' = '';
  safePdfOpenUrl: SafeUrl | '' = '';
  loadingPdf: boolean = false;
  loadingPdfMessage: string = 'กำลังสร้างไฟล์ PDF บันทึกข้อความ...';
  pdfIncludeAttachments: boolean = true;
  isPdfMaximized: boolean = false;
  private currentBlobUrl: string = '';
  private currentPreviewMemo: BudgetMemoData | null = null;
  private pdfRequestSeq: number = 0;

  constructor(
    private route: ActivatedRoute,
    private apiService: ApiPdoService,
    private tokenStorage: TokenStorageService,
    private toastr: ToastrService,
    private sanitizer: DomSanitizer,
    private localeService: BsLocaleService
  ) { }

  ngOnInit(): void {
    this.localeService.use('th-be');
    this.citizenId = this.tokenStorage.getUser()?.citizen || '';
    this.route.queryParams.subscribe((params) => {
      const cat = String(params['category'] || 'project').toLowerCase();
      this.category = (cat === 'asset' || cat === 'building') ? cat : 'project';
      const tp = String(params['type'] || '1');
      this.memoType = (tp === '2' || tp === '3') ? tp : '1';
      this.resetSelections();
      if (this.filterFacultyCode && this.filterYear) {
        this.fetchMemos();
      }
    });
    this.loadInitialFilters();
  }

  ngOnDestroy(): void {
    this.revokeBlobUrl();
    if (this.refSearchTimer) {
      clearTimeout(this.refSearchTimer);
    }
    if (this.refBlurTimer) {
      clearTimeout(this.refBlurTimer);
    }
  }

  get categoryLabel(): string {
    if (this.category === 'asset') return 'ครุภัณฑ์';
    if (this.category === 'building') return 'สิ่งก่อสร้าง';
    return 'โครงการ';
  }

  get categoryIcon(): string {
    if (this.category === 'asset') return 'fa-computer';
    if (this.category === 'building') return 'fa-building';
    return 'fa-diagram-project';
  }

  get typeLabel(): string {
    if (this.memoType === '2') return 'เปลี่ยนแปลง';
    if (this.memoType === '3') return 'ยกเลิก';
    return 'อนุมัติเพิ่มระหว่างปี';
  }

  get canViewFacultyAll(): boolean {
    return ['A', '1', '2'].includes(String(this.privilegeRstatus || '').trim());
  }

  get typeBadgeClass(): string {
    if (this.memoType === '2') return 'bg-warning bg-opacity-10 text-warning border border-warning-subtle';
    if (this.memoType === '3') return 'bg-danger bg-opacity-10 text-danger border border-danger-subtle';
    return 'bg-success bg-opacity-10 text-success border border-success-subtle';
  }

  get filteredMemos(): any[] {
    const kw = (this.searchTerm || '').trim().toLowerCase();
    if (!kw) return this.memos;
    return this.memos.filter((m) => {
      const inHeader =
        String(m.MEMO_DOCNO || '').toLowerCase().includes(kw) ||
        String(m.MEMO_SUBJECT || '').toLowerCase().includes(kw) ||
        String(m.REF_BOOK_NO || '').toLowerCase().includes(kw) ||
        String(m.CREATOR_NAME || '').toLowerCase().includes(kw);
      if (inHeader) return true;
      return Array.isArray(m.items) && m.items.some((it: any) =>
        String(it.ITEM_NAME || '').toLowerCase().includes(kw)
      );
    });
  }

  get filteredEligibleItems(): any[] {
    const kw = (this.eligibleSearch || '').trim().toLowerCase();
    if (!kw) return this.eligibleItems;
    return this.eligibleItems.filter((it) =>
      String(it.ITEM_NAME || '').toLowerCase().includes(kw) ||
      String(it.PLINCOME_NAME || '').toLowerCase().includes(kw) ||
      String(it.PLGPRODUCT_NAME || '').toLowerCase().includes(kw)
    );
  }

  get selectedTotalMoney(): number {
    return this.selectedItems.reduce((sum, it) => sum + Number(it.ITEM_MONEY || 0), 0);
  }

  get uniqueIncomesSummary(): string {
    const vals = Array.from(new Set(this.selectedItems.map((i) => (i.PLINCOME_NAME || '').trim()).filter(Boolean)));
    return vals.join(', ') || '-';
  }

  get uniqueProductsSummary(): string {
    const vals = Array.from(new Set(this.selectedItems.map((i) => (i.PLGPRODUCT_NAME || '').trim()).filter(Boolean)));
    return vals.join(', ') || '-';
  }

  private get todayIso(): string {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  private createEmptyForm(): BudgetMemoData {
    return {
      MEMO_CODE: '',
      FACULTY_CODE: this.filterFacultyCode || '',
      PLYEARBUDGET_CODE: this.filterYear || '',
      MEMO_CATEGORY: this.category,
      MEMO_TYPE: this.memoType,
      MEMO_ORG: '',
      MEMO_PHONE: '',
      MEMO_DOCNO: 'อว ',
      MEMO_DATE: this.todayIso,
      MEMO_SUBJECT: '',
      MEMO_TO: 'อธิการบดีมหาวิทยาลัยเทคโนโลยีราชมงคลศรีวิชัย',
      REF_MASSAGE_ID: '',
      REF_BOOK_NO: '',
      REF_BOOK_DATE: '',
      REF_BOOK_SUBJECT: '',
      REF_BOOK_LINK: '',
      REF_ALLOC_KIND: '0',
      MEMO_REASON: '',
      MEMO_MULTI_STYLE: 'table',
      MEMO_SIGN_NAME: '',
      MEMO_SIGN_POS: 'หัวหน้าหน่วยงาน',
      TOTAL_MONEY: 0,
      items: []
    };
  }

  private resetSelections(): void {
    this.selectedItemCodes.clear();
    this.selectedItems = [];
    this.itemDiffTopicsMap = {};
    this.itemDiffLoadingMap = {};
    this.itemCustomTopicDraftMap = {};
    this.eligibleSearch = '';
    this.showRefBookPicker = false;
    this.showRefAutocomplete = false;
    this.refAutocompleteItems = [];
  }

  private loadInitialFilters(): void {
    this.apiService.getdata({ opt: 'viewp', citizen: this.citizenId }, this.permApiUrl)
      .pipe(first())
      .subscribe((permData: any) => {
        this.privilegeRstatus = permData?.[0]?.PRIVILEGE_RSTATUS || '3';
        this.apiService.getdata({
          opt: 'viewfac',
          citizen: this.citizenId,
          PRIVILEGERSTATUS: this.privilegeRstatus
        }, this.permApiUrl)
          .pipe(first())
          .subscribe((facData: any) => {
            this.dataFac = Array.isArray(facData) ? facData : [];
            if (this.dataFac.length > 0) {
              this.filterFacultyCode = this.dataFac[0].FACULTY_CODE;
            }
            if (this.filterYear) {
              this.fetchMemos();
            }
          });
      });

    this.apiService.getdata({ opt: 'viewmyear' }, this.permApiUrl)
      .pipe(first())
      .subscribe((yearData: any) => {
        this.dataMyear = Array.isArray(yearData) ? yearData : [];
        if (this.dataMyear.length > 0) {
          this.filterYear = String(this.dataMyear[0].PLYEARBUDGET_CODE);
        }
        if (this.filterFacultyCode) {
          this.fetchMemos();
        }
      });
  }

  fetchMemos(): void {
    if (!this.filterFacultyCode) return;
    this.loadingMemos = true;
    this.apiService.getdata({
      opt: 'readMemos',
      FACULTY_CODE: this.filterFacultyCode,
      PLYEARBUDGET_CODE: this.filterYear,
      MEMO_CATEGORY: this.category,
      MEMO_TYPE: this.memoType,
      CITIZEN_ID: this.citizenId,
      PRIVILEGE_RSTATUS: this.privilegeRstatus,
      ONLY_MINE: this.onlyMyItems
    }, this.memoApiUrl)
      .pipe(first())
      .subscribe({
        next: (res: any) => {
          this.memos = Array.isArray(res?.data) ? res.data : [];
          this.loadingMemos = false;
        },
        error: () => {
          this.memos = [];
          this.loadingMemos = false;
          this.toastr.error('ไม่สามารถโหลดรายการบันทึกข้อความได้');
        }
      });
  }

  openCreateModal(): void {
    this.isEditing = false;
    this.resetSelections();
    this.selectedForemanCode = '';
    this.form = this.createEmptyForm();
    this.memoDateObj = this.parseIsoToDate(this.form.MEMO_DATE) || new Date();
    this.refBookDateObj = null;
    this.fetchFacultyDefaults();
    this.fetchChiefSigners(true);
    this.fetchEligibleItems('');
    if (this.memoType === '2' || this.memoType === '3') {
      this.refBookSearch = '';
      this.fetchRefBooks();
    }
  }

  openEditModal(memo: any): void {
    this.isEditing = true;
    this.resetSelections();
    this.form = {
      MEMO_CODE: memo.MEMO_CODE || '',
      FACULTY_CODE: memo.FACULTY_CODE || this.filterFacultyCode,
      PLYEARBUDGET_CODE: memo.PLYEARBUDGET_CODE || this.filterYear,
      MEMO_CATEGORY: this.category,
      MEMO_TYPE: this.memoType,
      MEMO_ORG: memo.MEMO_ORG || '',
      MEMO_PHONE: memo.MEMO_PHONE || '',
      MEMO_DOCNO: memo.MEMO_DOCNO || '',
      MEMO_DATE: memo.MEMO_DATE || this.todayIso,
      MEMO_SUBJECT: memo.MEMO_SUBJECT || '',
      MEMO_TO: memo.MEMO_TO || 'อธิการบดีมหาวิทยาลัยเทคโนโลยีราชมงคลศรีวิชัย',
      REF_MASSAGE_ID: memo.REF_MASSAGE_ID || '',
      REF_BOOK_NO: memo.REF_BOOK_NO || '',
      REF_BOOK_DATE: memo.REF_BOOK_DATE || '',
      REF_BOOK_SUBJECT: memo.REF_BOOK_SUBJECT || '',
      REF_BOOK_LINK: memo.REF_BOOK_LINK || '',
      REF_ALLOC_KIND: memo.REF_ALLOC_KIND || '0',
      MEMO_REASON: memo.MEMO_REASON || '',
      MEMO_MULTI_STYLE: (memo.MEMO_MULTI_STYLE === 'list' ? 'list' : 'table') as MemoMultiStyle,
      MEMO_SIGN_NAME: memo.MEMO_SIGN_NAME || '',
      MEMO_SIGN_POS: memo.MEMO_SIGN_POS || 'หัวหน้าหน่วยงาน',
      TOTAL_MONEY: Number(memo.TOTAL_MONEY || 0),
      items: []
    };
    this.memoDateObj = this.parseIsoToDate(this.form.MEMO_DATE);
    this.refBookDateObj = this.parseIsoToDate(this.form.REF_BOOK_DATE);

    const existingItems: BudgetMemoItem[] = Array.isArray(memo.items) ? memo.items : [];
    existingItems.forEach((it) => {
      this.selectedItemCodes.add(it.ITEM_CODE);
      this.selectedItems.push({ ...it, CHANGE_TOPICS: Array.isArray(it.CHANGE_TOPICS) ? [...it.CHANGE_TOPICS] : [] });
      if (this.memoType === '2') {
        const savedTopics = Array.isArray(it.CHANGE_TOPICS) ? it.CHANGE_TOPICS : [];
        this.itemDiffTopicsMap[it.ITEM_CODE] = savedTopics.map((lbl) => ({ label: lbl, checked: true, isCustom: true }));
        this.fetchItemDiffTopics(it.ITEM_CODE, savedTopics);
      }
    });

    this.fetchEligibleItems(this.form.MEMO_CODE || '');
    this.fetchChiefSigners(false);
    if (this.memoType === '2' || this.memoType === '3') {
      this.refBookSearch = '';
      this.fetchRefBooks();
    }
  }

  private fetchFacultyDefaults(): void {
    this.apiService.getdata({
      opt: 'readFacultyDefaults',
      FACULTY_CODE: this.filterFacultyCode
    }, this.memoApiUrl)
      .pipe(first())
      .subscribe((res: any) => {
        if (res?.status === 1) {
          this.form.MEMO_ORG = res.MEMO_ORG || '';
          this.form.MEMO_PHONE = res.MEMO_PHONE || '';
          this.form.MEMO_DOCNO = res.MEMO_DOCNO || 'อว ';
          if (!this.form.MEMO_SIGN_NAME) {
            this.form.MEMO_SIGN_NAME = res.MEMO_SIGN_NAME || '';
          }
          if (!this.form.MEMO_SIGN_POS || this.form.MEMO_SIGN_POS === 'หัวหน้าหน่วยงาน') {
            this.form.MEMO_SIGN_POS = res.MEMO_SIGN_POS || 'หัวหน้าหน่วยงาน';
          }
        }
      });
  }

  private fetchChiefSigners(autoFillIfEmpty: boolean): void {
    if (!this.filterFacultyCode) return;
    this.loadingChiefSigners = true;
    this.apiService.getdata({
      opt: 'viewCHIEFANNAL',
      FACULTY_CODE: this.filterFacultyCode
    }, this.permApiUrl)
      .pipe(first())
      .subscribe({
        next: (res: any) => {
          this.chiefSigners = Array.isArray(res) ? res : [];
          this.loadingChiefSigners = false;
          if (autoFillIfEmpty && this.chiefSigners.length > 0) {
            const first = this.chiefSigners[0];
            this.selectedForemanCode = String(first.FOREMAN_CODE || '');
            this.applyChiefSigner(first);
          } else if (!autoFillIfEmpty && this.chiefSigners.length > 0) {
            const matched = this.chiefSigners.find((c) =>
              (c.SIGN_NAME || '').trim() === (this.form.MEMO_SIGN_NAME || '').trim() &&
              (c.SIGN_POS || '').trim() === (this.form.MEMO_SIGN_POS || '').trim()
            );
            this.selectedForemanCode = matched ? String(matched.FOREMAN_CODE || '') : '';
          }
        },
        error: () => {
          this.chiefSigners = [];
          this.loadingChiefSigners = false;
        }
      });
  }

  onSelectChiefSigner(): void {
    const found = this.chiefSigners.find((c) => String(c.FOREMAN_CODE || '') === String(this.selectedForemanCode || ''));
    if (found) {
      this.applyChiefSigner(found);
    }
  }

  private applyChiefSigner(signer: any): void {
    let signName = String(signer.SIGN_NAME || '').trim();
    let signPos = String(signer.SIGN_POS || '').trim();
    if (!signName || !signPos) {
      const full = String(signer.CHIEF_NAME2 || '').trim();
      const m = full.match(/^(.*?)\(([^()]+)\)\s*$/);
      if (m) {
        if (!signPos) signPos = m[1].trim();
        if (!signName) signName = m[2].trim();
      } else if (!signPos) {
        signPos = full;
      }
    }
    this.form.MEMO_SIGN_NAME = signName;
    this.form.MEMO_SIGN_POS = signPos || 'หัวหน้าหน่วยงาน';
  }

  private fetchEligibleItems(excludeMemoCode: string): void {
    this.loadingEligible = true;
    this.apiService.getdata({
      opt: 'readEligibleItems',
      FACULTY_CODE: this.filterFacultyCode,
      PLYEARBUDGET_CODE: this.filterYear,
      MEMO_CATEGORY: this.category,
      MEMO_TYPE: this.memoType,
      CITIZEN_ID: this.citizenId,
      PRIVILEGE_RSTATUS: this.privilegeRstatus,
      ONLY_MINE: this.onlyMyItems,
      EXCLUDE_MEMO_CODE: excludeMemoCode
    }, this.memoApiUrl)
      .pipe(first())
      .subscribe({
        next: (res: any) => {
          this.eligibleItems = Array.isArray(res?.data) ? res.data : [];
          this.loadingEligible = false;
        },
        error: () => {
          this.eligibleItems = [];
          this.loadingEligible = false;
          this.toastr.error('ไม่สามารถโหลดรายการที่นำส่งแล้วได้');
        }
      });
  }

  isItemSelected(itemCode: string): boolean {
    return this.selectedItemCodes.has(itemCode);
  }

  isItemLocked(item: any): boolean {
    return !!(item?.USED_MEMO_CODE && item.USED_MEMO_CODE !== this.form.MEMO_CODE);
  }

  toggleItem(item: any): void {
    if (this.isItemLocked(item)) return;
    const code = String(item.ITEM_CODE || '');
    if (!code) return;

    if (this.selectedItemCodes.has(code)) {
      this.selectedItemCodes.delete(code);
      this.selectedItems = this.selectedItems.filter((it) => it.ITEM_CODE !== code);
    } else {
      this.selectedItemCodes.add(code);
      this.selectedItems.push({
        ITEM_CODE: code,
        ITEM_NAME: item.ITEM_NAME || '',
        PLINCOME_CODE: item.PLINCOME_CODE || '',
        PLINCOME_NAME: item.PLINCOME_NAME || '',
        PLGPRODUCT_CODE: item.PLGPRODUCT_CODE || '',
        PLGPRODUCT_NAME: item.PLGPRODUCT_NAME || '',
        CRPART_TNAME: item.CRPART_TNAME || '',
        PLYEARBUDGET_CODE: item.PLYEARBUDGET_CODE || this.filterYear,
        ORIG_TYPE: item.ORIG_TYPE || '0',
        CHANGE_NUM: Number(item.CHANGE_NUM || 0),
        ITEM_MONEY: Number(item.ITEM_MONEY || 0),
        CHANGE_TOPICS: [],
        ITEM_REASON: item.CANCEL_REASON || '',
        PARENT_CODE: item.PARENT_CODE || '',
        PARENT_TYPE: item.PARENT_TYPE || '',
        REPORT_URL: item.REPORT_URL || '',
        ORIG_REPORT_URL: item.ORIG_REPORT_URL || ''
      });

      // Auto-detect แจ้งจัดสรร (0) vs อนุมัติ (1) on first selection
      if ((this.memoType === '2' || this.memoType === '3') && this.selectedItems.length === 1) {
        this.form.REF_ALLOC_KIND = (item.ORIG_TYPE === '1') ? '1' : '0';
      }

      // Auto-populate cancel reason if empty
      if (this.memoType === '3' && !this.form.MEMO_REASON.trim() && item.CANCEL_REASON) {
        this.form.MEMO_REASON = item.CANCEL_REASON;
      }

      // Auto-load changed topics for type 2
      if (this.memoType === '2') {
        this.fetchItemDiffTopics(code);
      }
    }

    if (!this.form.MEMO_SUBJECT.trim() || this.selectedItems.length > 0) {
      this.autoGenerateSubject(false);
    }
  }

  autoGenerateSubject(force: boolean = true): void {
    if (!force && this.form.MEMO_SUBJECT.trim()) return;
    if (this.selectedItems.length === 0) return;

    const first = this.selectedItems[0];
    const isSingle = this.selectedItems.length === 1;
    const summary = isSingle
      ? first.ITEM_NAME
      : `${this.categoryLabel} จำนวน ${this.selectedItems.length} รายการ`;

    if (this.memoType === '1') {
      this.form.MEMO_SUBJECT = `ขออนุมัติ${summary} (เพิ่มเติม)`;
    } else if (this.memoType === '2') {
      this.form.MEMO_SUBJECT = `ขออนุมัติเปลี่ยนแปลงรายละเอียด${summary}`;
    } else {
      this.form.MEMO_SUBJECT = `ขออนุมัติยกเลิก${summary}`;
    }
  }

  private fetchItemDiffTopics(itemCode: string, preselectedLabels: string[] = []): void {
    let diffUrl = '/acc3d/mgtbudget/budget/project_diff.php';
    const payload: any = { opt: 'readdiff', source: 'request' };
    if (this.category === 'asset') {
      diffUrl = '/acc3d/mgtbudget/budget/asset_diff.php';
      payload.PRASSET_CODE = itemCode;
    } else if (this.category === 'building') {
      diffUrl = '/acc3d/mgtbudget/budget/building_diff.php';
      payload.PRBUILDING_CODE = itemCode;
    } else {
      payload.PRPLPROJECT_CODE = itemCode;
    }

    this.itemDiffLoadingMap[itemCode] = true;
    this.apiService.getdata(payload, diffUrl)
      .pipe(first())
      .subscribe({
        next: (res: any) => {
          this.itemDiffLoadingMap[itemCode] = false;
          const apiChanges: any[] = Array.isArray(res?.changes) ? res.changes : [];
          const hasPre = preselectedLabels.length > 0;
          const preSet = new Set(preselectedLabels.map((s) => s.trim()));

          const list: SelectableDiffTopic[] = apiChanges.map((ch) => {
            const lbl = String(ch.label || '').trim();
            return {
              label: lbl,
              checked: hasPre ? preSet.has(lbl) : true
            };
          });

          // Retain any saved custom topics not in API diff
          preselectedLabels.forEach((lbl) => {
            const clean = lbl.trim();
            if (clean && !list.some((x) => x.label === clean)) {
              list.push({ label: clean, checked: true, isCustom: true });
            }
          });

          this.itemDiffTopicsMap[itemCode] = list;
        },
        error: () => {
          this.itemDiffLoadingMap[itemCode] = false;
          if (!this.itemDiffTopicsMap[itemCode]) {
            this.itemDiffTopicsMap[itemCode] = [];
          }
        }
      });
  }

  addCustomTopic(itemCode: string): void {
    const draft = (this.itemCustomTopicDraftMap[itemCode] || '').trim();
    if (!draft) return;
    if (!this.itemDiffTopicsMap[itemCode]) {
      this.itemDiffTopicsMap[itemCode] = [];
    }
    this.itemDiffTopicsMap[itemCode].push({ label: draft, checked: true, isCustom: true });
    this.itemCustomTopicDraftMap[itemCode] = '';
  }

  removeTopic(itemCode: string, idx: number): void {
    if (!this.itemDiffTopicsMap[itemCode]) return;
    this.itemDiffTopicsMap[itemCode].splice(idx, 1);
  }

  fetchRefBooks(): void {
    this.loadingRefBooks = true;
    this.apiService.getdata({
      opt: 'viewannalreq',
      FACULTY_CODE: this.filterFacultyCode,
      PLYEARBUDGET_CODE: this.filterYear,
      search: this.refBookSearch || ''
    }, this.permApiUrl)
      .pipe(first())
      .subscribe({
        next: (res: any) => {
          this.refBooks = Array.isArray(res) ? res : (Array.isArray(res?.data) ? res.data : []);
          this.loadingRefBooks = false;
        },
        error: () => {
          this.refBooks = [];
          this.loadingRefBooks = false;
        }
      });
  }

  onRefBookNoFocus(): void {
    if (this.refBlurTimer) {
      clearTimeout(this.refBlurTimer);
      this.refBlurTimer = null;
    }
    this.showRefAutocomplete = true;
    this.fetchRefAutocomplete(this.form.REF_BOOK_NO || '');
  }

  onRefBookNoBlur(): void {
    if (this.refBlurTimer) {
      clearTimeout(this.refBlurTimer);
    }
    this.refBlurTimer = setTimeout(() => {
      this.showRefAutocomplete = false;
    }, 180);
  }

  onRefBookNoInput(val: string): void {
    this.showRefAutocomplete = true;
    if (this.refSearchTimer) {
      clearTimeout(this.refSearchTimer);
    }
    this.refSearchTimer = setTimeout(() => {
      this.fetchRefAutocomplete(val || '');
    }, 250);
  }

  private fetchRefAutocomplete(keyword: string): void {
    if (!this.filterFacultyCode) return;
    this.loadingRefAutocomplete = true;
    this.apiService.getdata({
      opt: 'viewannalreq',
      FACULTY_CODE: this.filterFacultyCode,
      PLYEARBUDGET_CODE: this.filterYear,
      search: (keyword || '').trim()
    }, this.permApiUrl)
      .pipe(first())
      .subscribe({
        next: (res: any) => {
          this.refAutocompleteItems = Array.isArray(res) ? res : (Array.isArray(res?.data) ? res.data : []);
          this.loadingRefAutocomplete = false;
        },
        error: () => {
          this.refAutocompleteItems = [];
          this.loadingRefAutocomplete = false;
        }
      });
  }

  selectRefBook(book: any): void {
    const rawDate = String(book.MASSAGE_EDOCDATE || book.MASSAGE_DATE || '').trim();
    const ymd = rawDate.length >= 10 ? rawDate.slice(0, 10) : '';
    this.form.REF_MASSAGE_ID = book.MASSAGE_ID || '';
    this.form.REF_BOOK_NO = book.MASSAGE_NO || '';
    this.form.REF_BOOK_DATE = ymd;
    this.refBookDateObj = this.parseIsoToDate(ymd);
    this.form.REF_BOOK_SUBJECT = book.MASSAGE_NAME || '';
    this.form.REF_BOOK_LINK = book.MASSAGE_LINK || '';
    this.showRefBookPicker = false;
    this.showRefAutocomplete = false;
    this.toastr.success('ดึงข้อมูลหนังสืออ้างอิงเรียบร้อยแล้ว');
  }

  private buildPayloadMemo(): BudgetMemoData {
    const preparedItems: BudgetMemoItem[] = this.selectedItems.map((it) => {
      const topics = this.memoType === '2'
        ? (this.itemDiffTopicsMap[it.ITEM_CODE] || [])
            .filter((t) => t.checked && t.label.trim() !== '')
            .map((t) => t.label.trim())
        : [];
      return {
        ...it,
        CHANGE_TOPICS: topics
      };
    });

    const total = preparedItems.reduce((sum, it) => sum + Number(it.ITEM_MONEY || 0), 0);
    return {
      ...this.form,
      FACULTY_CODE: this.filterFacultyCode,
      PLYEARBUDGET_CODE: this.filterYear,
      MEMO_CATEGORY: this.category,
      MEMO_TYPE: this.memoType,
      TOTAL_MONEY: total,
      items: preparedItems
    };
  }

  saveMemo(): void {
    if (this.selectedItems.length === 0) {
      this.toastr.warning(`กรุณาเลือก${this.categoryLabel}อย่างน้อย 1 รายการ`);
      return;
    }
    if (!this.form.MEMO_SUBJECT.trim()) {
      this.autoGenerateSubject(true);
    }

    const payloadMemo = this.buildPayloadMemo();
    this.savingMemo = true;
    this.apiService.getdata({
      opt: 'saveMemo',
      CITIZEN_ID: this.citizenId,
      memo: payloadMemo,
      items: payloadMemo.items
    }, this.memoApiUrl)
      .pipe(first())
      .subscribe({
        next: (res: any) => {
          this.savingMemo = false;
          if (res?.status === 1) {
            this.form.MEMO_CODE = res.MEMO_CODE;
            this.toastr.success('บันทึกข้อความเรียบร้อยแล้ว');
            document.getElementById('MemoModalClose')?.click();
            this.fetchMemos();
          } else {
            this.toastr.warning(res?.message || 'ไม่สามารถบันทึกข้อมูลได้');
          }
        },
        error: () => {
          this.savingMemo = false;
          this.toastr.error('เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์');
        }
      });
  }

  deleteMemo(memo: any): void {
    Swal.fire({
      title: 'ยืนยันการลบบันทึกข้อความ?',
      text: memo.MEMO_SUBJECT || memo.MEMO_DOCNO || memo.MEMO_CODE,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#dc2626',
      cancelButtonColor: '#64748b',
      confirmButtonText: 'ลบข้อมูล',
      cancelButtonText: 'ยกเลิก'
    }).then((result) => {
      if (!result.isConfirmed) return;
      this.apiService.getdata({
        opt: 'deleteMemo',
        MEMO_CODE: memo.MEMO_CODE,
        CITIZEN_ID: this.citizenId,
        PRIVILEGE_RSTATUS: this.privilegeRstatus
      }, this.memoApiUrl)
        .pipe(first())
        .subscribe({
          next: (res: any) => {
            if (res?.status === 1) {
              this.toastr.success('ลบบันทึกข้อความเรียบร้อยแล้ว');
              this.fetchMemos();
            } else {
              this.toastr.warning(res?.message || 'ไม่สามารถลบบันทึกข้อความได้');
            }
          },
          error: () => {
            this.toastr.error('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้');
          }
        });
    });
  }

  async previewFromForm(): Promise<void> {
    if (this.selectedItems.length === 0) {
      this.toastr.warning(`กรุณาเลือก${this.categoryLabel}อย่างน้อย 1 รายการก่อนพรีวิว PDF`);
      return;
    }
    await this.openPdfPreview(this.buildPayloadMemo(), true);
  }

  async previewSavedMemo(memo: any): Promise<void> {
    const data: BudgetMemoData = {
      ...memo,
      MEMO_CATEGORY: (memo.MEMO_CATEGORY || this.category) as MemoCategory,
      MEMO_TYPE: String(memo.MEMO_TYPE || this.memoType) as MemoType,
      MEMO_MULTI_STYLE: (memo.MEMO_MULTI_STYLE === 'list' ? 'list' : 'table') as MemoMultiStyle,
      items: Array.isArray(memo.items) ? memo.items : []
    };
    await this.openPdfPreview(data, true);
  }

  switchPdfMode(includeAttachments: boolean): void {
    if (!this.currentPreviewMemo || this.loadingPdf || this.pdfIncludeAttachments === includeAttachments) {
      return;
    }
    this.openPdfPreview(this.currentPreviewMemo, includeAttachments);
  }

  private fetchDiffDataForItem(itemCode: string, category: MemoCategory): Promise<ProjectDiffResponse | null> {
    let diffUrl = '/acc3d/mgtbudget/budget/project_diff.php';
    const payload: any = { opt: 'readdiff', source: 'request' };
    if (category === 'asset') {
      diffUrl = '/acc3d/mgtbudget/budget/asset_diff.php';
      payload.PRASSET_CODE = itemCode;
    } else if (category === 'building') {
      diffUrl = '/acc3d/mgtbudget/budget/building_diff.php';
      payload.PRBUILDING_CODE = itemCode;
    } else {
      payload.PRPLPROJECT_CODE = itemCode;
    }

    return new Promise((resolve) => {
      this.apiService.getdata(payload, diffUrl)
        .pipe(first())
        .subscribe({
          next: (res: any) => {
            if (res && res.status == 1) {
              resolve(res as ProjectDiffResponse);
            } else {
              resolve(null);
            }
          },
          error: () => resolve(null)
        });
    });
  }

  private async openPdfPreview(memo: BudgetMemoData, includeAttachments: boolean = true): Promise<void> {
    const reqId = ++this.pdfRequestSeq;
    this.currentPreviewMemo = memo;
    this.pdfIncludeAttachments = includeAttachments;
    this.loadingPdf = true;
    this.loadingPdfMessage = 'กำลังสร้างบันทึกข้อความ...';
    this.previewPdfUrl = 'memo-pdf';
    this.safePdfUrl = '';
    this.safePdfOpenUrl = '';
    this.revokeBlobUrl();

    try {
      const memoBlob = await generateBudgetMemoPdfBlob(memo);
      if (reqId !== this.pdfRequestSeq) {
        return;
      }

      const parts: Uint8Array[] = [new Uint8Array(await memoBlob.arrayBuffer())];
      const failedReports: string[] = [];

      if (includeAttachments && Array.isArray(memo.items) && memo.items.length > 0) {
        const totalItems = memo.items.length;
        for (let idx = 0; idx < totalItems; idx++) {
          if (reqId !== this.pdfRequestSeq) {
            return;
          }
          const item = memo.items[idx];
          const suffix = totalItems > 1 ? ` (${idx + 1}/${totalItems})` : '';
          const itemTag = item.ITEM_NAME ? item.ITEM_NAME.slice(0, 40) : item.ITEM_CODE;
          const { origWatermark, currentWatermark } = resolveMemoItemWatermarks(
            item,
            memo.MEMO_CATEGORY,
            memo.MEMO_TYPE
          );

          if (memo.MEMO_TYPE === '2') {
            // 1. รายงานเปรียบเทียบ (เดิม - ใหม่)
            this.loadingPdfMessage = `กำลังสร้างรายงานเปรียบเทียบ${suffix}...`;
            try {
              const diffRes = await this.fetchDiffDataForItem(item.ITEM_CODE, memo.MEMO_CATEGORY);
              if (reqId !== this.pdfRequestSeq) return;
              if (diffRes) {
                const diffBlob = await generateBudgetDiffPdfBlob(diffRes, memo.MEMO_CATEGORY as BudgetDiffCategory);
                parts.push(new Uint8Array(await diffBlob.arrayBuffer()));
              } else {
                failedReports.push(`รายงานเปรียบเทียบ (${itemTag})`);
              }
            } catch {
              failedReports.push(`รายงานเปรียบเทียบ (${itemTag})`);
            }

            // 2. รายงานจัดสรรเดิม
            if (item.ORIG_REPORT_URL) {
              this.loadingPdfMessage = `กำลังดึงรายงานจัดสรรเดิม${suffix}...`;
              try {
                const origBytes = await fetchAndStampExternalReportBytes(item.ORIG_REPORT_URL, origWatermark);
                if (reqId !== this.pdfRequestSeq) return;
                parts.push(origBytes);
              } catch {
                failedReports.push(`รายงานจัดสรรเดิม (${itemTag})`);
              }
            }

            // 3. รายงานเปลี่ยนแปลง (ฉบับใหม่)
            if (item.REPORT_URL) {
              this.loadingPdfMessage = `กำลังดึงรายงานเปลี่ยนแปลง${suffix}...`;
              try {
                const curBytes = await fetchAndStampExternalReportBytes(item.REPORT_URL, currentWatermark);
                if (reqId !== this.pdfRequestSeq) return;
                parts.push(curBytes);
              } catch {
                failedReports.push(`รายงานเปลี่ยนแปลง (${itemTag})`);
              }
            }
          } else if (memo.MEMO_TYPE === '1') {
            if (item.REPORT_URL) {
              this.loadingPdfMessage = `กำลังดึงรายงานแนบ${suffix}...`;
              try {
                const curBytes = await fetchAndStampExternalReportBytes(item.REPORT_URL, currentWatermark);
                if (reqId !== this.pdfRequestSeq) return;
                parts.push(curBytes);
              } catch {
                failedReports.push(`รายงานแนบ (${itemTag})`);
              }
            }
          } else {
            // MEMO_TYPE === '3' (ยกเลิก)
            if (item.ORIG_REPORT_URL) {
              this.loadingPdfMessage = `กำลังดึงรายงานจัดสรรเดิม${suffix}...`;
              try {
                const origBytes = await fetchAndStampExternalReportBytes(item.ORIG_REPORT_URL, origWatermark);
                if (reqId !== this.pdfRequestSeq) return;
                parts.push(origBytes);
              } catch {
                failedReports.push(`รายงานจัดสรรเดิม (${itemTag})`);
              }
            }
            if (item.REPORT_URL) {
              this.loadingPdfMessage = `กำลังดึงรายงานขอยกเลิก${suffix}...`;
              try {
                const curBytes = await fetchAndStampExternalReportBytes(item.REPORT_URL, currentWatermark);
                if (reqId !== this.pdfRequestSeq) return;
                parts.push(curBytes);
              } catch {
                failedReports.push(`รายงานขอยกเลิก (${itemTag})`);
              }
            }
          }
        }
      }

      if (reqId !== this.pdfRequestSeq) {
        return;
      }

      let finalBlob: Blob = memoBlob;
      if (parts.length > 1) {
        this.loadingPdfMessage = 'กำลังรวมไฟล์ PDF...';
        finalBlob = await mergePdfByteParts(parts);
      }

      if (reqId !== this.pdfRequestSeq) {
        return;
      }

      const blobUrl = URL.createObjectURL(finalBlob);
      this.currentBlobUrl = blobUrl;
      this.safePdfUrl = this.sanitizer.bypassSecurityTrustResourceUrl(blobUrl + '#navpanes=0');
      this.safePdfOpenUrl = this.sanitizer.bypassSecurityTrustUrl(blobUrl);

      if (failedReports.length > 0) {
        this.toastr.warning(
          `ไม่สามารถดึงเอกสารบางรายการมารวมได้: ${failedReports.join(', ')}`,
          'แจ้งเตือน',
          { timeOut: 7000 }
        );
      }
    } catch (err: any) {
      if (reqId !== this.pdfRequestSeq) {
        return;
      }
      this.previewPdfUrl = '';
      this.toastr.error(err?.message || 'ไม่สามารถสร้างไฟล์ PDF บันทึกข้อความได้');
    } finally {
      if (reqId === this.pdfRequestSeq) {
        this.loadingPdf = false;
      }
    }
  }

  closePdfPreview(): void {
    this.pdfRequestSeq++;
    this.currentPreviewMemo = null;
    this.previewPdfUrl = '';
    this.safePdfUrl = '';
    this.safePdfOpenUrl = '';
    this.isPdfMaximized = false;
    this.revokeBlobUrl();
  }

  toggleMaximizePdf(): void {
    this.isPdfMaximized = !this.isPdfMaximized;
  }

  printPdf(): void {
    const iframe = document.getElementById('memoPdfIframe') as HTMLIFrameElement | null;
    if (iframe?.contentWindow) {
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
    }
  }

  private revokeBlobUrl(): void {
    if (this.currentBlobUrl) {
      URL.revokeObjectURL(this.currentBlobUrl);
      this.currentBlobUrl = '';
    }
  }

  onMemoDateChange(d: Date | null): void {
    this.form.MEMO_DATE = this.formatDateToIso(d);
  }

  onRefBookDateChange(d: Date | null): void {
    this.form.REF_BOOK_DATE = this.formatDateToIso(d);
  }

  private parseIsoToDate(ymd?: string): Date | null {
    const raw = String(ymd || '').trim();
    if (!raw || raw.length < 10) return null;
    const parts = raw.slice(0, 10).split('-');
    if (parts.length !== 3) return null;
    let y = parseInt(parts[0], 10);
    const m = parseInt(parts[1], 10);
    const day = parseInt(parts[2], 10);
    if (!y || !m || !day) return null;
    if (y > 2400) y -= 543;
    return new Date(y, m - 1, day);
  }

  private formatDateToIso(d: Date | string | null | undefined): string {
    if (!d) return '';
    if (d instanceof Date && !isNaN(d.getTime())) {
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${y}-${m}-${day}`;
    }
    return String(d).slice(0, 10);
  }

  formatThaiDateShort(ymd?: string): string {
    const s = String(ymd || '').trim();
    if (!s || s.length < 10) return '-';
    const parts = s.slice(0, 10).split('-');
    if (parts.length !== 3) return s;
    const y = parseInt(parts[0], 10);
    const by = y < 2400 ? y + 543 : y;
    return `${parts[2]}/${parts[1]}/${by}`;
  }
}
