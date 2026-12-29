export type MemoCategory = 'asset' | 'building' | 'project';
export type MemoType = '1' | '2' | '3';
export type MemoMultiStyle = 'table' | 'list';

export interface BudgetMemoItem {
  ITEM_CODE: string;
  ITEM_NAME: string;
  PLINCOME_CODE?: string;
  PLINCOME_NAME?: string;
  PLGPRODUCT_CODE?: string;
  PLGPRODUCT_NAME?: string;
  CRPART_TNAME?: string;
  PLYEARBUDGET_CODE?: string;
  ORIG_TYPE?: string;
  CHANGE_NUM?: number;
  ITEM_MONEY: number;
  CHANGE_TOPICS?: string[];
  ITEM_REASON?: string;
}

export interface BudgetMemoData {
  MEMO_CODE?: string;
  FACULTY_CODE: string;
  PLYEARBUDGET_CODE: string;
  MEMO_CATEGORY: MemoCategory;
  MEMO_TYPE: MemoType;
  MEMO_ORG: string;
  MEMO_PHONE: string;
  MEMO_DOCNO: string;
  MEMO_DATE: string;
  MEMO_SUBJECT: string;
  MEMO_TO: string;
  REF_MASSAGE_ID?: string;
  REF_BOOK_NO?: string;
  REF_BOOK_DATE?: string;
  REF_BOOK_SUBJECT?: string;
  REF_BOOK_LINK?: string;
  REF_ALLOC_KIND?: string; // '0' = แจ้งจัดสรร (ประจำปี), '1' = อนุมัติ (ระหว่างปี)
  MEMO_REASON: string;
  MEMO_MULTI_STYLE: MemoMultiStyle;
  MEMO_SIGN_NAME: string;
  MEMO_SIGN_POS: string;
  TOTAL_MONEY: number;
  items: BudgetMemoItem[];
}

let cachedFontVfs: { [file: string]: string } | null = null;
let cachedGarudaPng: string | null = null;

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

async function loadGarudaPngDataUrl(): Promise<string | null> {
  if (cachedGarudaPng) {
    return cachedGarudaPng;
  }
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.crossOrigin = 'anonymous';
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('load garuda failed'));
      el.src = 'assets/images/garuda.gif';
    });
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth || img.width || 120;
    canvas.height = img.naturalHeight || img.height || 130;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return null;
    }
    ctx.drawImage(img, 0, 0);
    cachedGarudaPng = canvas.toDataURL('image/png');
    return cachedGarudaPng;
  } catch {
    return null;
  }
}

export function toThaiDigits(value: any): string {
  const digits = ['๐', '๑', '๒', '๓', '๔', '๕', '๖', '๗', '๘', '๙'];
  return String(value ?? '').replace(/[0-9]/g, (d) => digits[Number(d)]);
}

function formatMoney(v: any): string {
  const num = Number(v ?? 0);
  if (!Number.isFinite(num)) {
    return '0.00';
  }
  return num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function formatThaiOfficialDate(ymd?: string): string {
  const raw = String(ymd || '').trim();
  if (!raw) {
    return '..............................';
  }
  const months = [
    '', 'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
    'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'
  ];
  const parts = raw.slice(0, 10).split('-');
  if (parts.length !== 3) {
    return raw;
  }
  let year = parseInt(parts[0], 10);
  const month = parseInt(parts[1], 10);
  const day = parseInt(parts[2], 10);
  if (!year || month < 1 || month > 12 || day < 1 || day > 31) {
    return raw;
  }
  if (year < 2400) {
    year += 543;
  }
  return `${day} ${months[month]} ${year}`;
}

function getCategoryLabel(category: MemoCategory): string {
  if (category === 'asset') return 'ครุภัณฑ์';
  if (category === 'building') return 'สิ่งก่อสร้าง';
  return 'โครงการ';
}

function cleanCrpart(crpart?: string): string {
  const s = String(crpart || '').trim();
  if (!s || s === 'ไม่ระบุ' || s === '-') return '';
  return ` ${s}`;
}

function buildItemsTable(items: BudgetMemoItem[], memoType: MemoType, totalMoney: number): any {
  const thirdHeader = memoType === '2'
    ? 'หัวข้อที่ขอเปลี่ยนแปลง'
    : (memoType === '3' ? 'แหล่งเงิน / เหตุผล' : 'แหล่งเงิน / ผลผลิต');

  const body: any[] = [
    [
      { text: 'ที่', bold: true, alignment: 'center', fillColor: '#f1f5f9' },
      { text: 'รายการ', bold: true, alignment: 'center', fillColor: '#f1f5f9' },
      { text: thirdHeader, bold: true, alignment: 'center', fillColor: '#f1f5f9' },
      { text: 'งบประมาณ (บาท)', bold: true, alignment: 'center', fillColor: '#f1f5f9' }
    ]
  ];

  items.forEach((it, idx) => {
    let thirdCell = '';
    if (memoType === '2') {
      const topics = (it.CHANGE_TOPICS || []).map((t) => t.trim()).filter((t) => !!t);
      thirdCell = topics.length > 0 ? topics.map((t) => `• ${t}`).join('\n') : '-';
    } else if (memoType === '3') {
      const parts: string[] = [];
      if (it.PLINCOME_NAME) parts.push(it.PLINCOME_NAME);
      if (it.ITEM_REASON && it.ITEM_REASON.trim()) parts.push(`เหตุผล: ${it.ITEM_REASON.trim()}`);
      thirdCell = parts.join('\n') || '-';
    } else {
      const parts: string[] = [];
      if (it.PLINCOME_NAME) parts.push(it.PLINCOME_NAME + cleanCrpart(it.CRPART_TNAME));
      if (it.PLGPRODUCT_NAME) parts.push(`ผลผลิต: ${it.PLGPRODUCT_NAME}`);
      thirdCell = parts.join('\n') || '-';
    }

    body.push([
      { text: String(idx + 1), alignment: 'center' },
      { text: it.ITEM_NAME || '-' },
      { text: thirdCell, fontSize: 13.5 },
      { text: formatMoney(it.ITEM_MONEY), alignment: 'right' }
    ]);
  });

  body.push([
    { text: 'รวมงบประมาณทั้งสิ้น', bold: true, alignment: 'right', colSpan: 3, fillColor: '#f8fafc' },
    {},
    {},
    { text: formatMoney(totalMoney), bold: true, alignment: 'right', fillColor: '#f8fafc' }
  ]);

  return {
    table: {
      headerRows: 1,
      widths: [28, '*', 145, 86],
      body
    },
    layout: {
      hLineColor: () => '#64748b',
      vLineColor: () => '#64748b',
      hLineWidth: () => 0.5,
      vLineWidth: () => 0.5,
      paddingLeft: () => 5,
      paddingRight: () => 5,
      paddingTop: () => 4,
      paddingBottom: () => 4
    },
    fontSize: 14,
    margin: [0, 6, 0, 10]
  };
}

function buildItemsNumberedList(items: BudgetMemoItem[], memoType: MemoType): any[] {
  const blocks: any[] = [];
  items.forEach((it, idx) => {
    const num = toThaiDigits(idx + 1);
    if (memoType === '2') {
      blocks.push({
        text: `${num}. ${it.ITEM_NAME} (งบประมาณ ${formatMoney(it.ITEM_MONEY)} บาท)`,
        margin: [28, 2, 0, 1]
      });
      const topics = (it.CHANGE_TOPICS || []).map((t) => t.trim()).filter((t) => !!t);
      topics.forEach((topic, tIdx) => {
        blocks.push({
          text: `${num}.${toThaiDigits(tIdx + 1)} ${topic}`,
          margin: [48, 0, 0, 1]
        });
      });
    } else if (memoType === '3') {
      const reasonTxt = (it.ITEM_REASON || '').trim() ? ` เนื่องจาก ${it.ITEM_REASON!.trim()}` : '';
      blocks.push({
        text: `${num}. ${it.ITEM_NAME} งบประมาณ ${formatMoney(it.ITEM_MONEY)} บาท${it.PLINCOME_NAME ? ` (${it.PLINCOME_NAME})` : ''}${reasonTxt}`,
        margin: [28, 2, 0, 2]
      });
    } else {
      const budgetInfo: string[] = [];
      if (it.PLINCOME_NAME) budgetInfo.push(`งบประมาณ${it.PLINCOME_NAME}${cleanCrpart(it.CRPART_TNAME)}`);
      if (it.PLGPRODUCT_NAME) budgetInfo.push(`ผลผลิต ${it.PLGPRODUCT_NAME}`);
      blocks.push({
        text: `${num}. ${it.ITEM_NAME} งบประมาณ ${formatMoney(it.ITEM_MONEY)} บาท${budgetInfo.length ? ` (${budgetInfo.join(' ')})` : ''}`,
        margin: [28, 2, 0, 2]
      });
    }
  });
  return blocks;
}

export async function generateBudgetMemoPdfBlob(memo: BudgetMemoData): Promise<Blob> {
  const mod: any = await import('pdfmake/build/pdfmake');
  const pdfMakeLib: any = mod?.createPdf ? mod : (mod?.default?.createPdf ? mod.default : mod);
  if (!pdfMakeLib || typeof pdfMakeLib.createPdf !== 'function') {
    throw new Error('ไม่พบไลบรารี pdfmake สำหรับสร้างไฟล์ PDF');
  }

  const [vfs, garudaPng] = await Promise.all([
    loadThaiFontsVfs(),
    loadGarudaPngDataUrl()
  ]);

  const fonts = {
    THSarabunNew: {
      normal: 'THSarabunNew.ttf',
      bold: 'THSarabunNew-Bold.ttf',
      italics: 'THSarabunNew.ttf',
      bolditalics: 'THSarabunNew-Bold.ttf'
    }
  };

  const items = Array.isArray(memo.items) ? memo.items : [];
  const totalMoney = items.reduce((sum, it) => sum + Number(it.ITEM_MONEY || 0), 0);
  const categoryLabel = getCategoryLabel(memo.MEMO_CATEGORY);
  const isSingle = items.length === 1;
  const single = isSingle ? items[0] : null;
  const orgName = (memo.MEMO_ORG || '..................................................').trim();
  const phoneTxt = (memo.MEMO_PHONE || '........................').trim();
  const docNoTxt = (memo.MEMO_DOCNO || 'อว ........................').trim();
  const dateTxt = formatThaiOfficialDate(memo.MEMO_DATE);
  const subjectTxt = (memo.MEMO_SUBJECT || '').trim() || '-';
  const toTxt = (memo.MEMO_TO || 'อธิการบดีมหาวิทยาลัยเทคโนโลยีราชมงคลศรีวิชัย').trim();
  const yearTxt = (memo.PLYEARBUDGET_CODE || '').trim() || '....';
  const reasonTxt = (memo.MEMO_REASON || '').trim() || '..................................................................................';
  const allocVerb = memo.REF_ALLOC_KIND === '1' ? 'อนุมัติ' : 'แจ้งจัดสรร';
  const refNoTxt = (memo.REF_BOOK_NO || '........................').trim();
  const refDateTxt = formatThaiOfficialDate(memo.REF_BOOK_DATE);
  const refSubjectTxt = (memo.REF_BOOK_SUBJECT || '........................................').trim();
  const multiStyle: MemoMultiStyle = memo.MEMO_MULTI_STYLE === 'list' ? 'list' : 'table';

  const summaryItemPhrase = isSingle && single
    ? `${single.ITEM_NAME}`
    : `${categoryLabel} จำนวน ${items.length} รายการ`;

  const headerStack: any[] = [
    {
      columns: [
        garudaPng
          ? { image: garudaPng, width: 46, margin: [0, 0, 0, 0] }
          : { text: '', width: 46 },
        {
          text: 'บันทึกข้อความ',
          fontSize: 25,
          bold: true,
          alignment: 'center',
          margin: [-46, 14, 0, 0]
        }
      ],
      margin: [0, 0, 0, 8]
    },
    {
      table: {
        widths: ['auto', '*', 'auto', 110],
        body: [
          [
            { text: 'ส่วนราชการ', bold: true, fontSize: 17, border: [false, false, false, false], margin: [0, 0, 4, 0] },
            { text: orgName, fontSize: 16, border: [false, false, false, true], borderColor: ['', '', '', '#334155'] },
            { text: 'โทร.', bold: true, fontSize: 16, border: [false, false, false, false], margin: [8, 0, 4, 0] },
            { text: phoneTxt, fontSize: 16, border: [false, false, false, true], borderColor: ['', '', '', '#334155'] }
          ]
        ]
      },
      layout: {
        hLineWidth: () => 0.5,
        vLineWidth: () => 0,
        hLineStyle: () => ({ dash: { length: 1.5, space: 1.5 } }),
        paddingLeft: () => 2,
        paddingRight: () => 2,
        paddingTop: () => 0,
        paddingBottom: () => 1
      },
      margin: [0, 0, 0, 2]
    },
    {
      table: {
        widths: ['auto', '*', 'auto', 180],
        body: [
          [
            { text: 'ที่', bold: true, fontSize: 17, border: [false, false, false, false], margin: [0, 0, 4, 0] },
            { text: docNoTxt, fontSize: 16, border: [false, false, false, true], borderColor: ['', '', '', '#334155'] },
            { text: 'วันที่', bold: true, fontSize: 17, border: [false, false, false, false], margin: [10, 0, 4, 0] },
            { text: dateTxt, fontSize: 16, border: [false, false, false, true], borderColor: ['', '', '', '#334155'] }
          ]
        ]
      },
      layout: {
        hLineWidth: () => 0.5,
        vLineWidth: () => 0,
        hLineStyle: () => ({ dash: { length: 1.5, space: 1.5 } }),
        paddingLeft: () => 2,
        paddingRight: () => 2,
        paddingTop: () => 0,
        paddingBottom: () => 1
      },
      margin: [0, 0, 0, 2]
    },
    {
      table: {
        widths: ['auto', '*'],
        body: [
          [
            { text: 'เรื่อง', bold: true, fontSize: 17, border: [false, false, false, false], margin: [0, 0, 4, 0] },
            { text: subjectTxt, fontSize: 16, border: [false, false, false, true], borderColor: ['', '', '', '#334155'] }
          ]
        ]
      },
      layout: {
        hLineWidth: () => 0.5,
        vLineWidth: () => 0,
        hLineStyle: () => ({ dash: { length: 1.5, space: 1.5 } }),
        paddingLeft: () => 2,
        paddingRight: () => 2,
        paddingTop: () => 0,
        paddingBottom: () => 1
      },
      margin: [0, 0, 0, 8]
    },
    {
      canvas: [
        { type: 'line', x1: 0, y1: 0, x2: 473, y2: 0, lineWidth: 1, lineColor: '#0f172a' }
      ],
      margin: [0, 0, 0, 10]
    },
    {
      text: [
        { text: 'เรียน  ', bold: false },
        { text: toTxt }
      ],
      fontSize: 16,
      margin: [0, 0, 0, 10]
    }
  ];

  const bodyBlocks: any[] = [];

  if (memo.MEMO_TYPE === '1') {
    // อนุมัติเพิ่มระหว่างปี
    bodyBlocks.push({
      text: `ตามที่ ${orgName} มีความประสงค์ขออนุมัติ${summaryItemPhrase} เนื่องด้วย ${reasonTxt}`,
      leadingIndent: 52,
      alignment: 'justify',
      margin: [0, 0, 0, 8]
    });

    if (isSingle && single) {
      const incomeTxt = single.PLINCOME_NAME || '-';
      const prodTxt = single.PLGPRODUCT_NAME || '-';
      bodyBlocks.push({
        text: `ในการนี้ ${orgName} จึงขออนุมัติ${single.ITEM_NAME} งบประมาณ ${formatMoney(single.ITEM_MONEY)} บาท โดยขอใช้งบประมาณ ${incomeTxt}${cleanCrpart(single.CRPART_TNAME)} ประจำปีงบประมาณ พ.ศ. ${yearTxt} ผลผลิต ${prodTxt}`,
        leadingIndent: 52,
        alignment: 'justify',
        margin: [0, 0, 0, 10]
      });
    } else {
      bodyBlocks.push({
        text: `ในการนี้ ${orgName} จึงขออนุมัติ${categoryLabel} จำนวน ${items.length} รายการ รวมงบประมาณทั้งสิ้น ${formatMoney(totalMoney)} บาท ประจำปีงบประมาณ พ.ศ. ${yearTxt} โดยมีรายละเอียดดังนี้`,
        leadingIndent: 52,
        alignment: 'justify',
        margin: [0, 0, 0, 4]
      });
      if (multiStyle === 'table') {
        bodyBlocks.push(buildItemsTable(items, '1', totalMoney));
      } else {
        bodyBlocks.push(...buildItemsNumberedList(items, '1'));
      }
    }
  } else if (memo.MEMO_TYPE === '2') {
    // เปลี่ยนแปลงรายละเอียด
    bodyBlocks.push({
      text: `ตามหนังสือที่ ${refNoTxt} ลงวันที่ ${refDateTxt} เรื่อง ${refSubjectTxt} มหาวิทยาลัยเทคโนโลยีราชมงคลศรีวิชัย ${allocVerb}${summaryItemPhrase} งบประมาณ ${formatMoney(totalMoney)} บาท แล้วนั้น`,
      leadingIndent: 52,
      alignment: 'justify',
      margin: [0, 0, 0, 8]
    });

    bodyBlocks.push({
      text: `ในการนี้ ${orgName} มีความประสงค์ขอเปลี่ยนแปลงรายละเอียด${summaryItemPhrase} เนื่องจาก ${reasonTxt} รายละเอียดดังนี้`,
      leadingIndent: 52,
      alignment: 'justify',
      margin: [0, 0, 0, 4]
    });

    if (isSingle && single) {
      const topics = (single.CHANGE_TOPICS || []).map((t) => t.trim()).filter((t) => !!t);
      if (topics.length > 0) {
        topics.forEach((topic, idx) => {
          bodyBlocks.push({
            text: `${toThaiDigits(idx + 1)}. ${topic}`,
            margin: [52, 1, 0, 1]
          });
        });
      } else {
        bodyBlocks.push({
          text: '๑. ..........................................................................................',
          margin: [52, 2, 0, 2]
        });
      }
    } else if (multiStyle === 'table') {
      bodyBlocks.push(buildItemsTable(items, '2', totalMoney));
    } else {
      bodyBlocks.push(...buildItemsNumberedList(items, '2'));
    }
  } else {
    // ยกเลิก (type === '3')
    bodyBlocks.push({
      text: `ตามหนังสือที่ ${refNoTxt} ลงวันที่ ${refDateTxt} เรื่อง ${refSubjectTxt} มหาวิทยาลัยเทคโนโลยีราชมงคลศรีวิชัย ${allocVerb}${summaryItemPhrase} งบประมาณ ${formatMoney(totalMoney)} บาท นั้น`,
      leadingIndent: 52,
      alignment: 'justify',
      margin: [0, 0, 0, 8]
    });

    if (isSingle && single) {
      bodyBlocks.push({
        text: `ในการนี้ ${orgName} มีความประสงค์ขอยกเลิก${single.ITEM_NAME} เนื่องจาก ${reasonTxt}`,
        leadingIndent: 52,
        alignment: 'justify',
        margin: [0, 0, 0, 10]
      });
    } else {
      bodyBlocks.push({
        text: `ในการนี้ ${orgName} มีความประสงค์ขอยกเลิก${categoryLabel} จำนวน ${items.length} รายการ รวมงบประมาณทั้งสิ้น ${formatMoney(totalMoney)} บาท เนื่องจาก ${reasonTxt} โดยมีรายละเอียดดังนี้`,
        leadingIndent: 52,
        alignment: 'justify',
        margin: [0, 0, 0, 4]
      });
      if (multiStyle === 'table') {
        bodyBlocks.push(buildItemsTable(items, '3', totalMoney));
      } else {
        bodyBlocks.push(...buildItemsNumberedList(items, '3'));
      }
    }
  }

  bodyBlocks.push({
    text: 'จึงเรียนมาเพื่อโปรดพิจารณา',
    leadingIndent: 52,
    margin: [0, 10, 0, 38]
  });

  const signNameTxt = (memo.MEMO_SIGN_NAME || '').trim();
  const signPosTxt = (memo.MEMO_SIGN_POS || 'หัวหน้าหน่วยงาน').trim();

  bodyBlocks.push({
    columns: [
      { width: '*', text: '' },
      {
        width: 220,
        stack: [
          { text: signNameTxt ? `(${signNameTxt})` : '(..................................................)', alignment: 'center', margin: [0, 0, 0, 2] },
          { text: signPosTxt, alignment: 'center' }
        ]
      }
    ],
    unbreakable: true
  });

  const docDefinition: any = {
    pageSize: 'A4',
    pageOrientation: 'portrait',
    pageMargins: [68, 42, 54, 48],
    defaultStyle: {
      font: 'THSarabunNew',
      fontSize: 16,
      lineHeight: 1.15
    },
    content: [
      ...headerStack,
      ...bodyBlocks
    ]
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

  return new Blob([rawPdfBytes as any], { type: 'application/pdf' });
}
