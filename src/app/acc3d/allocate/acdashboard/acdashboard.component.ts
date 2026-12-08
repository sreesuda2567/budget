import { Component, OnInit, OnDestroy, ViewChild, ElementRef } from '@angular/core';
import { ApiPdoService } from '../../../_services/api-pui.service';
import { TokenStorageService } from '../../../_services/token-storage.service';
import { first } from 'rxjs/operators';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { Chart, registerables } from 'chart.js';
import DataLabelsPlugin from 'chartjs-plugin-datalabels';
import * as XLSX from 'xlsx';

Chart.register(...registerables, DataLabelsPlugin);

@Component({
  selector: 'app-acdashboard',
  templateUrl: './acdashboard.component.html',
  styleUrls: ['./acdashboard.component.scss']
})
export class AcdashboardComponent implements OnInit, OnDestroy {
  @ViewChild('incomeChartCanvas') incomeChartCanvas!: ElementRef<HTMLCanvasElement>;
  @ViewChild('moneyPayChartCanvas') moneyPayChartCanvas!: ElementRef<HTMLCanvasElement>;
  @ViewChild('productChartCanvas') productChartCanvas!: ElementRef<HTMLCanvasElement>;
  @ViewChild('yearTrendChartCanvas') yearTrendChartCanvas!: ElementRef<HTMLCanvasElement>;
  @ViewChild('facultyChartCanvas') facultyChartCanvas!: ElementRef<HTMLCanvasElement>;
  @ViewChild('funnelChartCanvas') funnelChartCanvas!: ElementRef<HTMLCanvasElement>;

  urlDashboard = '/acc3d/allocate/dashboard/acdashboard.php';
  urlPerm = '/acc3d/allocate/userpermission.php';

  loading = false;
  isAdmin = true;
  activeTab: 'faculty' | 'transfers' | 'middle' | 'breakdown' = 'faculty';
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
    prev_year: '',
    faculty_count: 0,
    alloc_money: 0,
    prev_alloc_money: 0,
    yoy_pct: null,
    transfer_out: 0,
    transfer_in: 0,
    transfer_out_cnt: 0,
    transfer_in_cnt: 0,
    net_budget: 0,
    disbursed: 0,
    committed: 0,
    po_money: 0,
    approved_wait: 0,
    requesting: 0,
    spent_total: 0,
    remaining: 0,
    exec_pct: 0,
    disb_pct: 0,
    expense_count: 0,
    middle_alloc: 0,
    middle_req_count: 0,
    middle_req_money: 0,
    middle_app_count: 0,
    middle_app_money: 0,
    middle_wait_count: 0
  };

  byCategory: any[] = [];
  byIncome: any[] = [];
  byMoneyPay: any[] = [];
  byProduct: any[] = [];
  byYear: any[] = [];
  byFaculty: any[] = [];
  latestTransfers: any[] = [];
  latestMiddle: any[] = [];

  private charts: { [key: string]: Chart<any> | null } = {
    income: null,
    moneyPay: null,
    product: null,
    yearTrend: null,
    faculty: null,
    funnel: null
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
    forkJoin({
      perm: this.apiService.getdata({ opt: 'viewp', citizen: this.filters.citizen }, this.urlPerm).pipe(first(), catchError(() => of([]))),
      years: this.apiService.getdata({ opt: 'viewyear' }, this.urlPerm).pipe(first(), catchError(() => of([]))),
      campuses: this.apiService.getdata({ opt: 'viewCAMPUS' }, this.urlPerm).pipe(first(), catchError(() => of([]))),
      incomes: this.apiService.getdata({ opt: 'viewIncome' }, this.urlPerm).pipe(first(), catchError(() => of([]))),
      moneyPays: this.apiService.getdata({ opt: 'viewplmoney' }, this.urlPerm).pipe(first(), catchError(() => of([])))
    }).subscribe(({ perm, years, campuses, incomes, moneyPays }: any) => {
      if (Array.isArray(perm) && perm.length > 0) {
        this.filters.PRIVILEGE_RSTATUS = perm[0].PRIVILEGE_RSTATUS || '';
      }
      this.dataYear = Array.isArray(years) ? years : [];
      if (this.dataYear.length > 0) {
        this.filters.PLYEARBUDGET_CODE = this.dataYear[0].PLYEARBUDGET_CODE;
      }
      this.dataCampus = Array.isArray(campuses) ? campuses : [];
      this.dataIncome = Array.isArray(incomes) ? incomes : [];
      this.dataMoneyPay = Array.isArray(moneyPays) ? moneyPays : [];

      this.isAdmin = true;
      this.loadFaculties(true);
    });
  }

  loadFaculties(triggerFetch: boolean = false): void {
    const payload = {
      opt: 'viewcfac',
      CAMPUS_CODE: this.filters.CAMPUS_CODE,
      PLYEARBUDGET_CODE: this.filters.PLYEARBUDGET_CODE
    };
    this.apiService.getdata(payload, this.urlPerm)
      .pipe(first(), catchError(() => of([])))
      .subscribe((facs: any) => {
        this.dataFac = Array.isArray(facs) ? facs : [];
        if (this.filters.FACULTY_CODE) {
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

  onYearChange(): void {
    this.loadFaculties(true);
  }

  onCampusChange(): void {
    this.filters.FACULTY_CODE = '';
    this.loadFaculties(true);
  }

  resetFilters(): void {
    this.filters.CAMPUS_CODE = '';
    this.filters.FACULTY_CODE = '';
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
      summary: this.apiService.getdata({ ...basePayload, opt: 'summary' }, this.urlDashboard).pipe(first(), catchError(() => of(null))),
      recent: this.apiService.getdata({ ...basePayload, opt: 'recent' }, this.urlDashboard).pipe(first(), catchError(() => of(null)))
    }).subscribe({
      next: ({ summary, recent }: any) => {
        this.loading = false;
        if (summary && summary.status == 1) {
          this.kpi = summary.kpi || this.kpi;
          this.byCategory = Array.isArray(summary.byCategory) ? summary.byCategory : [];
          this.byIncome = Array.isArray(summary.byIncome) ? summary.byIncome : [];
          this.byMoneyPay = Array.isArray(summary.byMoneyPay) ? summary.byMoneyPay : [];
          this.byProduct = Array.isArray(summary.byProduct) ? summary.byProduct : [];
          this.byYear = Array.isArray(summary.byYear) ? summary.byYear : [];
          this.byFaculty = Array.isArray(summary.byFaculty) ? summary.byFaculty : [];
        }
        if (recent && recent.status == 1) {
          this.latestTransfers = Array.isArray(recent.latestTransfers) ? recent.latestTransfers : [];
          this.latestMiddle = Array.isArray(recent.latestMiddle) ? recent.latestMiddle : [];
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
    const tfOut = rows.reduce((s, r) => s + Number(r.transfer_out || 0), 0);
    const tfIn = rows.reduce((s, r) => s + Number(r.transfer_in || 0), 0);
    const net = rows.reduce((s, r) => s + Number(r.net_budget || 0), 0);
    const disb = rows.reduce((s, r) => s + Number(r.disbursed || 0), 0);
    const comm = rows.reduce((s, r) => s + Number(r.committed || 0), 0);
    const spent = rows.reduce((s, r) => s + Number(r.spent_total || 0), 0);
    const rem = rows.reduce((s, r) => s + Number(r.remaining || 0), 0);
    const pct = net > 0 ? Math.round((spent / net) * 10000) / 100 : 0;
    return { alloc, tfOut, tfIn, net, disb, comm, spent, rem, pct };
  }

  formatMillion(val: number): string {
    const n = Number(val || 0);
    const m = n / 1_000_000;
    return m.toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ลบ.';
  }

  getCategoryIcon(key: string): string {
    switch (key) {
      case 'project': return 'fa-solid fa-diagram-project text-warning';
      case 'research': return 'fa-solid fa-flask text-indigo';
      case 'asset': return 'fa-solid fa-computer text-primary';
      case 'building': return 'fa-solid fa-building text-success';
      default: return 'fa-solid fa-folder-plus text-info';
    }
  }

  getCategoryClass(key: string): string {
    switch (key) {
      case 'project': return 'cat-project';
      case 'research': return 'cat-research';
      case 'asset': return 'cat-asset';
      case 'building': return 'cat-building';
      default: return 'cat-other';
    }
  }

  getExecBadgeClass(pct: number): string {
    if (pct >= 70) return 'bg-success text-white';
    if (pct >= 30) return 'bg-primary text-white';
    if (pct > 0) return 'bg-warning text-dark';
    return 'bg-light text-secondary border';
  }

  private renderAllCharts(): void {
    this.destroyAllCharts();
    this.renderIncomeChart();
    this.renderMoneyPayChart();
    this.renderProductChart();
    this.renderYearTrendChart();
    this.renderFacultyChart();
    this.renderFunnelChart();
  }

  private renderIncomeChart(): void {
    if (!this.incomeChartCanvas) return;
    const palette = ['#2563eb', '#10b981', '#f59e0b', '#6366f1', '#ec4899', '#14b8a6', '#8b5cf6', '#64748b'];
    const labels = this.byIncome.map(r => r.PLINCOME_NAME);
    const values = this.byIncome.map(r => Number((Number(r.alloc_money || 0) / 1_000_000).toFixed(2)));
    const total = values.reduce((a, b) => a + b, 0);

    this.charts['income'] = new Chart<'doughnut'>(this.incomeChartCanvas.nativeElement, {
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
        cutout: '58%',
        plugins: {
          legend: {
            position: 'right',
            labels: {
              boxWidth: 12,
              padding: 12,
              font: { family: 'Prompt-Regular', size: 12 }
            }
          },
          tooltip: {
            callbacks: {
              label: (ctx: any) => {
                const v = Number(ctx.raw || 0);
                const pct = total > 0 ? ((v / total) * 100).toFixed(1) : '0.0';
                return ` ${ctx.label}: ${v.toLocaleString('th-TH', { minimumFractionDigits: 2 })} ลบ. (${pct}%)`;
              }
            }
          },
          datalabels: {
            color: '#ffffff',
            font: { family: 'Prompt-Regular', size: 11, weight: 'bold' },
            formatter: (v: number) => {
              if (total <= 0) return '';
              const pct = (v / total) * 100;
              return pct >= 5 ? pct.toFixed(1) + '%' : '';
            }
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

  private renderProductChart(): void {
    if (!this.productChartCanvas) return;
    const rows = this.byProduct.slice(0, 8);
    const labels = rows.map(r => r.PLGPRODUCT_SHORTNAME);
    const values = rows.map(r => Number((Number(r.alloc_money || 0) / 1_000_000).toFixed(2)));

    this.charts['product'] = new Chart(this.productChartCanvas.nativeElement, {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label: 'งบจัดสรร (ลบ.)',
          data: values,
          backgroundColor: '#6366f1',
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
            formatter: (v: number) => v > 0 ? v.toLocaleString('th-TH', { maximumFractionDigits: 2 }) + ' ลบ.' : ''
          }
        },
        scales: {
          x: {
            beginAtZero: true,
            grace: '18%',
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

  private renderYearTrendChart(): void {
    if (!this.yearTrendChartCanvas) return;
    const labels = this.byYear.map(r => 'ปี ' + r.year);
    const allocData = this.byYear.map(r => Number((Number(r.alloc_money || 0) / 1_000_000).toFixed(2)));
    const disbData = this.byYear.map(r => Number((Number(r.disbursed_money || 0) / 1_000_000).toFixed(2)));

    this.charts['yearTrend'] = new Chart(this.yearTrendChartCanvas.nativeElement, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'งบจัดสรรทั้งหมด (ลบ.)',
            data: allocData,
            backgroundColor: 'rgba(37, 99, 235, 0.85)',
            borderRadius: 6
          },
          {
            label: 'เบิกจ่ายจริง (ลบ.)',
            data: disbData,
            backgroundColor: 'rgba(16, 185, 129, 0.85)',
            borderRadius: 6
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
            font: { family: 'Prompt-Regular', size: 10, weight: 'bold' },
            formatter: (v: number) => v > 0 ? v.toLocaleString('th-TH', { maximumFractionDigits: 1 }) : ''
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            grace: '14%',
            ticks: { font: { family: 'Prompt-Regular', size: 11 } },
            grid: { color: '#f1f5f9' }
          },
          x: {
            ticks: { font: { family: 'Prompt-Regular', size: 12 } },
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
              title: (items: any[]) => {
                const idx = items[0]?.dataIndex ?? 0;
                return top10[idx]?.FACULTY_TNAME || '';
              },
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

  private renderFunnelChart(): void {
    if (!this.funnelChartCanvas) return;
    const toM = (v: number) => Number((Number(v || 0) / 1_000_000).toFixed(2));
    const labels = [
      'งบสุทธิหลังโอน',
      'ขออนุมัติใช้เงิน',
      'อนุมัติรอเบิก',
      'ผูกพันสัญญา/PO',
      'เบิกจ่ายแล้ว'
    ];
    const data = [
      toM(this.kpi.net_budget),
      toM(this.kpi.requesting),
      toM(this.kpi.approved_wait),
      toM((this.kpi.committed || 0) + (this.kpi.po_money || 0)),
      toM(this.kpi.disbursed)
    ];
    const colors = ['#2563eb', '#f59e0b', '#8b5cf6', '#0ea5e9', '#10b981'];

    this.charts['funnel'] = new Chart(this.funnelChartCanvas.nativeElement, {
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
            grace: '22%',
            ticks: { font: { family: 'Prompt-Regular', size: 11 } },
            grid: { color: '#f1f5f9' }
          },
          y: {
            ticks: { font: { family: 'Prompt-Regular', size: 12 } },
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
      'งบจัดสรรตั้งต้น (บาท)': Number(f.alloc_money || 0),
      'โอนออก (บาท)': Number(f.transfer_out || 0),
      'รับโอนเข้า (บาท)': Number(f.transfer_in || 0),
      'งบหลังโอนย้าย (บาท)': Number(f.net_budget || 0),
      'เบิกจ่ายแล้ว (บาท)': Number(f.disbursed || 0),
      'ผูกพัน/PO (บาท)': Number(f.committed || 0),
      'รวมใช้จ่าย (บาท)': Number(f.spent_total || 0),
      'อัตราเบิกจ่าย (%)': Number(f.exec_pct || 0),
      'คงเหลือสุทธิ (บาท)': Number(f.remaining || 0)
    }));

    const t = this.facultyTotals;
    rows.push({
      'ลำดับ': '' as any,
      'คณะ/หน่วยงาน': 'รวมทั้งหมด',
      'งบจัดสรรตั้งต้น (บาท)': t.alloc,
      'โอนออก (บาท)': t.tfOut,
      'รับโอนเข้า (บาท)': t.tfIn,
      'งบหลังโอนย้าย (บาท)': t.net,
      'เบิกจ่ายแล้ว (บาท)': t.disb,
      'ผูกพัน/PO (บาท)': t.comm,
      'รวมใช้จ่าย (บาท)': t.spent,
      'อัตราเบิกจ่าย (%)': t.pct,
      'คงเหลือสุทธิ (บาท)': t.rem
    });

    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'สรุปจัดสรรงบประมาณ');
    XLSX.writeFile(wb, `allocate_dashboard_${this.filters.PLYEARBUDGET_CODE || 'all'}.xlsx`);
  }
}
