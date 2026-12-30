import { PDFDocument } from 'pdf-lib';
import { resolveAllocationWatermark, stampReportPages } from './pdf-stamp.util';

export type BudgetDiffCategory = 'project' | 'asset' | 'building';

export interface ProjectDiffChangeItem {
  key: string;
  label: string;
  oldText: string;
  newText: string;
}

export interface ProjectDiffMeta {
  PRPLPROJECT_CODE?: string;
  PRPLPROJECT_CODEA?: string;
  PRASSET_CODE?: string;
  PRASSET_CODEA?: string;
  PRBUILDING_CODE?: string;
  PRBUILDING_CODEA?: string;
  PRPLPROJECT_TYPE?: string;
  PRPLPROJECT_ORIG_TYPE?: string;
  PRPLPROJECT_CHANGE_NUM?: number;
  prevVersionLabel: string;
  newVersionLabel: string;
  facultyName: string;
  yearBudget: string;
  incomeName?: string;
  crpartName?: string;
  productName?: string;
  oldProjectName?: string;
  newProjectName?: string;
  oldMoney?: number;
  newMoney?: number;
  moneyDiff?: number;
}

export interface ProjectDiffResponse {
  status: number;
  message?: string;
  meta: ProjectDiffMeta;
  totalChanges: number;
  changes: ProjectDiffChangeItem[];
}

let cachedFontVfs: { [file: string]: string } | null = null;

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode.apply(null, Array.from(chunk));
  }
  return btoa(binary);
}

async function loadThaiFontsVfs(): Promise<{ [file: string]: string }> {
  if (cachedFontVfs) {
    return cachedFontVfs;
  }
  const [regRes, boldRes] = await Promise.all([
    fetch('assets/fonts/THSarabunNew.ttf'),
    fetch('assets/fonts/THSarabunNew%20Bold.ttf')
  ]);
  if (!regRes.ok || !boldRes.ok) {
    throw new Error('ไม่สามารถโหลดฟอนต์ THSarabunNew สำหรับสร้างไฟล์ PDF ได้');
  }
  const [regBuf, boldBuf] = await Promise.all([regRes.arrayBuffer(), boldRes.arrayBuffer()]);
  cachedFontVfs = {
    'THSarabunNew.ttf': arrayBufferToBase64(regBuf),
    'THSarabunNew-Bold.ttf': arrayBufferToBase64(boldBuf)
  };
  return cachedFontVfs;
}

function formatMoney(v: any): string {
  const num = Number(v ?? 0);
  if (!Number.isFinite(num)) {
    return '0.00';
  }
  return num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatPrintedThaiDateTime(): string {
  const now = new Date();
  const months = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  const d = now.getDate();
  const m = months[now.getMonth()];
  const y = now.getFullYear() + 543;
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${d} ${m} ${y} เวลา ${hh}:${mm} น.`;
}

export async function generateBudgetDiffPdfBlob(
  diffData: ProjectDiffResponse,
  category: BudgetDiffCategory = 'project'
): Promise<Blob> {
  const categoryLabels: Record<BudgetDiffCategory, { title: string; nameLabel: string }> = {
    project: {
      title: 'แบบเปรียบเทียบรายละเอียดการขอเปลี่ยนแปลงโครงการ',
      nameLabel: 'ชื่อโครงการ:'
    },
    asset: {
      title: 'แบบเปรียบเทียบรายละเอียดการขอเปลี่ยนแปลงครุภัณฑ์',
      nameLabel: 'ชื่อครุภัณฑ์:'
    },
    building: {
      title: 'แบบเปรียบเทียบรายละเอียดการขอเปลี่ยนแปลงสิ่งก่อสร้าง',
      nameLabel: 'ชื่อสิ่งก่อสร้าง:'
    }
  };
  const labels = categoryLabels[category] || categoryLabels.project;

  const mod: any = await import('pdfmake/build/pdfmake');
  const pdfMakeLib: any = mod?.createPdf ? mod : (mod?.default?.createPdf ? mod.default : mod);
  if (!pdfMakeLib || typeof pdfMakeLib.createPdf !== 'function') {
    throw new Error('ไม่พบไลบรารี pdfmake สำหรับสร้างไฟล์ PDF');
  }

  const vfs = await loadThaiFontsVfs();
  const fonts = {
    THSarabunNew: {
      normal: 'THSarabunNew.ttf',
      bold: 'THSarabunNew-Bold.ttf',
      italics: 'THSarabunNew.ttf',
      bolditalics: 'THSarabunNew-Bold.ttf'
    }
  };

  const meta = diffData.meta;
  const changes = Array.isArray(diffData.changes) ? diffData.changes : [];
  const printedAt = formatPrintedThaiDateTime();

  const moneyDiff = Number(meta.moneyDiff ?? 0);
  const diffPrefix = moneyDiff > 0 ? '+' : '';
  const diffColor = moneyDiff > 0 ? '#15803d' : (moneyDiff < 0 ? '#b91c1c' : '#334155');
  const incomePart = [meta.incomeName, meta.crpartName].filter((s) => !!(s && s.trim())).join(' / ') || '-';

  const metaBody: any[] = [
    [
      { text: 'หน่วยงาน:', bold: true, color: '#1e3a8a', fillColor: '#f1f5f9' },
      { text: meta.facultyName || '-' },
      { text: 'ปีงบประมาณ:', bold: true, color: '#1e3a8a', fillColor: '#f1f5f9' },
      { text: meta.yearBudget || '-' }
    ],
    [
      { text: 'แหล่งเงิน / ภาค:', bold: true, color: '#1e3a8a', fillColor: '#f1f5f9' },
      { text: incomePart },
      { text: 'ผลผลิต / โครงการ:', bold: true, color: '#1e3a8a', fillColor: '#f1f5f9' },
      { text: meta.productName || '-' }
    ],
    [
      { text: labels.nameLabel, bold: true, color: '#1e3a8a', fillColor: '#f1f5f9' },
      { text: meta.newProjectName || meta.oldProjectName || '-', colSpan: 3 },
      {},
      {}
    ],
    [
      { text: 'วงเงินเดิม / ใหม่:', bold: true, color: '#1e3a8a', fillColor: '#f1f5f9' },
      {
        text: [
          { text: `${formatMoney(meta.oldMoney)} บาท` },
          { text: '  เป็น  ', bold: true, color: '#64748b' },
          { text: `${formatMoney(meta.newMoney)} บาท`, bold: true },
          { text: `  (ผลต่าง ${diffPrefix}${formatMoney(moneyDiff)} บาท)`, color: diffColor, bold: true }
        ],
        colSpan: 2
      },
      {},
      {
        text: [
          { text: 'หัวข้อที่เปลี่ยน: ', bold: true, color: '#1e3a8a' },
          { text: `${diffData.totalChanges ?? changes.length} รายการ`, bold: true, color: '#7c3aed' }
        ],
        alignment: 'right',
        fillColor: '#f8fafc'
      }
    ]
  ];

  const content: any[] = [
    {
      text: labels.title,
      fontSize: 19,
      bold: true,
      color: '#0f172a',
      alignment: 'center',
      margin: [0, 0, 0, 2]
    },
    {
      text: `เปรียบเทียบระหว่าง ${meta.prevVersionLabel}  กับ  ${meta.newVersionLabel}`,
      fontSize: 13.5,
      bold: true,
      color: '#6d28d9',
      alignment: 'center',
      margin: [0, 0, 0, 10]
    },
    {
      table: {
        widths: [74, '*', 74, 118],
        body: metaBody
      },
      layout: {
        hLineColor: () => '#cbd5e1',
        vLineColor: () => '#cbd5e1',
        hLineWidth: () => 0.6,
        vLineWidth: () => 0.6,
        paddingLeft: () => 6,
        paddingRight: () => 6,
        paddingTop: () => 3.5,
        paddingBottom: () => 3.5
      },
      fontSize: 12.5,
      margin: [0, 0, 0, 12]
    }
  ];

  if (changes.length === 0) {
    content.push({
      table: {
        widths: ['*'],
        body: [
          [
            {
              text: 'ไม่พบรายการที่มีการเปลี่ยนแปลงเมื่อเทียบกับฉบับอนุมัติล่าสุดก่อนหน้า',
              alignment: 'center',
              color: '#475569',
              fontSize: 14,
              bold: true,
              fillColor: '#f8fafc',
              margin: [0, 16, 0, 16]
            }
          ]
        ]
      },
      layout: {
        hLineColor: () => '#cbd5e1',
        vLineColor: () => '#cbd5e1',
        hLineWidth: () => 0.8,
        vLineWidth: () => 0.8
      }
    });
  } else {
    const diffTableBody: any[] = [
      [
        { text: 'หัวข้อที่เปลี่ยนแปลง', bold: true, color: '#ffffff', fillColor: '#1e3a8a', alignment: 'center' },
        { text: `ข้อมูลเดิม\n(${meta.prevVersionLabel})`, bold: true, color: '#ffffff', fillColor: '#475569', alignment: 'center' },
        { text: `ข้อมูลใหม่\n(${meta.newVersionLabel})`, bold: true, color: '#ffffff', fillColor: '#15803d', alignment: 'center' }
      ]
    ];

    changes.forEach((ch, idx) => {
      const labelBg = idx % 2 === 0 ? '#f8fafc' : '#f1f5f9';
      diffTableBody.push([
        {
          text: `${idx + 1}. ${ch.label}`,
          bold: true,
          color: '#0f172a',
          fillColor: labelBg
        },
        {
          text: ch.oldText || '-',
          color: '#334155',
          fillColor: '#ffffff'
        },
        {
          text: ch.newText || '-',
          color: '#14532d',
          fillColor: '#f0fdf4'
        }
      ]);
    });

    content.push({
      table: {
        headerRows: 1,
        dontBreakRows: false,
        widths: ['20%', '40%', '40%'],
        body: diffTableBody
      },
      layout: {
        hLineColor: () => '#cbd5e1',
        vLineColor: () => '#cbd5e1',
        hLineWidth: () => 0.6,
        vLineWidth: () => 0.6,
        paddingLeft: () => 6,
        paddingRight: () => 6,
        paddingTop: () => 5,
        paddingBottom: () => 5
      },
      fontSize: 12.5,
      lineHeight: 1.15
    });
  }

  const docDefinition: any = {
    pageSize: 'A4',
    pageOrientation: 'portrait',
    pageMargins: [28, 30, 28, 34],
    defaultStyle: {
      font: 'THSarabunNew',
      fontSize: 13
    },
    footer: (currentPage: number, pageCount: number) => ({
      columns: [
        {
          text: `พิมพ์เมื่อ ${printedAt}`,
          fontSize: 11,
          color: '#64748b',
          alignment: 'left',
          margin: [28, 6, 0, 0]
        },
        {
          text: `หน้า ${currentPage} / ${pageCount}`,
          fontSize: 11,
          color: '#64748b',
          alignment: 'right',
          margin: [0, 6, 28, 0]
        }
      ]
    }),
    content
  };

  const rawPdfBytes: Uint8Array = await new Promise((resolve, reject) => {
    try {
      const pdfDocGenerator = pdfMakeLib.createPdf(docDefinition, undefined, fonts, vfs);
      pdfDocGenerator.getBuffer((buffer: Uint8Array) => {
        resolve(buffer);
      });
    } catch (err) {
      reject(err);
    }
  });

  const pdfDoc = await PDFDocument.load(rawPdfBytes, { ignoreEncryption: true });
  const watermarkText = resolveAllocationWatermark(
    {
      ...meta,
      PRPLPROJECT_TYPE: '2'
    },
    category
  );
  await stampReportPages(pdfDoc, pdfDoc.getPages(), { watermarkText });
  const stampedBytes = await pdfDoc.save();
  return new Blob([stampedBytes as any], { type: 'application/pdf' });
}

export function generateProjectDiffPdfBlob(diffData: ProjectDiffResponse): Promise<Blob> {
  return generateBudgetDiffPdfBlob(diffData, 'project');
}

export function generateAssetDiffPdfBlob(diffData: ProjectDiffResponse): Promise<Blob> {
  return generateBudgetDiffPdfBlob(diffData, 'asset');
}

export function generateBuildingDiffPdfBlob(diffData: ProjectDiffResponse): Promise<Blob> {
  return generateBudgetDiffPdfBlob(diffData, 'building');
}
