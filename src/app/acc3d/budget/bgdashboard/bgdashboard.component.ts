import { Component, OnInit, OnDestroy, ViewChild, ElementRef } from '@angular/core';
import { ApiPdoService } from '../../../_services/api-pui.service';
import { TokenStorageService } from '../../../_services/token-storage.service';
import { first, catchError } from 'rxjs/operators';
import { forkJoin, of } from 'rxjs';
import { Chart, registerables } from 'chart.js';
import DataLabelsPlugin from 'chartjs-plugin-datalabels';
import * as XLSX from 'xlsx';

Chart.register(...registerables, DataLabelsPlugin);

@Component({
  selector: 'app-bgdashboard',
  templateUrl: './bgdashboard.component.html',
  styleUrls: ['./bgdashboard.component.scss']
})
export class BgdashboardComponent implements OnInit, OnDestroy {
  @ViewChild('monthlyChartCanvas') monthlyChartCanvas!: ElementRef<HTMLCanvasElement>;
  @ViewChild('pipelineChartCanvas') pipelineChartCanvas!: ElementRef<HTMLCanvasElement>;
  @ViewChild('projectChartCanvas') projectChartCanvas!: ElementRef<HTMLCanvasElement>;
  @ViewChild('procurementChartCanvas') procurementChartCanvas!: ElementRef<HTMLCanvasElement>;
  @ViewChild('moneyPayChartCanvas') moneyPayChartCanvas!: ElementRef<HTMLCanvasElement>;
  @ViewChild('facultyChartCanvas') facultyChartCanvas!: ElementRef<HTMLCanvasElement>;

  url = '/acc3d/budget/dashboard/bgdashboard.php';

  loading = false;
  isAllCampus = false;
  isCampusLevel = false;
  activeTab: 'faculty' | 'paid' | 'pending' | 'tracking' = 'faculty';
  facultySearch = '';

  filters: any = {
    citizen: '',
    PRIVILEGE_RSTATUS: '',
    PLYEARBUDGET_CODE: '',
    CAMPUS_CODE: '',
    FACULTY_CODE: '',
    PLINCOME_CODE: '',
    PLMONEYPAY_CODE: ''
  };

  dataYear: any[] = [];
  dataCampus: any[] = [];
  dataFac: any[] = [];
  dataIncome: any[] = [];
  dataMoneyPay: any[] = [];

  kpi: any = {
    year: '',
    faculty_count: 0,
    alloc_money: 0,
    transfer_out: 0,
    transfer_in: 0,
    net_budget: 0,
    disbursed: 0,
    disbursed_cnt: 0,
    committed: 0,
    committed_cnt: 0,
    po_money: 0,
    po_cnt: 0,
    approved_wait: 0,
    approved_wait_cnt: 0,
    requesting: 0,
    requesting_cnt: 0,
    spent_total: 0,
    pending_total: 0,
    pending_cnt: 0,
    remaining: 0,
    disb_pct: 0,
    exec_pct: 0,
    rem_pct: 0,
    expense_count: 0,
    out_of_window_disbursed: 0
  };

  monthly: any[] = [];
  byMoneyPay: any[] = [];
  projectStatus: any[] = [];
  projectSummary: any = { total_count: 0, total_money: 0, not_started: 0, in_progress: 0, completed: 0, other: 0, done_pct: 0 };
  assetStatus: any[] = [];
  assetSummary: any = { total_count: 0, total_money: 0, not_started: 0, in_progress: 0, completed: 0, cancelled_transfer: 0, done_pct: 0 };
  buildingStatus: any[] = [];
  buildingSummary: any = { total_count: 0, total_money: 0, not_started: 0, in_progress: 0, completed: 0, cancelled_transfer: 0, done_pct: 0 };
  byFaculty: any[] = [];
  latestPaid: any[] = [];
  latestPending: any[] = [];

  private charts: { [key: string]: Chart<any> | null } = {
    monthly: null,
    pipeline: null,
    project: null,
    procurement: null,
    moneyPay: null,
    faculty: null
  };

  constructor(
    private tokenStorage: TokenStorageService,
    private apiService: ApiPdoService
  ) {}

  ngOnInit(): void {
    const user = this.tokenStorage.getUser();
    this.filters.citizen = user?.citizen || '';
    this.initMasterData();
  }

  ngOnDestroy(): void {
    this.destroyAllCharts();
  }

  private destroyAllCharts(): void {
    Object.keys(this.charts).forEach(k => {
      if (this.charts[k]) {
        this.charts[k]!.destroy();
        this.charts[k] = null;
      }
    });
  }

  initMasterData(): void {
    this.loading = true;
    this.apiService.getdata({ opt: 'init', citizen: this.filters.citizen }, this.url)
      .pipe(first(), catchError(() => of(null)))
      .subscribe((res: any) => {
        if (res && res.status == 1) {
          this.filters.PRIVILEGE_RSTATUS = res.privilege || '';
          this.isAllCampus = !!res.isAllCampus;
          this.isCampusLevel = !!res.isCampusLevel;

          this.dataYear = Array.isArray(res.years) ? res.years : [];
          this.dataCampus = Array.isArray(res.campuses) ? res.campuses : [];
          this.dataIncome = Array.isArray(res.incomes) ? res.incomes : [];
          this.dataMoneyPay = Array.isArray(res.moneyPays) ? res.moneyPays : [];

          this.filters.PLYEARBUDGET_CODE = this.dataYear[0]?.PLYEARBUDGET_CODE || '';
          if (this.isAllCampus) {
            this.filters.CAMPUS_CODE = '';
          } else {
            this.filters.CAMPUS_CODE = res.userCampus || this.dataCampus[0]?.CAMPUS_CODE || '';
          }
          this.filters.FACULTY_CODE = '';
          this.filters.PLINCOME_CODE = '';
          this.filters.PLMONEYPAY_CODE = '';
        }
        this.loadFaculties(true);
      });
  }

  loadFaculties(triggerFetch: boolean = false): void {
    this.apiService.getdata({
      opt: 'faculties',
      citizen: this.filters.citizen,
      PRIVILEGE_RSTATUS: this.filters.PRIVILEGE_RSTATUS,
      CAMPUS_CODE: this.filters.CAMPUS_CODE
    }, this.url)
      .pipe(first(), catchError(() => of(null)))
      .subscribe((res: any) => {
        this.dataFac = Array.isArray(res?.data) ? res.data : [];
        if (!this.isAllCampus && !this.isCampusLevel && this.dataFac.length === 1) {
          this.filters.FACULTY_CODE = this.dataFac[0].FACULTY_CODE;
        } else if (this.filters.FACULTY_CODE) {
          const exists = this.dataFac.some(f => f.FACULTY_CODE === this.filters.FACULTY_CODE);
          if (!exists) {
            this.filters.FACULTY_CODE = '';
          }
        }
        if (triggerFetch) {
          this.fetchDashboard();
        }
      });
  }

  onCampusChange(): void {
    this.filters.FACULTY_CODE = '';
    this.loadFaculties(true);
  }

  resetFilters(): void {
    if (this.isAllCampus) {
      this.filters.CAMPUS_CODE = '';
    }
    if (this.isAllCampus || this.isCampusLevel || this.dataFac.length > 1) {
      this.filters.FACULTY_CODE = '';
    }
    this.filters.PLINCOME_CODE = '';
    this.filters.PLMONEYPAY_CODE = '';
    if (this.dataYear.length > 0) {
      this.filters.PLYEARBUDGET_CODE = this.dataYear[0].PLYEARBUDGET_CODE;
    }
    this.facultySearch = '';
    this.loadFaculties(true);
  }

  fetchDashboard(): void {
    this.loading = true;
    const basePayload = {
      PLYEARBUDGET_CODE: this.filters.PLYEARBUDGET_CODE,
      CAMPUS_CODE: this.filters.CAMPUS_CODE,
      FACULTY_CODE: this.filters.FACULTY_CODE,
      PLINCOME_CODE: this.filters.PLINCOME_CODE,
      PLMONEYPAY_CODE: this.filters.PLMONEYPAY_CODE,
      citizen: this.filters.citizen,
      PRIVILEGE_RSTATUS: this.filters.PRIVILEGE_RSTATUS
    };

    forkJoin({
      summary: this.apiService.getdata({ ...basePayload, opt: 'summary' }, this.url).pipe(first(), catchError(() => of(null))),
      recent: this.apiService.getdata({ ...basePayload, opt: 'recent' }, this.url).pipe(first(), catchError(() => of(null)))
    }).subscribe({
      next: ({ summary, recent }: any) => {
        this.loading = false;
        if (summary && summary.status == 1) {
          this.kpi = summary.kpi || this.kpi;
          this.monthly = Array.isArray(summary.monthly) ? summary.monthly : [];
          this.byMoneyPay = Array.isArray(summary.byMoneyPay) ? summary.byMoneyPay : [];
          this.projectStatus = Array.isArray(summary.projectStatus) ? summary.projectStatus : [];
          this.projectSummary = summary.projectSummary || this.projectSummary;
          this.assetStatus = Array.isArray(summary.assetStatus) ? summary.assetStatus : [];
          this.assetSummary = summary.assetSummary || this.assetSummary;
          this.buildingStatus = Array.isArray(summary.buildingStatus) ? summary.buildingStatus : [];
          this.buildingSummary = summary.buildingSummary || this.buildingSummary;
          this.byFaculty = Array.isArray(summary.byFaculty) ? summary.byFaculty : [];
        }
        if (recent && recent.status == 1) {
          this.latestPaid = Array.isArray(recent.latestPaid) ? recent.latestPaid : [];
          this.latestPending = Array.isArray(recent.latestPending) ? recent.latestPending : [];
        }
        setTimeout(() => this.renderAllCharts(), 60);
      },
      error: () => {
        this.loading = false;
      }
    });
  }

  get filteredFaculties(): any[] {
    const q = (this.facultySearch || '').trim().toLowerCase();
    if (!q) return this.byFaculty;
    return this.byFaculty.filter(f =>
      (f.FACULTY_TNAME || '').toLowerCase().includes(q)
    );
  }

  get facultyTotals() {
    const rows = this.filteredFaculties;
    const alloc = rows.reduce((s, r) => s + Number(r.alloc_money || 0), 0);
    const net = rows.reduce((s, r) => s + Number(r.net_budget || 0), 0);
    const pending = rows.reduce((s, r) => s + Number(r.pending || 0), 0);
    const committed = rows.reduce((s, r) => s + Number(r.committed || 0), 0);
    const disbursed = rows.reduce((s, r) => s + Number(r.disbursed || 0), 0);
    const spent = rows.reduce((s, r) => s + Number(r.spent_total || 0), 0);
    const rem = rows.reduce((s, r) => s + Number(r.remaining || 0), 0);
    const disbPct = net > 0 ? Math.round((disbursed / net) * 10000) / 100 : 0;
    const execPct = net > 0 ? Math.round((spent / net) * 10000) / 100 : 0;
    return { alloc, net, pending, committed, disbursed, spent, rem, disbPct, execPct };
  }

  formatMillion(val: number): string {
    const m = Number(val || 0) / 1_000_000;
    return m.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ลบ.';
  }

  getExecBadgeClass(pct: number): string {
    if (pct >= 70) return 'bg-success text-white';
    if (pct >= 30) return 'bg-primary text-white';
    if (pct > 0) return 'bg-warning text-dark';
    return 'bg-light text-secondary border';
  }

  private renderAllCharts(): void {
    this.destroyAllCharts();
    this.renderMonthlyChart();
    this.renderPipelineChart();
    this.renderProjectChart();
    this.renderProcurementChart();
    this.renderMoneyPayChart();
    this.renderFacultyChart();
  }

  private renderMonthlyChart(): void {
    if (!this.monthlyChartCanvas) return;
    const labels = this.monthly.map(r => r.label);
    const barData = this.monthly.map(r => Number((Number(r.money || 0) / 1_000_000).toFixed(2)));
    const lineData = this.monthly.map(r => Number(r.cum_pct || 0));

    this.charts['monthly'] = new Chart<any>(this.monthlyChartCanvas.nativeElement, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            type: 'line',
            label: '% เบิกจ่ายสะสม (S-Curve)',
            data: lineData,
            yAxisID: 'y1',
            borderColor: '#f59e0b',
            backgroundColor: '#f59e0b',
            borderWidth: 2.5,
            tension: 0.3,
            pointRadius: 4,
            pointHoverRadius: 6
          },
          {
            type: 'bar',
            label: 'เบิกจ่ายรายเดือน (ลบ.)',
            data: barData,
            yAxisID: 'y',
            backgroundColor: 'rgba(37, 99, 235, 0.82)',
            borderColor: '#1d4ed8',
            borderWidth: 1,
            borderRadius: 5
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: {
            position: 'top',
            labels: { font: { family: 'Prompt-Regular', size: 12 }, boxWidth: 12 }
          },
          datalabels: {
            display: (ctx: any) => ctx.datasetIndex === 1 && Number(ctx.dataset.data[ctx.dataIndex] || 0) > 0,
            anchor: 'end',
            align: 'top',
            color: '#334155',
            font: { family: 'Prompt-Regular', size: 9, weight: 'bold' },
            formatter: (v: number) => v.toLocaleString('th-TH', { maximumFractionDigits: 1 })
          },
          tooltip: {
            callbacks: {
              label: (ctx: any) => {
                const v = Number(ctx.parsed.y || 0);
                return ctx.datasetIndex === 0
                  ? ` ${ctx.dataset.label}: ${v.toFixed(2)}%`
                  : ` ${ctx.dataset.label}: ${v.toLocaleString('th-TH', { minimumFractionDigits: 2 })} ลบ.`;
              }
            }
          }
        },
        scales: {
          y: {
            type: 'linear',
            position: 'left',
            beginAtZero: true,
            grace: '15%',
            title: { display: true, text: 'ล้านบาท', font: { family: 'Prompt-Regular', size: 11 } },
            ticks: { font: { family: 'Prompt-Regular', size: 11 } },
            grid: { color: '#f1f5f9' }
          },
          y1: {
            type: 'linear',
            position: 'right',
            beginAtZero: true,
            suggestedMax: 100,
            title: { display: true, text: 'สะสม (%)', font: { family: 'Prompt-Regular', size: 11 } },
            ticks: {
              font: { family: 'Prompt-Regular', size: 11 },
              callback: (v: any) => v + '%'
            },
            grid: { drawOnChartArea: false }
          },
          x: {
            ticks: { font: { family: 'Prompt-Regular', size: 12 } },
            grid: { display: false }
          }
        }
      }
    });
  }

  private renderPipelineChart(): void {
    if (!this.pipelineChartCanvas) return;
    const toM = (v: number) => Number((Number(v || 0) / 1_000_000).toFixed(2));
    const labels = [
      'ขออนุมัติเบิก',
      'อนุมัติรอผูกพัน/จ่าย',
      'ผูกพัน PO',
      'ผูกพัน GF',
      'เบิกจ่ายจริงแล้ว'
    ];
    const data = [
      toM(this.kpi.requesting),
      toM(this.kpi.approved_wait),
      toM(this.kpi.po_money),
      toM(this.kpi.committed),
      toM(this.kpi.disbursed)
    ];
    const colors = ['#f59e0b', '#8b5cf6', '#0ea5e9', '#6366f1', '#10b981'];

    this.charts['pipeline'] = new Chart(this.pipelineChartCanvas.nativeElement, {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label: 'วงเงิน (ลบ.)',
          data,
          backgroundColor: colors,
          borderRadius: 6
        }]
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          datalabels: {
            anchor: 'end',
            align: 'right',
            color: '#334155',
            font: { family: 'Prompt-Regular', size: 11, weight: 'bold' },
            formatter: (v: number) => v.toLocaleString('th-TH', { minimumFractionDigits: 2 }) + ' ลบ.'
          }
        },
        scales: {
          x: {
            beginAtZero: true,
            grace: '24%',
            ticks: { font: { family: 'Prompt-Regular', size: 11 } },
            grid: { color: '#f1f5f9' }
          },
          y: {
            ticks: { font: { family: 'Prompt-Regular', size: 11 } },
            grid: { display: false }
          }
        }
      }
    });
  }

  private renderProjectChart(): void {
    if (!this.projectChartCanvas) return;
    const palette = ['#94a3b8', '#f59e0b', '#10b981', '#0ea5e9', '#ef4444', '#6366f1', '#64748b'];
    const labels = this.projectStatus.map(r => r.name);
    const values = this.projectStatus.map(r => Number(r.count || 0));
    const total = values.reduce((a, b) => a + b, 0);

    this.charts['project'] = new Chart<'doughnut'>(this.projectChartCanvas.nativeElement, {
      type: 'doughnut',
      data: {
        labels,
        datasets: [{
          data: values,
          backgroundColor: palette.slice(0, labels.length),
          borderWidth: 2,
          borderColor: '#ffffff'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '56%',
        plugins: {
          legend: {
            position: 'right',
            labels: {
              boxWidth: 11,
              padding: 10,
              font: { family: 'Prompt-Regular', size: 11 }
            }
          },
          tooltip: {
            callbacks: {
              label: (ctx: any) => {
                const idx = ctx.dataIndex ?? 0;
                const row = this.projectStatus[idx];
                const cnt = Number(ctx.raw || 0);
                const moneyM = (Number(row?.money || 0) / 1_000_000).toFixed(2);
                const pct = total > 0 ? ((cnt / total) * 100).toFixed(1) : '0.0';
                return ` ${ctx.label}: ${cnt} โครงการ (${pct}%) | ${moneyM} ลบ.`;
              }
            }
          },
          datalabels: {
            color: '#ffffff',
            font: { family: 'Prompt-Regular', size: 10, weight: 'bold' },
            formatter: (v: number) => {
              if (total <= 0) return '';
              const pct = (v / total) * 100;
              return pct >= 6 ? Math.round(pct) + '%' : '';
            }
          }
        }
      }
    });
  }

  private renderProcurementChart(): void {
    if (!this.procurementChartCanvas) return;
    const labels = ['ยังไม่ดำเนินการ', 'กำลังจัดซื้อจัดจ้าง/ทำสัญญา', 'ดำเนินการเสร็จแล้ว', 'ยกเลิก/โอนให้หน่วยอื่น'];
    const assetData = [
      Number(this.assetSummary.not_started || 0),
      Number(this.assetSummary.in_progress || 0),
      Number(this.assetSummary.completed || 0),
      Number(this.assetSummary.cancelled_transfer || 0)
    ];
    const bldData = [
      Number(this.buildingSummary.not_started || 0),
      Number(this.buildingSummary.in_progress || 0),
      Number(this.buildingSummary.completed || 0),
      Number(this.buildingSummary.cancelled_transfer || 0)
    ];

    this.charts['procurement'] = new Chart(this.procurementChartCanvas.nativeElement, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'ครุภัณฑ์ (รายการ)',
            data: assetData,
            backgroundColor: '#2563eb',
            borderRadius: 5
          },
          {
            label: 'สิ่งก่อสร้าง (รายการ)',
            data: bldData,
            backgroundColor: '#10b981',
            borderRadius: 5
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'top',
            labels: { font: { family: 'Prompt-Regular', size: 12 }, boxWidth: 12 }
          },
          datalabels: {
            anchor: 'end',
            align: 'top',
            color: '#334155',
            font: { family: 'Prompt-Regular', size: 11, weight: 'bold' },
            formatter: (v: number) => v > 0 ? v.toLocaleString('th-TH') : ''
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            grace: '16%',
            ticks: { font: { family: 'Prompt-Regular', size: 11 } },
            grid: { color: '#f1f5f9' }
          },
          x: {
            ticks: { font: { family: 'Prompt-Regular', size: 11 } },
            grid: { display: false }
          }
        }
      }
    });
  }

  private renderMoneyPayChart(): void {
    if (!this.moneyPayChartCanvas) return;
    const rows = this.byMoneyPay.slice(0, 8);
    const labels = rows.map(r => r.PLMONEYPAY_NAME);
    const allocData = rows.map(r => Number((Number(r.alloc_money || 0) / 1_000_000).toFixed(2)));
    const spentData = rows.map(r => Number((Number(r.spent_money || 0) / 1_000_000).toFixed(2)));

    this.charts['moneyPay'] = new Chart(this.moneyPayChartCanvas.nativeElement, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'งบจัดสรร (ลบ.)',
            data: allocData,
            backgroundColor: '#3b82f6',
            borderRadius: 5
          },
          {
            label: 'เบิกจ่าย+ผูกพัน (ลบ.)',
            data: spentData,
            backgroundColor: '#10b981',
            borderRadius: 5
          }
        ]
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'top',
            labels: { font: { family: 'Prompt-Regular', size: 12 }, boxWidth: 12 }
          },
          datalabels: {
            anchor: 'end',
            align: 'right',
            color: '#334155',
            font: { family: 'Prompt-Regular', size: 10 },
            formatter: (v: number) => v > 0 ? v.toLocaleString('th-TH', { maximumFractionDigits: 1 }) : ''
          }
        },
        scales: {
          x: {
            beginAtZero: true,
            grace: '15%',
            ticks: { font: { family: 'Prompt-Regular', size: 11 } },
            grid: { color: '#f1f5f9' }
          },
          y: {
            ticks: { font: { family: 'Prompt-Regular', size: 11 } },
            grid: { display: false }
          }
        }
      }
    });
  }

  private renderFacultyChart(): void {
    if (!this.facultyChartCanvas) return;
    const top10 = this.byFaculty.slice(0, 10);
    const labels = top10.map(r => {
      const name = String(r.FACULTY_TNAME || '');
      return name.length > 26 ? name.slice(0, 26) + '…' : name;
    });
    const spentData = top10.map(r => Number((Number(r.spent_total || 0) / 1_000_000).toFixed(2)));
    const remData = top10.map(r => Number((Math.max(0, Number(r.remaining || 0)) / 1_000_000).toFixed(2)));

    this.charts['faculty'] = new Chart(this.facultyChartCanvas.nativeElement, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'เบิกจ่าย+ผูกพัน (ลบ.)',
            data: spentData,
            backgroundColor: '#10b981',
            borderRadius: 4
          },
          {
            label: 'คงเหลือสุทธิ (ลบ.)',
            data: remData,
            backgroundColor: '#cbd5e1',
            borderRadius: 4
          }
        ]
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'top',
            labels: { font: { family: 'Prompt-Regular', size: 12 }, boxWidth: 12 }
          },
          datalabels: { display: false },
          tooltip: {
            callbacks: {
              title: (items: any[]) => top10[items[0]?.dataIndex ?? 0]?.FACULTY_TNAME || '',
              label: (ctx: any) => ` ${ctx.dataset.label}: ${Number(ctx.raw || 0).toLocaleString('th-TH', { minimumFractionDigits: 2 })} ลบ.`
            }
          }
        },
        scales: {
          x: {
            stacked: true,
            beginAtZero: true,
            ticks: { font: { family: 'Prompt-Regular', size: 11 } },
            grid: { color: '#f1f5f9' }
          },
          y: {
            stacked: true,
            ticks: { font: { family: 'Prompt-Regular', size: 11 } },
            grid: { display: false }
          }
        }
      }
    });
  }

  exportFacultyExcel(): void {
    const rows = this.filteredFaculties.map((f, idx) => ({
      'ลำดับ': idx + 1,
      'คณะ/หน่วยงาน': f.FACULTY_TNAME,
      'งบหลังโอนย้าย (บาท)': Number(f.net_budget || 0),
      'ขอเบิก/รอจ่าย (บาท)': Number(f.pending || 0),
      'ผูกพัน GF/PO (บาท)': Number(f.committed || 0),
      'เบิกจ่ายจริง (บาท)': Number(f.disbursed || 0),
      '% เบิกจ่ายจริง': Number(f.disb_pct || 0),
      '% รวมผูกพัน': Number(f.exec_pct || 0),
      'คงเหลือสุทธิ (บาท)': Number(f.remaining || 0)
    }));

    const t = this.facultyTotals;
    rows.push({
      'ลำดับ': '' as any,
      'คณะ/หน่วยงาน': 'รวมทั้งหมด',
      'งบหลังโอนย้าย (บาท)': t.net,
      'ขอเบิก/รอจ่าย (บาท)': t.pending,
      'ผูกพัน GF/PO (บาท)': t.committed,
      'เบิกจ่ายจริง (บาท)': t.disbursed,
      '% เบิกจ่ายจริง': t.disbPct,
      '% รวมผูกพัน': t.execPct,
      'คงเหลือสุทธิ (บาท)': t.rem
    });

    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'ติดตามเบิกจ่ายรายคณะ');
    XLSX.writeFile(wb, `budget_tracking_dashboard_${this.filters.PLYEARBUDGET_CODE || 'all'}.xlsx`);
  }
}
