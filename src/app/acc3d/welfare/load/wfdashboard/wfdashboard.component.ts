import { Component, OnInit, OnDestroy, ViewChild, ElementRef } from '@angular/core';
import { ApiPdoService } from '../../../../_services/api-pui.service';
import { TokenStorageService } from '../../../../_services/token-storage.service';
import { first, catchError } from 'rxjs/operators';
import { forkJoin, of } from 'rxjs';
import { Chart, registerables } from 'chart.js';
import DataLabelsPlugin from 'chartjs-plugin-datalabels';
import * as XLSX from 'xlsx';

Chart.register(...registerables, DataLabelsPlugin);

@Component({
  selector: 'app-wfdashboard',
  templateUrl: './wfdashboard.component.html',
  styleUrls: ['./wfdashboard.component.scss']
})
export class WfdashboardComponent implements OnInit, OnDestroy {
  @ViewChild('monthlyChartCanvas') monthlyChartCanvas!: ElementRef<HTMLCanvasElement>;
  @ViewChild('staffTypeChartCanvas') staffTypeChartCanvas!: ElementRef<HTMLCanvasElement>;
  @ViewChild('facultyChartCanvas') facultyChartCanvas!: ElementRef<HTMLCanvasElement>;
  @ViewChild('yearTrendChartCanvas') yearTrendChartCanvas!: ElementRef<HTMLCanvasElement>;

  url1 = '/acc3d/welfare/userpermission.php';
  url = '/acc3d/welfare/load/wfdashboard.php';

  dataAdd: any = {
    citizen: '',
    PRIVILEGE_RSTATUS: '',
    CAMPUS_CODE: '',
    FACULTY_CODE: '',
    STAFFTYPE_ID: '',
    PLYEARBUDGET_CODE: ''
  };

  dataYear: any[] = [];
  dataCam: any[] = [];
  dataFac: any[] = [];
  dataStaffType: any[] = [];
  loading = false;
  isAllCampus = false;

  monthlyMode: 'money' | 'count' = 'money';
  activeTab: 'faculty' | 'medical' | 'school' | 'pending' = 'faculty';
  facultySearch = '';

  kpi: any = {
    year: '',
    prev_year: '',
    medical_count: 0,
    medical_total: 0,
    medical_staff_count: 0,
    medical_avg: 0,
    school_count: 0,
    school_total: 0,
    school_staff_count: 0,
    school_avg: 0,
    grand_count: 0,
    grand_total: 0,
    prev_grand_total: 0,
    yoy_pct: null,
    medical_share_pct: 0,
    school_share_pct: 0,
    pending_med_count: 0,
    pending_med_money: 0,
    pending_sch_count: 0,
    pending_sch_money: 0,
    pending_total_count: 0,
    pending_total_money: 0
  };

  chartLabels: string[] = ['ต.ค.', 'พ.ย.', 'ธ.ค.', 'ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.'];
  chartMedicalMoney: number[] = [];
  chartSchoolMoney: number[] = [];
  chartMedicalCount: number[] = [];
  chartSchoolCount: number[] = [];

  byStaffType: any[] = [];
  byFaculty: any[] = [];
  byYear: any[] = [];
  datalistMedical: any[] = [];
  datalistSchool: any[] = [];
  pendingIncoming: any[] = [];

  private charts: { [key: string]: Chart<any> | null } = {
    monthly: null,
    staffType: null,
    faculty: null,
    yearTrend: null
  };

  constructor(
    private tokenStorage: TokenStorageService,
    private apiService: ApiPdoService
  ) {}

  ngOnInit(): void {
    const user = this.tokenStorage.getUser();
    this.dataAdd.citizen = user?.citizen || '';
    this.fetchdata();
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

  fetchdata(): void {
    this.loading = true;
    this.apiService.getdata({ opt: 'viewp', citizen: this.dataAdd.citizen }, this.url1)
      .pipe(first(), catchError(() => of([])))
      .subscribe((perm: any) => {
        const priv = Array.isArray(perm) && perm.length > 0 ? String(perm[0].PRIVILEGE_RSTATUS || '') : '';
        this.dataAdd.PRIVILEGE_RSTATUS = priv;
        this.isAllCampus = priv === 'A' || priv === '1' || priv === '3';

        forkJoin({
          campuses: this.apiService.getdata({
            opt: 'viewcam',
            citizen: this.dataAdd.citizen,
            PRIVILEGERSTATUS: priv
          }, this.url1).pipe(first(), catchError(() => of([]))),
          years: this.apiService.getdata({ opt: 'viewyear' }, this.url1).pipe(first(), catchError(() => of([]))),
          staffTypes: this.apiService.getdata({ opt: 'viewSTAFFTYPE' }, this.url1).pipe(first(), catchError(() => of([])))
        }).subscribe(({ campuses, years, staffTypes }: any) => {
          this.dataCam = Array.isArray(campuses) ? campuses : [];
          this.dataYear = Array.isArray(years) ? years : [];
          this.dataStaffType = Array.isArray(staffTypes) ? staffTypes : [];

          this.dataAdd.CAMPUS_CODE = this.isAllCampus ? '' : (this.dataCam[0]?.CAMPUS_CODE || '');
          this.dataAdd.FACULTY_CODE = '';
          this.dataAdd.STAFFTYPE_ID = '';
          this.dataAdd.PLYEARBUDGET_CODE = this.dataYear[0]?.PLYEARBUDGET_CODE || '';

          this.loadFaculties(true);
        });
      });
  }

  loadFaculties(triggerFetch: boolean = false): void {
    this.apiService.getdata({
      opt: 'viewfac',
      CAMPUS_CODE: this.dataAdd.CAMPUS_CODE
    }, this.url1)
      .pipe(first(), catchError(() => of([])))
      .subscribe((facs: any) => {
        this.dataFac = Array.isArray(facs) ? facs : [];
        if (this.dataAdd.FACULTY_CODE) {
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

  onCampusChange(): void {
    this.dataAdd.FACULTY_CODE = '';
    this.loadFaculties(true);
  }

  resetFilters(): void {
    this.dataAdd.CAMPUS_CODE = this.isAllCampus ? '' : (this.dataCam[0]?.CAMPUS_CODE || '');
    this.dataAdd.FACULTY_CODE = '';
    this.dataAdd.STAFFTYPE_ID = '';
    if (this.dataYear.length > 0) {
      this.dataAdd.PLYEARBUDGET_CODE = this.dataYear[0].PLYEARBUDGET_CODE;
    }
    this.facultySearch = '';
    this.loadFaculties(true);
  }

  setMonthlyMode(mode: 'money' | 'count'): void {
    if (this.monthlyMode === mode) return;
    this.monthlyMode = mode;
    if (this.charts['monthly']) {
      this.charts['monthly']!.destroy();
      this.charts['monthly'] = null;
    }
    setTimeout(() => this.renderMonthlyChart(), 0);
  }

  fetchdashboard(): void {
    this.loading = true;
    const payload = {
      opt: 'readAll',
      citizen: this.dataAdd.citizen,
      PRIVILEGE_RSTATUS: this.dataAdd.PRIVILEGE_RSTATUS,
      CAMPUS_CODE: this.dataAdd.CAMPUS_CODE,
      FACULTY_CODE: this.dataAdd.FACULTY_CODE,
      STAFFTYPE_ID: this.dataAdd.STAFFTYPE_ID,
      PLYEARBUDGET_CODE: this.dataAdd.PLYEARBUDGET_CODE
    };

    this.apiService.getdata(payload, this.url)
      .pipe(first(), catchError(() => of(null)))
      .subscribe({
        next: (data: any) => {
          this.loading = false;
          if (data && data.status == 1) {
            this.kpi = data.kpi || this.kpi;
            const datam = Array.isArray(data.datam) ? data.datam : [];
            const datas = Array.isArray(data.datas) ? data.datas : [];
            this.chartMedicalMoney = datam.map((r: any) => Number(r.moneym || 0));
            this.chartMedicalCount = datam.map((r: any) => Number(r.num || 0));
            this.chartSchoolMoney = datas.map((r: any) => Number(r.moneys || 0));
            this.chartSchoolCount = datas.map((r: any) => Number(r.num || 0));

            this.byStaffType = Array.isArray(data.byStaffType) ? data.byStaffType : [];
            this.byFaculty = Array.isArray(data.byFaculty) ? data.byFaculty : [];
            this.byYear = Array.isArray(data.byYear) ? data.byYear : [];
            this.datalistMedical = Array.isArray(data.datamd) ? data.datamd : [];
            this.datalistSchool = Array.isArray(data.datasd) ? data.datasd : [];
            this.pendingIncoming = Array.isArray(data.pendingIncoming) ? data.pendingIncoming : [];

            setTimeout(() => this.renderAllCharts(), 60);
          }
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
    return {
      medCount: rows.reduce((s, r) => s + Number(r.med_count || 0), 0),
      medMoney: rows.reduce((s, r) => s + Number(r.med_money || 0), 0),
      schCount: rows.reduce((s, r) => s + Number(r.sch_count || 0), 0),
      schMoney: rows.reduce((s, r) => s + Number(r.sch_money || 0), 0),
      totalCount: rows.reduce((s, r) => s + Number(r.total_count || 0), 0),
      totalMoney: rows.reduce((s, r) => s + Number(r.total_money || 0), 0),
      sharePct: rows.reduce((s, r) => s + Number(r.share_pct || 0), 0)
    };
  }

  private renderAllCharts(): void {
    this.destroyAllCharts();
    this.renderMonthlyChart();
    this.renderStaffTypeChart();
    this.renderFacultyChart();
    this.renderYearTrendChart();
  }

  private renderMonthlyChart(): void {
    if (!this.monthlyChartCanvas) return;
    const isMoney = this.monthlyMode === 'money';
    const medData = isMoney ? this.chartMedicalMoney : this.chartMedicalCount;
    const schData = isMoney ? this.chartSchoolMoney : this.chartSchoolCount;

    this.charts['monthly'] = new Chart(this.monthlyChartCanvas.nativeElement, {
      type: 'bar',
      data: {
        labels: this.chartLabels,
        datasets: [
          {
            label: 'การรักษาพยาบาล',
            data: medData,
            backgroundColor: 'rgba(239, 68, 68, 0.85)',
            borderColor: '#dc2626',
            borderWidth: 1,
            borderRadius: 5
          },
          {
            label: 'การศึกษาของบุตร',
            data: schData,
            backgroundColor: 'rgba(37, 99, 235, 0.85)',
            borderColor: '#2563eb',
            borderWidth: 1,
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
            labels: {
              font: { family: 'Prompt-Regular', size: 12 },
              usePointStyle: true,
              pointStyle: 'rectRounded'
            }
          },
          tooltip: {
            callbacks: {
              label: (ctx: any) => {
                const v = Number(ctx.parsed.y || 0);
                const unit = isMoney ? ' บาท' : ' รายการ';
                return ` ${ctx.dataset.label}: ${v.toLocaleString('th-TH', { maximumFractionDigits: isMoney ? 2 : 0 })}${unit}`;
              }
            }
          },
          datalabels: {
            anchor: 'end',
            align: 'top',
            color: '#475569',
            font: { family: 'Prompt-Regular', size: 9, weight: 'bold' },
            formatter: (v: number) => {
              if (!v) return '';
              if (!isMoney) return v.toLocaleString('th-TH');
              return v >= 1000 ? (v / 1000).toFixed(0) + 'k' : v.toLocaleString('th-TH', { maximumFractionDigits: 0 });
            }
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            grace: '14%',
            ticks: {
              font: { family: 'Prompt-Regular', size: 11 },
              callback: (v: any) => Number(v).toLocaleString('th-TH')
            },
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

  private renderStaffTypeChart(): void {
    if (!this.staffTypeChartCanvas) return;
    const palette = ['#2563eb', '#10b981', '#f59e0b', '#6366f1', '#ec4899', '#64748b'];
    const labels = this.byStaffType.map(r => r.STAFFTYPE_NAME);
    const values = this.byStaffType.map(r => Number(r.total_money || 0));
    const total = values.reduce((a, b) => a + b, 0);

    this.charts['staffType'] = new Chart<'doughnut'>(this.staffTypeChartCanvas.nativeElement, {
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
            position: 'bottom',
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
                return ` ${ctx.label}: ${v.toLocaleString('th-TH', { minimumFractionDigits: 2 })} บาท (${pct}%)`;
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

  private renderFacultyChart(): void {
    if (!this.facultyChartCanvas) return;
    const top10 = this.byFaculty.slice(0, 10);
    const labels = top10.map(r => {
      const name = String(r.FACULTY_TNAME || '');
      return name.length > 26 ? name.slice(0, 26) + '…' : name;
    });
    const medData = top10.map(r => Number(r.med_money || 0));
    const schData = top10.map(r => Number(r.sch_money || 0));

    this.charts['faculty'] = new Chart(this.facultyChartCanvas.nativeElement, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'การรักษาพยาบาล',
            data: medData,
            backgroundColor: '#ef4444',
            borderRadius: 4
          },
          {
            label: 'การศึกษาของบุตร',
            data: schData,
            backgroundColor: '#2563eb',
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
              label: (ctx: any) => ` ${ctx.dataset.label}: ${Number(ctx.raw || 0).toLocaleString('th-TH', { minimumFractionDigits: 2 })} บาท`
            }
          }
        },
        scales: {
          x: {
            stacked: true,
            beginAtZero: true,
            ticks: {
              font: { family: 'Prompt-Regular', size: 11 },
              callback: (v: any) => Number(v).toLocaleString('th-TH')
            },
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

  private renderYearTrendChart(): void {
    if (!this.yearTrendChartCanvas) return;
    const labels = this.byYear.map(r => 'ปี ' + r.year);
    const medData = this.byYear.map(r => Number(r.med_money || 0));
    const schData = this.byYear.map(r => Number(r.sch_money || 0));

    this.charts['yearTrend'] = new Chart(this.yearTrendChartCanvas.nativeElement, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'การรักษาพยาบาล',
            data: medData,
            backgroundColor: 'rgba(239, 68, 68, 0.85)',
            borderRadius: 5
          },
          {
            label: 'การศึกษาของบุตร',
            data: schData,
            backgroundColor: 'rgba(37, 99, 235, 0.85)',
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
            color: '#475569',
            font: { family: 'Prompt-Regular', size: 9, weight: 'bold' },
            formatter: (v: number) => {
              if (!v) return '';
              return (v / 1_000_000).toFixed(2) + ' ล.';
            }
          },
          tooltip: {
            callbacks: {
              label: (ctx: any) => ` ${ctx.dataset.label}: ${Number(ctx.parsed.y || 0).toLocaleString('th-TH', { minimumFractionDigits: 2 })} บาท`
            }
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            grace: '15%',
            ticks: {
              font: { family: 'Prompt-Regular', size: 11 },
              callback: (v: any) => Number(v).toLocaleString('th-TH')
            },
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

  exportFacultyExcel(): void {
    const rows = this.filteredFaculties.map((f, idx) => ({
      'ลำดับ': idx + 1,
      'คณะ/หน่วยงาน': f.FACULTY_TNAME,
      'รักษาพยาบาล (รายการ)': Number(f.med_count || 0),
      'รักษาพยาบาล (บาท)': Number(f.med_money || 0),
      'การศึกษาบุตร (รายการ)': Number(f.sch_count || 0),
      'การศึกษาบุตร (บาท)': Number(f.sch_money || 0),
      'รวมทั้งหมด (รายการ)': Number(f.total_count || 0),
      'รวมทั้งหมด (บาท)': Number(f.total_money || 0),
      'สัดส่วน (%)': Number(f.share_pct || 0)
    }));

    const t = this.facultyTotals;
    rows.push({
      'ลำดับ': '' as any,
      'คณะ/หน่วยงาน': 'รวมทั้งหมด',
      'รักษาพยาบาล (รายการ)': t.medCount,
      'รักษาพยาบาล (บาท)': t.medMoney,
      'การศึกษาบุตร (รายการ)': t.schCount,
      'การศึกษาบุตร (บาท)': t.schMoney,
      'รวมทั้งหมด (รายการ)': t.totalCount,
      'รวมทั้งหมด (บาท)': t.totalMoney,
      'สัดส่วน (%)': Math.round(t.sharePct * 100) / 100
    });

    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'สรุปเบิกสวัสดิการรายคณะ');
    XLSX.writeFile(wb, `welfare_dashboard_${this.dataAdd.PLYEARBUDGET_CODE || 'all'}.xlsx`);
  }
}
