import { Component, OnInit, OnDestroy } from '@angular/core';
import { ApiPdoService } from '../../../_services/api-pui.service';
import { TokenStorageService } from '../../../_services/token-storage.service';
import { first } from 'rxjs/operators';
import { Chart, registerables } from 'chart.js';
import DataLabelsPlugin from 'chartjs-plugin-datalabels';
import * as XLSX from 'xlsx';

Chart.register(...registerables, DataLabelsPlugin);

@Component({
  selector: 'app-rqdashboard',
  templateUrl: './rqdashboard.component.html',
  styleUrls: ['./rqdashboard.component.scss']
})
export class RqdashboardComponent implements OnInit, OnDestroy {
  url = '/acc3d/rqbudget/rqdashboard.php';
  url1 = '/acc3d/rqbudget/userpermission.php';

  dataAdd: any = {
    citizen: '',
    PRIVILEGE_RSTATUS: '',
    PRIVILEGERSTATUS: '',
    CAMPUS_CODE: '',
    FACULTY_CODE: '',
    PLYEARBUDGET_CODE: '',
    PLINCOME_CODE: '',
    REQ_TYPE: ''
  };

  dataMyear: any[] = [];
  dataCam: any[] = [];
  dataFac: any[] = [];
  dataIncome: any[] = [];

  loading: boolean = false;
  loadingPending: boolean = false;

  // Dashboard Data
  kpi: any = {
    request_count: 0,
    request_money: 0,
    approve_count: 0,
    approve_money: 0,
    allocate_count: 0,
    allocate_money: 0,
    pending_review_count: 0,
    pending_allocate_count: 0
  };
  byCategory: any[] = [];
  byIncome: any[] = [];
  byStatus: any[] = [];
  byStrategy: any[] = [];
  byFaculty: any[] = [];

  // Pending Lists
  pendingReview: any[] = [];
  pendingAllocate: any[] = [];

  // UI State
  activeTableTab: 'faculty' | 'review' | 'allocate' = 'faculty';
  rankingMode: 'faculty' | 'strategy' = 'faculty';
  searchTerm: string = '';

  private chartIds = ['chartCategory', 'chartIncome', 'chartStatus', 'chartRanking'];

  constructor(
    private tokenStorage: TokenStorageService,
    private apiService: ApiPdoService
  ) { }

  ngOnInit(): void {
    const user = this.tokenStorage.getUser();
    this.dataAdd.citizen = user?.citizen || '';
    this.initFilters();
  }

  ngOnDestroy(): void {
    this.destroyCharts();
  }

  get isAdmin(): boolean {
    return this.dataAdd.PRIVILEGE_RSTATUS === 'A' || this.dataAdd.PRIVILEGE_RSTATUS === '1';
  }

  get approvalRateMoney(): number {
    if (!this.kpi.request_money) return 0;
    return (this.kpi.approve_money / this.kpi.request_money) * 100;
  }

  get approvalRateCount(): number {
    if (!this.kpi.request_count) return 0;
    return (this.kpi.approve_count / this.kpi.request_count) * 100;
  }

  get allocateRateCount(): number {
    if (!this.kpi.approve_count) return 0;
    return (this.kpi.allocate_count / this.kpi.approve_count) * 100;
  }

  get totalPendingCount(): number {
    return (this.kpi.pending_review_count || 0) + (this.kpi.pending_allocate_count || 0);
  }

  get filteredFaculty(): any[] {
    if (!this.searchTerm || !this.searchTerm.trim()) {
      return this.byFaculty;
    }
    const q = this.searchTerm.trim().toLowerCase();
    return this.byFaculty.filter(f =>
      (f.FACULTY_TNAME || '').toLowerCase().includes(q) ||
      (f.FACULTY_CODE || '').toLowerCase().includes(q)
    );
  }

  get facultyTotals() {
    return this.filteredFaculty.reduce((acc, f) => {
      acc.request_count += f.request_count || 0;
      acc.request_money += f.request_money || 0;
      acc.approve_count += f.approve_count || 0;
      acc.approve_money += f.approve_money || 0;
      acc.allocate_count += f.allocate_count || 0;
      acc.pending_allocate_count += f.pending_allocate_count || 0;
      return acc;
    }, {
      request_count: 0,
      request_money: 0,
      approve_count: 0,
      approve_money: 0,
      allocate_count: 0,
      pending_allocate_count: 0
    });
  }

  getCategoryPercent(cat: any): number {
    if (!cat || !cat.approve_count) return 0;
    return Math.min(100, Math.round((cat.allocate_count / cat.approve_count) * 100));
  }

  getFacultyAllocPercent(f: any): number {
    if (!f || !f.approve_count) return 0;
    return Math.min(100, Math.round((f.allocate_count / f.approve_count) * 100));
  }

  initFilters(): void {
    // 1. Load Income Sources
    this.apiService.getdata({ opt: 'viewincome' }, this.url1)
      .pipe(first())
      .subscribe((data: any) => {
        this.dataIncome = Array.isArray(data) ? data : [];
      });

    // 2. Load User Privilege -> Campus -> Faculty -> Year -> Dashboard
    this.apiService.getdata({ opt: 'viewp', citizen: this.dataAdd.citizen }, this.url1)
      .pipe(first())
      .subscribe((data: any) => {
        const priv = (Array.isArray(data) && data.length > 0) ? data[0].PRIVILEGE_RSTATUS : '3';
        this.dataAdd.PRIVILEGE_RSTATUS = priv;
        this.dataAdd.PRIVILEGERSTATUS = priv;

        // Load Budget Years
        this.apiService.getdata({ opt: 'viewmyear' }, this.url1)
          .pipe(first())
          .subscribe((years: any) => {
            this.dataMyear = Array.isArray(years) ? years : [];
            if (this.dataMyear.length > 0) {
              this.dataAdd.PLYEARBUDGET_CODE = this.dataMyear[0].PLYEARBUDGET_CODE;
            }

            // Load Campus
            this.apiService.getdata({
              opt: 'viewcam',
              citizen: this.dataAdd.citizen,
              PRIVILEGERSTATUS: priv
            }, this.url1)
              .pipe(first())
              .subscribe((cams: any) => {
                this.dataCam = Array.isArray(cams) ? cams : [];
                this.dataAdd.CAMPUS_CODE = this.isAdmin ? '' : (this.dataCam[0]?.CAMPUS_CODE || '');
                this.loadFaculties(true);
              });
          });
      });
  }

  onCampusChange(): void {
    this.dataAdd.FACULTY_CODE = '';
    this.loadFaculties(true);
  }

  loadFaculties(triggerFetch: boolean = false): void {
    const useCampusFilter = this.isAdmin && this.dataAdd.CAMPUS_CODE !== '';
    const payload = {
      opt: useCampusFilter ? 'viewrfac' : 'viewfac',
      citizen: this.dataAdd.citizen,
      PRIVILEGERSTATUS: this.dataAdd.PRIVILEGE_RSTATUS,
      CAMPUS_CODE: this.dataAdd.CAMPUS_CODE
    };

    this.apiService.getdata(payload, this.url1)
      .pipe(first())
      .subscribe((facs: any) => {
        this.dataFac = Array.isArray(facs) ? facs : [];
        if (!this.isAdmin && this.dataFac.length > 0) {
          this.dataAdd.FACULTY_CODE = this.dataFac[0].FACULTY_CODE;
        } else if (this.isAdmin) {
          const exists = this.dataFac.some(f => f.FACULTY_CODE === this.dataAdd.FACULTY_CODE);
          if (!exists) {
            this.dataAdd.FACULTY_CODE = '';
          }
        }
        if (triggerFetch) {
          this.fetchDashboard();
        }
      });
  }

  fetchDashboard(): void {
    this.loading = true;
    const payload = {
      opt: 'readDashboard',
      citizen: this.dataAdd.citizen,
      PRIVILEGE_RSTATUS: this.dataAdd.PRIVILEGE_RSTATUS,
      PLYEARBUDGET_CODE: this.dataAdd.PLYEARBUDGET_CODE,
      CAMPUS_CODE: this.dataAdd.CAMPUS_CODE,
      FACULTY_CODE: this.dataAdd.FACULTY_CODE,
      PLINCOME_CODE: this.dataAdd.PLINCOME_CODE,
      REQ_TYPE: this.dataAdd.REQ_TYPE
    };

    this.apiService.getdata(payload, this.url)
      .pipe(first())
      .subscribe({
        next: (res: any) => {
          this.loading = false;
          if (res && res.status === 1) {
            this.kpi = res.kpi || this.kpi;
            this.byCategory = res.byCategory || [];
            this.byIncome = res.byIncome || [];
            this.byStatus = res.byStatus || [];
            this.byStrategy = res.byStrategy || [];
            this.byFaculty = res.byFaculty || [];

            setTimeout(() => {
              this.renderAllCharts();
            }, 50);
          }
        },
        error: () => {
          this.loading = false;
        }
      });

    this.fetchPending();
  }

  fetchPending(): void {
    this.loadingPending = true;
    const payload = {
      opt: 'readPending',
      citizen: this.dataAdd.citizen,
      PRIVILEGE_RSTATUS: this.dataAdd.PRIVILEGE_RSTATUS,
      PLYEARBUDGET_CODE: this.dataAdd.PLYEARBUDGET_CODE,
      CAMPUS_CODE: this.dataAdd.CAMPUS_CODE,
      FACULTY_CODE: this.dataAdd.FACULTY_CODE,
      PLINCOME_CODE: this.dataAdd.PLINCOME_CODE,
      REQ_TYPE: this.dataAdd.REQ_TYPE
    };

    this.apiService.getdata(payload, this.url)
      .pipe(first())
      .subscribe({
        next: (res: any) => {
          this.loadingPending = false;
          if (res && res.status === 1) {
            this.pendingReview = res.pendingReview || [];
            this.pendingAllocate = res.pendingAllocate || [];
          }
        },
        error: () => {
          this.loadingPending = false;
        }
      });
  }

  switchRankingMode(mode: 'faculty' | 'strategy'): void {
    this.rankingMode = mode;
    setTimeout(() => {
      this.renderRankingChart();
    }, 30);
  }

  jumpToPending(tab: 'review' | 'allocate'): void {
    this.activeTableTab = tab;
    const el = document.getElementById('dashboard-tables-section');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  private destroyCharts(): void {
    this.chartIds.forEach(id => {
      const existing = Chart.getChart(id);
      if (existing) {
        existing.destroy();
      }
    });
  }

  private destroyChartById(id: string): void {
    const existing = Chart.getChart(id);
    if (existing) {
      existing.destroy();
    }
  }

  private renderAllCharts(): void {
    this.renderCategoryChart();
    this.renderIncomeChart();
    this.renderStatusChart();
    this.renderRankingChart();
  }

  private renderCategoryChart(): void {
    this.destroyChartById('chartCategory');
    const canvas = document.getElementById('chartCategory') as HTMLCanvasElement;
    if (!canvas) return;

    const labels = this.byCategory.map(c => c.label);
    const toMillion = (v: number) => Number(((v || 0) / 1000000).toFixed(2));

    new Chart(canvas, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'คำขอ (ล้านบาท)',
            data: this.byCategory.map(c => toMillion(c.request_money)),
            backgroundColor: 'rgba(59, 130, 246, 0.85)',
            borderRadius: 6
          },
          {
            label: 'อนุมัติ (ล้านบาท)',
            data: this.byCategory.map(c => toMillion(c.approve_money)),
            backgroundColor: 'rgba(16, 185, 129, 0.85)',
            borderRadius: 6
          },
          {
            label: 'จัดสรรแล้ว (ล้านบาท)',
            data: this.byCategory.map(c => toMillion(c.allocate_money)),
            backgroundColor: 'rgba(99, 102, 241, 0.85)',
            borderRadius: 6
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'top' },
          datalabels: {
            anchor: 'end',
            align: 'top',
            font: { size: 11, weight: 'bold' },
            color: '#334155',
            formatter: (val: number) => val > 0 ? val.toLocaleString('th-TH', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : ''
          },
          tooltip: {
            callbacks: {
              label: (ctx) => `${ctx.dataset.label}: ${Number(ctx.raw).toLocaleString('th-TH', { minimumFractionDigits: 2 })} ลบ.`
            }
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            grace: '15%',
            ticks: {
              callback: (v) => `${v} ลบ.`
            }
          }
        }
      }
    });
  }

  private renderIncomeChart(): void {
    this.destroyChartById('chartIncome');
    const canvas = document.getElementById('chartIncome') as HTMLCanvasElement;
    if (!canvas) return;

    const palette = ['#2563eb', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4', '#64748b'];
    const labels = this.byIncome.map(i => i.PLINCOME_NAME);
    const values = this.byIncome.map(i => Number(((i.approve_money || 0) / 1000000).toFixed(2)));
    const total = values.reduce((a, b) => a + b, 0);

    new Chart(canvas, {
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
          legend: { position: 'bottom', labels: { boxWidth: 12, padding: 12 } },
          datalabels: {
            color: '#ffffff',
            font: { size: 11, weight: 'bold' },
            formatter: (val: number) => {
              if (!total || val <= 0) return '';
              const pct = (val / total) * 100;
              return pct >= 5 ? `${pct.toFixed(1)}%` : '';
            }
          },
          tooltip: {
            callbacks: {
              label: (ctx) => {
                const v = Number(ctx.raw) || 0;
                const pct = total > 0 ? ((v / total) * 100).toFixed(1) : '0.0';
                return `${ctx.label}: ${v.toLocaleString('th-TH', { minimumFractionDigits: 2 })} ลบ. (${pct}%)`;
              }
            }
          }
        }
      }
    });
  }

  private renderStatusChart(): void {
    this.destroyChartById('chartStatus');
    const canvas = document.getElementById('chartStatus') as HTMLCanvasElement;
    if (!canvas) return;

    const activeStatuses = this.byStatus.filter(s => s.total_count > 0);
    const labels = activeStatuses.map(s => s.PRSTATUS_NAME);

    new Chart(canvas, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'ครุภัณฑ์',
            data: activeStatuses.map(s => s.asset_count),
            backgroundColor: '#3b82f6'
          },
          {
            label: 'สิ่งก่อสร้าง',
            data: activeStatuses.map(s => s.building_count),
            backgroundColor: '#10b981'
          },
          {
            label: 'โครงการ',
            data: activeStatuses.map(s => s.project_count),
            backgroundColor: '#f59e0b'
          }
        ]
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'top' },
          datalabels: {
            color: '#ffffff',
            font: { size: 10, weight: 'bold' },
            formatter: (val: number) => val >= 5 ? val : ''
          }
        },
        scales: {
          x: { stacked: true, beginAtZero: true },
          y: { stacked: true, ticks: { font: { size: 11 } } }
        }
      }
    });
  }

  private renderRankingChart(): void {
    this.destroyChartById('chartRanking');
    const canvas = document.getElementById('chartRanking') as HTMLCanvasElement;
    if (!canvas) return;

    let labels: string[] = [];
    let values: number[] = [];
    let barColor = '#6366f1';

    if (this.rankingMode === 'faculty') {
      const top10 = [...this.byFaculty]
        .filter(f => f.approve_money > 0)
        .sort((a, b) => b.approve_money - a.approve_money)
        .slice(0, 10);
      labels = top10.map(f => this.truncateLabel(f.FACULTY_TNAME, 28));
      values = top10.map(f => Number(((f.approve_money || 0) / 1000000).toFixed(2)));
      barColor = 'rgba(99, 102, 241, 0.85)';
    } else {
      const strats = [...this.byStrategy]
        .sort((a, b) => b.approve_money - a.approve_money);
      labels = strats.map(s => this.truncateLabel(s.PLSTRATEGY_NAME, 32));
      values = strats.map(s => Number(((s.approve_money || 0) / 1000000).toFixed(2)));
      barColor = 'rgba(14, 165, 233, 0.85)';
    }

    new Chart(canvas, {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label: 'วงเงินอนุมัติ (ล้านบาท)',
          data: values,
          backgroundColor: barColor,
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
            font: { size: 11, weight: 'bold' },
            color: '#334155',
            formatter: (val: number) => val > 0 ? `${val.toLocaleString('th-TH', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} ลบ.` : ''
          }
        },
        scales: {
          x: {
            beginAtZero: true,
            grace: '18%',
            ticks: { callback: (v) => `${v} ลบ.` }
          },
          y: { ticks: { font: { size: 11 } } }
        }
      }
    });
  }

  private truncateLabel(text: string, maxLen: number): string {
    if (!text) return '-';
    return text.length > maxLen ? text.substring(0, maxLen) + '...' : text;
  }

  exportFacultyExcel(): void {
    const rows = this.filteredFaculty.map((f, idx) => ({
      'ลำดับ': idx + 1,
      'รหัสหน่วยงาน': f.FACULTY_CODE,
      'คณะ/หน่วยงาน': f.FACULTY_TNAME,
      'จำนวนคำขอ (รายการ)': f.request_count,
      'วงเงินคำขอ (บาท)': f.request_money,
      'จำนวนอนุมัติ (รายการ)': f.approve_count,
      'วงเงินอนุมัติ (บาท)': f.approve_money,
      'จัดสรรแล้ว (รายการ)': f.allocate_count,
      'รอจัดสรร (รายการ)': f.pending_allocate_count
    }));
    const ws: XLSX.WorkSheet = XLSX.utils.json_to_sheet(rows);
    const wb: XLSX.WorkBook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'สรุปคำของบประมาณ');
    XLSX.writeFile(wb, `rqdashboard_${this.dataAdd.PLYEARBUDGET_CODE || 'all'}.xlsx`);
  }
}
