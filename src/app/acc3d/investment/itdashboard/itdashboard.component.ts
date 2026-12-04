import { Component, OnInit, OnDestroy } from '@angular/core';
import { ApiPdoService } from '../../../_services/api-pui.service';
import { TokenStorageService } from '../../../_services/token-storage.service';
import { first } from 'rxjs/operators';
import { forkJoin } from 'rxjs';
import { Chart, registerables } from 'chart.js';
import DataLabelsPlugin from 'chartjs-plugin-datalabels';
import * as XLSX from 'xlsx';

Chart.register(...registerables, DataLabelsPlugin);

@Component({
  selector: 'app-itdashboard',
  templateUrl: './itdashboard.component.html',
  styleUrls: ['./itdashboard.component.scss']
})
export class ItdashboardComponent implements OnInit, OnDestroy {
  url1 = '/acc3d/investment/userpermission.php';
  url = '/acc3d/investment/dashboard/itdashboard.php';

  dataAdd: any = {
    citizen: '',
    PRIVILEGE_RSTATUS: '',
    PRIVILEGERSTATUS: '',
    CAMPUS_CODE: '',
    FACULTY_CODE: '',
    PLYEARBUDGET_CODE: '',
    PLINCOME_CODE: '',
    PRASSET_RSTATUS: ''
  };

  dataMyear: any[] = [];
  dataCam: any[] = [];
  dataFac: any[] = [];
  dataIncome: any[] = [];
  dataPstatus: any[] = [];
  loading: boolean = false;

  // Summary KPI data
  assetCount: number = 0;
  assetTotal: number = 0;
  buildingCount: number = 0;
  buildingTotal: number = 0;
  projectCount: number = 0;
  projectTotal: number = 0;

  // Chart data
  chartLabels: string[] = [];
  chartAssetData: number[] = [];
  chartBuildingData: number[] = [];
  chartProjectData: number[] = [];

  byIncome: any[] = [];
  byStatus: any[] = [];
  byFaculty: any[] = [];

  // Latest table data
  datalistAsset: any[] = [];
  datalistBuilding: any[] = [];
  datalistProject: any[] = [];

  // UI state
  activeTableTab: 'faculty' | 'asset' | 'building' | 'project' = 'faculty';
  searchTerm: string = '';

  private chartIds = ['chartOverview6Y', 'chartIncome', 'chartAsset', 'chartBuilding', 'chartProject', 'chartStatus', 'chartTopFaculty'];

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

  get grandTotalMoney(): number {
    return this.assetTotal + this.buildingTotal + this.projectTotal;
  }

  get grandTotalCount(): number {
    return this.assetCount + this.buildingCount + this.projectCount;
  }

  getSharePercent(part: number): number {
    if (!this.grandTotalMoney) return 0;
    return (part / this.grandTotalMoney) * 100;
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
      acc.asset_count += f.asset_count || 0;
      acc.asset_money += f.asset_money || 0;
      acc.building_count += f.building_count || 0;
      acc.building_money += f.building_money || 0;
      acc.project_count += f.project_count || 0;
      acc.project_money += f.project_money || 0;
      acc.total_count += f.total_count || 0;
      acc.total_money += f.total_money || 0;
      return acc;
    }, {
      asset_count: 0, asset_money: 0,
      building_count: 0, building_money: 0,
      project_count: 0, project_money: 0,
      total_count: 0, total_money: 0
    });
  }

  getStatusBadgeClass(statusName: string): string {
    if (!statusName) return 'bg-secondary';
    if (statusName.includes('ไม่อนุมัติ')) return 'bg-danger';
    if (statusName.includes('อนุมัติ')) return 'bg-success';
    if (statusName.includes('ปรับแก้')) return 'bg-warning text-dark';
    if (statusName.includes('นำส่ง') || statusName.includes('รอพิจารณา')) return 'bg-info text-dark';
    return 'bg-secondary';
  }

  initFilters(): void {
    this.apiService.getdata({ opt: 'viewp', citizen: this.dataAdd.citizen }, this.url1)
      .pipe(first())
      .subscribe((data: any) => {
        const priv = (Array.isArray(data) && data.length > 0) ? data[0].PRIVILEGE_RSTATUS : '3';
        this.dataAdd.PRIVILEGE_RSTATUS = priv;
        this.dataAdd.PRIVILEGERSTATUS = priv;

        // Load all filter dropdowns cleanly in parallel before fetching dashboard (eliminates race condition)
        forkJoin({
          statuses: this.apiService.getdata({ opt: 'viewPRSTATUS', PRIVILEGERSTATUS: priv }, this.url1).pipe(first()),
          years: this.apiService.getdata({ opt: 'viewmyear' }, this.url1).pipe(first()),
          incomes: this.apiService.getdata({ opt: 'viewincome' }, this.url1).pipe(first()),
          cams: this.apiService.getdata({ opt: 'viewcam', citizen: this.dataAdd.citizen, PRIVILEGERSTATUS: priv }, this.url1).pipe(first())
        }).subscribe({
          next: (res: any) => {
            this.dataPstatus = Array.isArray(res.statuses) ? res.statuses : [];
            // Default to index 3 (อนุมัติระดับมหาวิทยาลัย) if available, otherwise '' (ทั้งหมด)
            this.dataAdd.PRASSET_RSTATUS = this.dataPstatus[3]?.PRSTATUS_CODE || '';

            this.dataMyear = Array.isArray(res.years) ? res.years : [];
            if (this.dataMyear.length > 0) {
              this.dataAdd.PLYEARBUDGET_CODE = this.dataMyear[0].PLYEARBUDGET_CODE;
            }

            this.dataIncome = Array.isArray(res.incomes) ? res.incomes : [];
            this.dataCam = Array.isArray(res.cams) ? res.cams : [];
            this.dataAdd.CAMPUS_CODE = this.isAdmin ? '' : (this.dataCam[0]?.CAMPUS_CODE || '');

            this.loadFaculties(true);
          },
          error: () => {
            this.fetchdashboard();
          }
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
          this.fetchdashboard();
        }
      });
  }

  fetchdashboard(): void {
    this.loading = true;
    const payload = {
      opt: 'readAll',
      citizen: this.dataAdd.citizen,
      PRIVILEGE_RSTATUS: this.dataAdd.PRIVILEGE_RSTATUS,
      CAMPUS_CODE: this.dataAdd.CAMPUS_CODE,
      FACULTY_CODE: this.dataAdd.FACULTY_CODE,
      PLYEARBUDGET_CODE: this.dataAdd.PLYEARBUDGET_CODE,
      PLINCOME_CODE: this.dataAdd.PLINCOME_CODE,
      PRASSET_RSTATUS: this.dataAdd.PRASSET_RSTATUS
    };

    this.apiService.getdata(payload, this.url)
      .pipe(first())
      .subscribe({
        next: (data: any) => {
          this.loading = false;
          if (data && data.status == '1') {
            this.assetCount = 0;
            this.assetTotal = 0;
            this.buildingCount = 0;
            this.buildingTotal = 0;
            this.projectCount = 0;
            this.projectTotal = 0;

            this.chartLabels = Array.isArray(data.years) ? data.years.map((y: any) => String(y)) : [];
            this.chartAssetData = new Array(this.chartLabels.length).fill(0);
            this.chartBuildingData = new Array(this.chartLabels.length).fill(0);
            this.chartProjectData = new Array(this.chartLabels.length).fill(0);

            if (Array.isArray(data.dataAsset)) {
              for (const row of data.dataAsset) {
                this.assetCount += Number(row.num) || 0;
                this.assetTotal += Number(row.money) || 0;
                const idx = this.chartLabels.indexOf(String(row.year));
                if (idx >= 0) this.chartAssetData[idx] += Number(row.money) || 0;
              }
            }
            if (Array.isArray(data.dataBuilding)) {
              for (const row of data.dataBuilding) {
                this.buildingCount += Number(row.num) || 0;
                this.buildingTotal += Number(row.money) || 0;
                const idx = this.chartLabels.indexOf(String(row.year));
                if (idx >= 0) this.chartBuildingData[idx] += Number(row.money) || 0;
              }
            }
            if (Array.isArray(data.dataProject)) {
              for (const row of data.dataProject) {
                this.projectCount += Number(row.num) || 0;
                this.projectTotal += Number(row.money) || 0;
                const idx = this.chartLabels.indexOf(String(row.year));
                if (idx >= 0) this.chartProjectData[idx] += Number(row.money) || 0;
              }
            }

            this.byIncome = data.byIncome || [];
            this.byStatus = data.byStatus || [];
            this.byFaculty = data.byFaculty || [];
            this.datalistAsset = data.dataListAsset || [];
            this.datalistBuilding = data.dataListBuilding || [];
            this.datalistProject = data.dataListProject || [];

            setTimeout(() => {
              this.renderAllCharts();
            }, 50);
          }
        },
        error: () => {
          this.loading = false;
        }
      });
  }

  private destroyCharts(): void {
    this.chartIds.forEach(id => {
      const existing = Chart.getChart(id);
      if (existing) existing.destroy();
    });
  }

  private destroyChartById(id: string): void {
    const existing = Chart.getChart(id);
    if (existing) existing.destroy();
  }

  private toMillion(arr: number[]): number[] {
    return arr.map(v => Number(((v || 0) / 1000000).toFixed(2)));
  }

  private renderAllCharts(): void {
    this.renderOverview6YChart();
    this.renderIncomeChart();
    this.createSingleBarChart('chartAsset', this.chartLabels, this.toMillion(this.chartAssetData),
      'ครุภัณฑ์ (ล้านบาท)', 'rgba(239, 68, 68, 0.82)', '#dc2626');
    this.createSingleBarChart('chartBuilding', this.chartLabels, this.toMillion(this.chartBuildingData),
      'สิ่งก่อสร้าง (ล้านบาท)', 'rgba(16, 185, 129, 0.82)', '#059669');
    this.createSingleBarChart('chartProject', this.chartLabels, this.toMillion(this.chartProjectData),
      'โครงการ (ล้านบาท)', 'rgba(59, 130, 246, 0.82)', '#2563eb');
    this.renderStatusChart();
    this.renderTopFacultyChart();
  }

  private renderOverview6YChart(): void {
    this.destroyChartById('chartOverview6Y');
    const canvas = document.getElementById('chartOverview6Y') as HTMLCanvasElement;
    if (!canvas) return;

    new Chart(canvas, {
      type: 'bar',
      data: {
        labels: this.chartLabels,
        datasets: [
          {
            label: 'ครุภัณฑ์ (ลบ.)',
            data: this.toMillion(this.chartAssetData),
            backgroundColor: 'rgba(239, 68, 68, 0.85)',
            borderRadius: 4
          },
          {
            label: 'สิ่งก่อสร้าง (ลบ.)',
            data: this.toMillion(this.chartBuildingData),
            backgroundColor: 'rgba(16, 185, 129, 0.85)',
            borderRadius: 4
          },
          {
            label: 'โครงการ (ลบ.)',
            data: this.toMillion(this.chartProjectData),
            backgroundColor: 'rgba(59, 130, 246, 0.85)',
            borderRadius: 4
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'top' },
          datalabels: {
            color: '#ffffff',
            font: { size: 10, weight: 'bold' },
            formatter: (val: number) => val >= 5 ? val.toFixed(1) : ''
          },
          tooltip: {
            callbacks: {
              label: (ctx) => `${ctx.dataset.label}: ${Number(ctx.raw).toLocaleString('th-TH', { minimumFractionDigits: 2 })} ลบ.`
            }
          }
        },
        scales: {
          x: { stacked: true, ticks: { font: { weight: 'bold' } } },
          y: { stacked: true, beginAtZero: true, ticks: { callback: (v) => `${v} ลบ.` } }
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
    const values = this.byIncome.map(i => Number(((i.money || 0) / 1000000).toFixed(2)));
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
        cutout: '56%',
        plugins: {
          legend: { position: 'bottom', labels: { boxWidth: 12, padding: 10 } },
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

  private createSingleBarChart(canvasId: string, labels: string[], data: number[], label: string, bgColor: string, borderColor: string): void {
    this.destroyChartById(canvasId);
    const canvas = document.getElementById(canvasId) as HTMLCanvasElement;
    if (!canvas) return;

    new Chart(canvas, {
      type: 'bar',
      data: {
        labels,
        datasets: [{
          label,
          data,
          backgroundColor: bgColor,
          borderColor,
          borderWidth: 1,
          borderRadius: 6
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          datalabels: {
            color: '#334155',
            anchor: 'end',
            align: 'top',
            font: { size: 10, weight: 'bold' },
            formatter: (val: number) => val > 0 ? val.toLocaleString('th-TH', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : ''
          },
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (ctx) => `${label}: ${Number(ctx.raw).toLocaleString('th-TH', { minimumFractionDigits: 2 })} ลบ.`
            }
          }
        },
        scales: {
          x: { ticks: { font: { size: 11, weight: 'bold' } } },
          y: {
            beginAtZero: true,
            grace: '15%',
            ticks: { callback: (v) => `${v} ลบ.` }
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
    new Chart(canvas, {
      type: 'bar',
      data: {
        labels: activeStatuses.map(s => s.PRSTATUS_NAME),
        datasets: [
          { label: 'ครุภัณฑ์', data: activeStatuses.map(s => s.asset_count), backgroundColor: '#ef4444' },
          { label: 'สิ่งก่อสร้าง', data: activeStatuses.map(s => s.building_count), backgroundColor: '#10b981' },
          { label: 'โครงการ', data: activeStatuses.map(s => s.project_count), backgroundColor: '#3b82f6' }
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

  private renderTopFacultyChart(): void {
    this.destroyChartById('chartTopFaculty');
    const canvas = document.getElementById('chartTopFaculty') as HTMLCanvasElement;
    if (!canvas) return;

    const top10 = [...this.byFaculty]
      .filter(f => f.total_money > 0)
      .sort((a, b) => b.total_money - a.total_money)
      .slice(0, 10);

    const truncate = (t: string) => t && t.length > 26 ? t.substring(0, 26) + '...' : (t || '-');

    new Chart(canvas, {
      type: 'bar',
      data: {
        labels: top10.map(f => truncate(f.FACULTY_TNAME)),
        datasets: [{
          label: 'วงเงินรวม 6 ปี (ล้านบาท)',
          data: top10.map(f => Number(((f.total_money || 0) / 1000000).toFixed(2))),
          backgroundColor: 'rgba(99, 102, 241, 0.85)',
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
            font: { size: 10.5, weight: 'bold' },
            color: '#334155',
            formatter: (val: number) => val > 0 ? `${val.toLocaleString('th-TH', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} ลบ.` : ''
          }
        },
        scales: {
          x: { beginAtZero: true, grace: '20%', ticks: { callback: (v) => `${v} ลบ.` } },
          y: { ticks: { font: { size: 11 } } }
        }
      }
    });
  }

  exportFacultyExcel(): void {
    const rows = this.filteredFaculty.map((f, idx) => ({
      'ลำดับ': idx + 1,
      'รหัสหน่วยงาน': f.FACULTY_CODE,
      'คณะ/หน่วยงาน': f.FACULTY_TNAME,
      'ครุภัณฑ์ (รายการ)': f.asset_count,
      'ครุภัณฑ์ (บาท)': f.asset_money,
      'สิ่งก่อสร้าง (รายการ)': f.building_count,
      'สิ่งก่อสร้าง (บาท)': f.building_money,
      'โครงการ (รายการ)': f.project_count,
      'โครงการ (บาท)': f.project_money,
      'รวมทั้งหมด (รายการ)': f.total_count,
      'รวมทั้งหมด (บาท)': f.total_money
    }));
    const ws: XLSX.WorkSheet = XLSX.utils.json_to_sheet(rows);
    const wb: XLSX.WorkBook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'แผนงบลงทุน6ปี');
    XLSX.writeFile(wb, `itdashboard_${this.dataAdd.PLYEARBUDGET_CODE || 'all'}.xlsx`);
  }
}
