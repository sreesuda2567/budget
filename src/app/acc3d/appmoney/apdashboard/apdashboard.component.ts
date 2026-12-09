import { Component, OnInit, OnDestroy, ViewChild, ElementRef } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ApiPdoService } from '../../../_services/api-pui.service';
import { TokenStorageService } from '../../../_services/token-storage.service';
import { first, catchError } from 'rxjs/operators';
import { forkJoin, of } from 'rxjs';
import { Chart, registerables } from 'chart.js';
import DataLabelsPlugin from 'chartjs-plugin-datalabels';
import * as XLSX from 'xlsx';

Chart.register(...registerables, DataLabelsPlugin);

@Component({
  selector: 'app-apdashboard',
  templateUrl: './apdashboard.component.html',
  styleUrls: ['./apdashboard.component.scss']
})
export class ApdashboardComponent implements OnInit, OnDestroy {
  @ViewChild('monthlyChartCanvas') monthlyChartCanvas!: ElementRef<HTMLCanvasElement>;
  @ViewChild('typeChartCanvas') typeChartCanvas!: ElementRef<HTMLCanvasElement>;
  @ViewChild('workflowChartCanvas') workflowChartCanvas!: ElementRef<HTMLCanvasElement>;
  @ViewChild('campusChartCanvas') campusChartCanvas!: ElementRef<HTMLCanvasElement>;
  @ViewChild('detailSection') detailSection!: ElementRef<HTMLElement>;

  url = '/acc3d/appmoney/dashboard/apdashboard.php';

  loading = false;
  privilege = '';
  roleName = '';
  scope: 'ALL' | 'CAMPUS' | 'FACULTY' = 'FACULTY';
  noPermission = false;
  permissionMessage = '';

  activeTab: 'faculty' | 'loans' | 'pending' = 'faculty';
  facultySearch = '';
  loanSearch = '';
  pendingSearch = '';
  onlyOverdue = false;
  stageFilter = '';

  sortField: 'total_money' | 'total_cnt' | 'outstanding_money' | 'overdue_cnt' = 'total_money';
  sortAsc = false;

  filters: {
    PLYEARBUDGET_CODE: string;
    CAMPUS_CODE: string;
    FACULTY_CODE: string;
    groupType: 'all' | 'advance' | 'other';
  } = {
    PLYEARBUDGET_CODE: '',
    CAMPUS_CODE: '',
    FACULTY_CODE: '',
    groupType: 'all'
  };

  dataYears: any[] = [];
  dataCampuses: any[] = [];
  dataFaculties: any[] = [];

  kpi: any = {
    year: '',
    total_cnt: 0,
    total_money: 0,
    paid_cnt: 0,
    paid_money: 0,
    paid_pct: 0,
    ktb_cnt: 0,
    pending_cnt: 0,
    pending_money: 0,
    returned_cnt: 0,
    loan_total_cnt: 0,
    loan_total_money: 0,
    loan_cleared_cnt: 0,
    loan_clearance_pct: 0,
    loan_outstanding_cnt: 0,
    loan_outstanding_money: 0,
    loan_overdue_cnt: 0,
    loan_overdue_money: 0
  };

  byType: any[] = [];
  workflowStages: any[] = [];
  monthly: any[] = [];
  byCampus: any[] = [];
  byFaculty: any[] = [];
  reportSummary: any = {
    total_reports: 0,
    advance_reports: 0,
    other_reports: 0,
    approved_reports: 0
  };
  receiptSummary: any[] = [];
  mapSendSummary: any = { total: 0, byStatus: [] };

  overdueLoans: any[] = [];
  pendingItems: any[] = [];
  mapSendItems: any[] = [];

  private charts: { [key: string]: Chart<any> | null } = {
    monthly: null,
    type: null,
    workflow: null,
    campus: null
  };

  constructor(
    private tokenStorage: TokenStorageService,
    private apiService: ApiPdoService,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  private get currentCitizen(): string {
    return String(this.tokenStorage.getUser()?.citizen || '').trim();
  }

  ngOnInit(): void {
    this.initMasterData();
  }

  ngOnDestroy(): void {
    this.destroyAllCharts();
  }

  private destroyAllCharts(): void {
    Object.keys(this.charts).forEach((k) => {
      if (this.charts[k]) {
        this.charts[k]!.destroy();
        this.charts[k] = null;
      }
    });
  }

  get filteredFacultiesDropdown(): any[] {
    if (!this.filters.CAMPUS_CODE) {
      return this.dataFaculties;
    }
    return this.dataFaculties.filter(
      (f) => String(f.CAMPUS_CODE || '').trim() === String(this.filters.CAMPUS_CODE).trim()
    );
  }

  get filteredFacultyRows(): any[] {
    const q = this.facultySearch.trim().toLowerCase();
    let list = !q
      ? [...this.byFaculty]
      : this.byFaculty.filter(
          (r) =>
            String(r.FACULTY_TNAME || '').toLowerCase().includes(q) ||
            String(r.FACULTY_CODE || '').toLowerCase().includes(q)
        );

    const field = this.sortField;
    list.sort((a, b) => {
      const va = Number(a[field] || 0);
      const vb = Number(b[field] || 0);
      return this.sortAsc ? va - vb : vb - va;
    });
    return list;
  }

  get filteredLoans(): any[] {
    const q = this.loanSearch.trim().toLowerCase();
    return this.overdueLoans.filter((r) => {
      if (this.onlyOverdue && Number(r.IS_OVERDUE) !== 1) {
        return false;
      }
      if (!q) {
        return true;
      }
      return (
        String(r.FNANNALS_NUMBER || '').toLowerCase().includes(q) ||
        String(r.BORROWER_NAME || '').toLowerCase().includes(q) ||
        String(r.FACULTY_TNAME || '').toLowerCase().includes(q) ||
        String(r.TYPE_NAME || '').toLowerCase().includes(q)
      );
    });
  }

  get filteredPendingItems(): any[] {
    const q = this.pendingSearch.trim().toLowerCase();
    return this.pendingItems.filter((r) => {
      if (this.stageFilter && r.STAGE_KEY !== this.stageFilter) {
        return false;
      }
      if (!q) {
        return true;
      }
      return (
        String(r.FNANNALSMAP_CODE || '').toLowerCase().includes(q) ||
        String(r.FNANNALS_NUMBER || '').toLowerCase().includes(q) ||
        String(r.FNANNALSMAP_DEKA || '').toLowerCase().includes(q) ||
        String(r.SUBJECT_TITLE || '').toLowerCase().includes(q) ||
        String(r.BORROWER_NAME || '').toLowerCase().includes(q) ||
        String(r.FACULTY_TNAME || '').toLowerCase().includes(q) ||
        String(r.STAGE_LABEL || '').toLowerCase().includes(q)
      );
    });
  }

  initMasterData(): void {
    this.loading = true;
    this.noPermission = false;
    this.apiService
      .getdata({ opt: 'init', citizen: this.currentCitizen }, this.url)
      .pipe(
        first(),
        catchError((err) => {
          if (err?.status === 403 || err?.status === 401) {
            this.noPermission = true;
            this.permissionMessage =
              err?.error?.message || 'คุณไม่มีสิทธิ์เข้าใช้งานแดชบอร์ดระบบขออนุมัติเงิน (M31)';
          }
          return of(null);
        })
      )
      .subscribe((res: any) => {
        if (!res || res.status !== 1) {
          if (res?.code === 'FORBIDDEN') {
            this.noPermission = true;
            this.permissionMessage = res.message || 'คุณไม่มีสิทธิ์เข้าใช้งานแดชบอร์ดระบบขออนุมัติเงิน (M31)';
          }
          this.loading = false;
          return;
        }
        this.privilege = res.privilege || '';
        this.roleName = res.roleName || '';
        this.scope = res.scope || 'FACULTY';
        if (this.privilege === '7') {
          this.filters.groupType = 'advance';
        }
        this.dataYears = res.years || [];
        this.dataCampuses = res.campuses || [];
        this.dataFaculties = res.faculties || [];

        if (this.dataYears.length > 0) {
          this.filters.PLYEARBUDGET_CODE = String(this.dataYears[0].PLYEARBUDGET_CODE);
        }
        if (this.scope === 'FACULTY' && this.dataFaculties.length === 1) {
          this.filters.FACULTY_CODE = String(this.dataFaculties[0].FACULTY_CODE);
          this.filters.CAMPUS_CODE = String(this.dataFaculties[0].CAMPUS_CODE || '');
        } else if (this.scope === 'CAMPUS' && this.dataCampuses.length === 1) {
          this.filters.CAMPUS_CODE = String(this.dataCampuses[0].CAMPUS_CODE);
        }

        this.loadDashboard();
      });
  }

  onCampusChange(): void {
    if (this.filters.FACULTY_CODE) {
      const stillValid = this.filteredFacultiesDropdown.some(
        (f) => f.FACULTY_CODE === this.filters.FACULTY_CODE
      );
      if (!stillValid) {
        this.filters.FACULTY_CODE = '';
      }
    }
    this.loadDashboard();
  }

  loadDashboard(): void {
    if (!this.filters.PLYEARBUDGET_CODE) {
      this.loading = false;
      return;
    }
    this.loading = true;
    const basePayload = {
      citizen: this.currentCitizen,
      PLYEARBUDGET_CODE: this.filters.PLYEARBUDGET_CODE,
      CAMPUS_CODE: this.filters.CAMPUS_CODE,
      FACULTY_CODE: this.filters.FACULTY_CODE,
      groupType: this.filters.groupType
    };

    forkJoin({
      summary: this.apiService
        .getdata({ opt: 'summary', ...basePayload }, this.url)
        .pipe(first(), catchError(() => of(null))),
      loans: this.apiService
        .getdata({ opt: 'overdueLoans', ...basePayload }, this.url)
        .pipe(first(), catchError(() => of(null))),
      pending: this.apiService
        .getdata({ opt: 'pendingItems', ...basePayload }, this.url)
        .pipe(first(), catchError(() => of(null)))
    }).subscribe(({ summary, loans, pending }: any) => {
      this.loading = false;

      if (summary && summary.status === 1) {
        this.kpi = summary.kpi || this.kpi;
        this.byType = summary.byType || [];
        this.workflowStages = summary.workflowStages || [];
        this.monthly = summary.monthly || [];
        this.byCampus = summary.byCampus || [];
        this.byFaculty = summary.byFaculty || [];
        this.reportSummary = summary.reportSummary || this.reportSummary;
        this.receiptSummary = summary.receiptSummary || [];
        this.mapSendSummary = summary.mapSendSummary || { total: 0, byStatus: [] };
      }
      if (loans && loans.status === 1) {
        this.overdueLoans = loans.data || [];
      } else {
        this.overdueLoans = [];
      }
      if (pending && pending.status === 1) {
        this.pendingItems = pending.items || [];
        this.mapSendItems = pending.mapSendItems || [];
      } else {
        this.pendingItems = [];
        this.mapSendItems = [];
      }

      setTimeout(() => this.renderAllCharts(), 0);
    });
  }

  sortBy(field: 'total_money' | 'total_cnt' | 'outstanding_money' | 'overdue_cnt'): void {
    if (this.sortField === field) {
      this.sortAsc = !this.sortAsc;
    } else {
      this.sortField = field;
      this.sortAsc = false;
    }
  }

  get pendingStageBadges(): any[] {
    return this.workflowStages.filter(
      (s) => s.stage_key !== 'paid' && s.stage_key !== 'cleared' && Number(s.cnt || 0) > 0
    );
  }

  openDetailTab(
    tab: 'faculty' | 'loans' | 'pending',
    opts?: { onlyOverdue?: boolean; stage?: string }
  ): void {
    this.activeTab = tab;
    if (opts?.onlyOverdue !== undefined) {
      this.onlyOverdue = opts.onlyOverdue;
    }
    if (opts?.stage !== undefined) {
      this.stageFilter = opts.stage;
    }
    setTimeout(() => {
      this.detailSection?.nativeElement?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  }

  setStageFilter(stageKey: string): void {
    this.stageFilter = this.stageFilter === stageKey ? '' : stageKey;
  }

  get isFacultyAdvanceOnly(): boolean {
    return this.privilege === '7';
  }

  get scopeLabel(): string {
    if (this.scope === 'ALL') return 'ทุกวิทยาเขต';
    if (this.scope === 'CAMPUS') return 'ระดับวิทยาเขต';
    return 'ระดับคณะ/หน่วยงาน';
  }

  canClearLoan(status: any): boolean {
    if (Number(status) === 4) {
      return ['A', '1', '2'].includes(this.privilege);
    }
    return ['A', '1', '2', '7'].includes(this.privilege);
  }

  navigateToRoute(target: string): void {
    const parent = this.route.parent || this.route;
    this.router.navigate([target], { relativeTo: parent });
  }

  get unreceivedReceiptTotal(): number {
    return this.receiptSummary
      .filter((r) => r.code === '0' || r.code === '1')
      .reduce((acc, r) => acc + Number(r.cnt || 0), 0);
  }

  private renderAllCharts(): void {
    this.destroyAllCharts();
    this.renderMonthlyChart();
    this.renderTypeChart();
    this.renderWorkflowChart();
    this.renderCampusChart();
  }

  private renderMonthlyChart(): void {
    if (!this.monthlyChartCanvas?.nativeElement) return;
    const labels = this.monthly.map((m) => m.month_label);
    const amounts = this.monthly.map((m) => Number((Number(m.total_money || 0) / 1000000).toFixed(2)));
    const counts = this.monthly.map((m) => Number(m.cnt || 0));

    this.charts['monthly'] = new Chart(this.monthlyChartCanvas.nativeElement, {
      data: {
        labels,
        datasets: [
          {
            type: 'bar',
            label: 'ยอดเงิน (ล้านบาท)',
            data: amounts,
            backgroundColor: 'rgba(37, 99, 235, 0.78)',
            borderRadius: 6,
            yAxisID: 'y',
            order: 2
          },
          {
            type: 'line',
            label: 'จำนวนรายการ',
            data: counts,
            borderColor: '#f59e0b',
            backgroundColor: '#f59e0b',
            borderWidth: 2.5,
            pointRadius: 4,
            tension: 0.3,
            yAxisID: 'y1',
            order: 1
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { position: 'top' },
          datalabels: { display: false }
        },
        scales: {
          y: {
            type: 'linear',
            position: 'left',
            beginAtZero: true,
            title: { display: true, text: 'ล้านบาท' }
          },
          y1: {
            type: 'linear',
            position: 'right',
            beginAtZero: true,
            grid: { drawOnChartArea: false },
            title: { display: true, text: 'รายการ' }
          }
        }
      }
    });
  }

  private renderTypeChart(): void {
    if (!this.typeChartCanvas?.nativeElement) return;
    const topTypes = this.byType.slice(0, 8);
    const labels = topTypes.map((t) => `${t.type_name} (${t.cnt})`);
    const values = topTypes.map((t) => Number(t.cnt || 0));
    const palette = [
      '#2563eb', '#10b981', '#f59e0b', '#6366f1',
      '#ec4899', '#14b8a6', '#8b5cf6', '#64748b'
    ];

    this.charts['type'] = new Chart<'doughnut'>(this.typeChartCanvas.nativeElement, {
      type: 'doughnut',
      data: {
        labels,
        datasets: [
          {
            data: values,
            backgroundColor: palette.slice(0, values.length),
            borderWidth: 2,
            borderColor: '#ffffff'
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '58%',
        plugins: {
          legend: {
            position: 'right',
            labels: { boxWidth: 12, font: { size: 11 } }
          },
          datalabels: {
            color: '#ffffff',
            font: { weight: 'bold', size: 11 },
            formatter: (val: number, ctx: any) => {
              const total = (ctx.dataset.data as number[]).reduce((a, b) => a + Number(b), 0);
              if (!total) return '';
              const pct = Math.round((val / total) * 100);
              return pct >= 5 ? `${pct}%` : '';
            }
          }
        }
      }
    }) as Chart<any>;
  }

  private renderWorkflowChart(): void {
    if (!this.workflowChartCanvas?.nativeElement) return;
    const labels = this.workflowStages.map((s) => s.stage_label);
    const counts = this.workflowStages.map((s) => Number(s.cnt || 0));
    const colors = this.workflowStages.map((s) => {
      if (s.stage_key === 'paid' || s.stage_key === 'cleared') return '#10b981';
      if (s.stage_key === 'returned') return '#ef4444';
      if (s.stage_key === 'wait_clear') return '#f59e0b';
      if (s.stage_key === 'ktb' || s.stage_key === 'wait_paydate') return '#6366f1';
      return '#0ea5e9';
    });

    this.charts['workflow'] = new Chart(this.workflowChartCanvas.nativeElement, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'จำนวนรายการ',
            data: counts,
            backgroundColor: colors,
            borderRadius: 6
          }
        ]
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          datalabels: {
            anchor: 'end',
            align: 'end',
            color: '#334155',
            font: { weight: 'bold', size: 11 },
            formatter: (v: number) => (v > 0 ? v.toLocaleString() : '')
          }
        },
        scales: {
          x: { beginAtZero: true }
        },
        layout: { padding: { right: 32 } }
      }
    });
  }

  private renderCampusChart(): void {
    if (!this.campusChartCanvas?.nativeElement) return;
    const labels = this.byCampus.map((c) => c.campus_tname);
    const totalMoney = this.byCampus.map((c) => Number((Number(c.total_money || 0) / 1000000).toFixed(2)));
    const outMoney = this.byCampus.map((c) => Number((Number(c.outstanding_money || 0) / 1000000).toFixed(2)));

    this.charts['campus'] = new Chart(this.campusChartCanvas.nativeElement, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'ยอดขออนุมัติรวม (ลบ.)',
            data: totalMoney,
            backgroundColor: '#3b82f6',
            borderRadius: 6
          },
          {
            label: 'ลูกหนี้คงค้าง (ลบ.)',
            data: outMoney,
            backgroundColor: '#ef4444',
            borderRadius: 6
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'top' },
          datalabels: { display: false }
        },
        scales: {
          y: { beginAtZero: true, title: { display: true, text: 'ล้านบาท' } }
        }
      }
    });
  }

  exportExcel(): void {
    const wb = XLSX.utils.book_new();

    const overviewRows = [
      { รายการ: 'ปีงบประมาณ', ค่า: this.kpi.year },
      { รายการ: 'จำนวนรายการขออนุมัติทั้งหมด', ค่า: this.kpi.total_cnt },
      { รายการ: 'ยอดเงินขออนุมัติรวม (บาท)', ค่า: this.kpi.total_money },
      { รายการ: 'ดำเนินการเสร็จสิ้น/จ่ายแล้ว (รายการ)', ค่า: this.kpi.paid_cnt },
      { รายการ: 'ยอดเงินจ่ายแล้ว (บาท)', ค่า: this.kpi.paid_money },
      { รายการ: 'งานค้างดำเนินการ (รายการ)', ค่า: this.kpi.pending_cnt },
      { รายการ: 'ยอดงานค้างดำเนินการ (บาท)', ค่า: this.kpi.pending_money },
      { รายการ: 'ลูกหนี้คงค้าง (สัญญา)', ค่า: this.kpi.loan_outstanding_cnt },
      { รายการ: 'ยอดลูกหนี้คงค้าง (บาท)', ค่า: this.kpi.loan_outstanding_money },
      { รายการ: 'ลูกหนี้เกินกำหนดส่งใช้ (สัญญา)', ค่า: this.kpi.loan_overdue_cnt },
      { รายการ: 'ยอดเกินกำหนดส่งใช้ (บาท)', ค่า: this.kpi.loan_overdue_money },
      { รายการ: 'รายงานประจำวันทั้งหมด (ฉบับ)', ค่า: this.reportSummary.total_reports },
      { รายการ: 'ส่งหนังสือ/ใบสำคัญค้างจ่าย (รายการ)', ค่า: this.mapSendSummary.total }
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(overviewRows), 'สรุปภาพรวม');

    const facRows = this.filteredFacultyRows.map((f, i) => ({
      ที่: i + 1,
      รหัส: f.FACULTY_CODE,
      หน่วยงาน: f.FACULTY_TNAME,
      จำนวนรายการ: Number(f.total_cnt || 0),
      ยอดเงินรวม: Number(f.total_money || 0),
      จ่ายแล้ว_รายการ: Number(f.paid_cnt || 0),
      ร้อยละความสำเร็จ: Number(f.done_pct || 0),
      ค้างดำเนินการ: Number(f.pending_cnt || 0),
      ลูกหนี้คงค้าง_สัญญา: Number(f.outstanding_cnt || 0),
      ยอดลูกหนี้คงค้าง: Number(f.outstanding_money || 0),
      เกินกำหนด_สัญญา: Number(f.overdue_cnt || 0),
      ใบเสร็จค้างรับ: Number(f.unreceived_receipt_cnt || 0)
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(facRows), 'สรุปรายคณะ');

    const loanRows = this.filteredLoans.map((l, i) => ({
      ที่: i + 1,
      เลขสัญญา: l.FNANNALS_NUMBER || '-',
      ประเภท: l.TYPE_NAME,
      ผู้ยืม: l.BORROWER_NAME,
      หน่วยงาน: l.FACULTY_TNAME,
      ยอดเงิน: Number(l.AMOUNT || 0),
      วันครบกำหนด: l.DUE_DATE || '-',
      เกินกำหนด_วัน: l.OVERDUE_DAYS !== null ? Number(l.OVERDUE_DAYS) : '-'
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(loanRows), 'ลูกหนี้คงค้าง');

    const pendingRows = this.filteredPendingItems.map((p, i) => ({
      ที่: i + 1,
      รหัสอ้างอิง: p.FNANNALSMAP_CODE,
      เลขสัญญา: p.FNANNALS_NUMBER || '-',
      เลขฎีกา: p.FNANNALSMAP_DEKA || '-',
      ประเภท: p.TYPE_NAME,
      เรื่อง_สถานที่: p.SUBJECT_TITLE || '-',
      ขั้นตอนปัจจุบัน: p.STAGE_LABEL,
      ผู้ขอเบิก: p.BORROWER_NAME,
      หน่วยงาน: p.FACULTY_TNAME,
      จำนวนเงิน: Number(p.AMOUNT || 0),
      วันที่รายการ: p.MAP_DATE,
      ค้างมาแล้ว_วัน: Number(p.AGE_DAYS || 0)
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(pendingRows), 'งานค้างดำเนินการ');

    XLSX.writeFile(wb, `appmoney_dashboard_${this.filters.PLYEARBUDGET_CODE || 'report'}.xlsx`);
  }
}
