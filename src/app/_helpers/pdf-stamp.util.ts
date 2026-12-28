import { BlendMode, degrees, PDFDocument, PDFImage, PDFPage } from 'pdf-lib';
import * as qrEnc from 'pdfmake/src/qrEnc';

export type AllocationWatermarkCategory = 'asset' | 'building' | 'project';

/**
 * Resolves the Thai diagonal watermark label:
 * - ประจำปี -> 'จัดสรรประจำปี'
 * - ระหว่างปี -> 'ครุภัณฑ์ระหว่างปี' | 'สิ่งก่อสร้างระหว่างปี' | 'โครงการระหว่างปี' (by category, fallback 'จัดสรรระหว่างปี')
 */
export function resolveAllocationWatermark(
  source: any,
  category?: AllocationWatermarkCategory
): string {
  if (source === null || source === undefined) {
    return '';
  }

  let raw = source;
  let origType = '';
  let changeNum = 0;
  let inferredCategory: AllocationWatermarkCategory | undefined = category;
  if (typeof source === 'object') {
    const rawOrig = source.PRPLPROJECT_ORIG_TYPE ?? source.PRASSET_ORIG_TYPE ?? source.PRBUILDING_ORIG_TYPE;
    if (rawOrig !== null && rawOrig !== undefined) {
      origType = String(rawOrig).trim();
    }
    const rawChangeNum = source.PRPLPROJECT_CHANGE_NUM ?? source.PRASSET_CHANGE_NUM ?? source.PRBUILDING_CHANGE_NUM ?? source.CHANGE_COUNT ?? 0;
    changeNum = Number(rawChangeNum) || 0;
    if (!inferredCategory) {
      if ((source.PRASSET_TYPE !== null && source.PRASSET_TYPE !== undefined && String(source.PRASSET_TYPE).trim() !== '') ||
          (source.PRASSET_ATYPE !== null && source.PRASSET_ATYPE !== undefined && String(source.PRASSET_ATYPE).trim() !== '')) {
        inferredCategory = 'asset';
      } else if ((source.PRBUILDING_TYPE !== null && source.PRBUILDING_TYPE !== undefined && String(source.PRBUILDING_TYPE).trim() !== '') ||
          (source.PRBUILDING_BTYPE !== null && source.PRBUILDING_BTYPE !== undefined && String(source.PRBUILDING_BTYPE).trim() !== '')) {
        inferredCategory = 'building';
      } else if (source.PRPLPROJECT_TYPE !== null && source.PRPLPROJECT_TYPE !== undefined && String(source.PRPLPROJECT_TYPE).trim() !== '') {
        inferredCategory = 'project';
      }
    }
    const candidates = [
      source.PLPROJECTST_NAME,
      source.PRPLPROJECT_TYPE,
      source.PRASSET_ATYPE,
      source.PRBUILDING_BTYPE,
      source.PRASSET_TYPE,
      source.PRBUILDING_TYPE
    ];
    raw = candidates.find((c) => c !== null && c !== undefined && String(c).trim() !== '');
    if (raw === undefined) {
      return '';
    }
  }

  const val = String(raw).trim();
  if (!val) {
    return '';
  }
  if (val.includes('ยกเลิก') || val === '3') {
    if (inferredCategory === 'asset') {
      return 'ยกเลิกครุภัณฑ์';
    }
    if (inferredCategory === 'building') {
      return 'ยกเลิกสิ่งก่อสร้าง';
    }
    if (inferredCategory === 'project') {
      return 'ยกเลิกโครงการ';
    }
    return 'ยกเลิกรายการ';
  }
  if (val.includes('เปลี่ยนแปลง') || val === '2') {
    if (inferredCategory === 'asset') {
      let baseText = 'เปลี่ยนแปลงครุภัณฑ์';
      if (origType === '0' || val.includes('ประจำปี')) {
        baseText = 'ครุภัณฑ์เปลี่ยนแปลงจากจัดสรรประจำปี';
      } else if (origType === '1' || val.includes('ระหว่างปี')) {
        baseText = 'ครุภัณฑ์เปลี่ยนแปลงระหว่างปี';
      }
      return changeNum > 0 ? `${baseText} ครั้งที่ ${changeNum}` : baseText;
    }
    if (inferredCategory === 'building') {
      let baseText = 'เปลี่ยนแปลงสิ่งก่อสร้าง';
      if (origType === '0' || val.includes('ประจำปี')) {
        baseText = 'สิ่งก่อสร้างเปลี่ยนแปลงจากจัดสรรประจำปี';
      } else if (origType === '1' || val.includes('ระหว่างปี')) {
        baseText = 'สิ่งก่อสร้างเปลี่ยนแปลงระหว่างปี';
      }
      return changeNum > 0 ? `${baseText} ครั้งที่ ${changeNum}` : baseText;
    }
    if (inferredCategory === 'project') {
      let baseText = 'เปลี่ยนแปลงโครงการ';
      if (origType === '0' || val.includes('ประจำปี')) {
        baseText = 'โครงการเปลี่ยนแปลงจากจัดสรรประจำปี';
      } else if (origType === '1' || val.includes('ระหว่างปี')) {
        baseText = 'โครงการเปลี่ยนแปลงระหว่างปี';
      }
      return changeNum > 0 ? `${baseText} ครั้งที่ ${changeNum}` : baseText;
    }
    return 'โอนเปลี่ยนแปลง';
  }
  if (val.includes('ระหว่างปี') || val === '1') {
    if (inferredCategory === 'asset') {
      return 'ครุภัณฑ์ระหว่างปี';
    }
    if (inferredCategory === 'building') {
      return 'สิ่งก่อสร้างระหว่างปี';
    }
    if (inferredCategory === 'project') {
      return 'โครงการระหว่างปี';
    }
    return 'จัดสรรระหว่างปี';
  }
  if (val.includes('ประจำปี') || val === '0') {
    return 'จัดสรรประจำปี';
  }
  return '';
}

function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(',')[1];
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Renders the QR code card with 'สแกนดูรายงาน' and 'By ACC3D' footer to PNG bytes.
 */
export function generateQrPngBytes(qrText: string): Uint8Array {
  const measureFn = (qrEnc as any).measure || (qrEnc as any).default?.measure;
  if (typeof measureFn !== 'function') {
    throw new Error('QR encoder measure function not available');
  }
  const node = measureFn({
    qr: qrText,
    eccLevel: 'M',
    fit: 360
  });
  const qrSize = node._width || 360;
  const rects = node._canvas || [];

  const pad = 20; // quiet zone >= 4 modules for reliable scanning
  const captionHeight = 38;
  const footerHeight = 42;
  const cardHeight = qrSize + pad * 2 + captionHeight;
  const canvasWidth = qrSize + pad * 2;
  const canvasHeight = cardHeight + footerHeight;

  const canvas = document.createElement('canvas');
  canvas.width = canvasWidth;
  canvas.height = canvasHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Cannot initialize 2D canvas context');
  }

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvasWidth, canvasHeight);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, canvasWidth - 2, cardHeight - 2);

  ctx.fillStyle = '#000000';
  for (const r of rects) {
    if (r.type === 'rect' && r.color !== '#fff' && r.color !== '#ffffff') {
      ctx.fillRect(pad + r.x, pad + r.y, r.w, r.h);
    }
  }

  ctx.fillStyle = '#1e293b';
  ctx.font = 'bold 24px "Sarabun", "TH Sarabun New", Tahoma, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('สแกนดูรายงาน', canvasWidth / 2, pad + qrSize + captionHeight / 2 + 2);

  ctx.fillStyle = '#334155';
  ctx.font = 'bold 32px "Sarabun", "TH Sarabun New", Tahoma, sans-serif';
  ctx.fillText('By ACC3D', canvasWidth / 2, cardHeight + footerHeight / 2 + 2);

  return dataUrlToUint8Array(canvas.toDataURL('image/png'));
}

/**
 * Renders a transparent high-DPI diagonal watermark PNG angled from bottom-left to top-right.
 */
export function generateWatermarkPngBytes(watermarkText: string): Uint8Array {
  const size = 1400;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Cannot initialize 2D canvas context');
  }

  ctx.clearRect(0, 0, size, size);

  let color = '#334155';
  if (watermarkText.includes('เปลี่ยนแปลง')) {
    color = '#7c3aed';
  } else if (watermarkText.includes('ระหว่างปี')) {
    color = '#b45309';
  } else if (watermarkText.includes('ประจำปี')) {
    color = '#1e40af';
  }

  ctx.save();
  ctx.translate(700, 700);
  ctx.rotate(-38 * (Math.PI / 180));

  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  let fontSize = 136;
  ctx.font = `bold ${fontSize}px "Sarabun", "TH Sarabun New", Tahoma, sans-serif`;
  const measuredWidth = ctx.measureText(watermarkText).width;
  if (measuredWidth > 1140) {
    fontSize = Math.floor(fontSize * (1140 / measuredWidth));
    ctx.font = `bold ${fontSize}px "Sarabun", "TH Sarabun New", Tahoma, sans-serif`;
  }

  ctx.fillText(watermarkText, 0, 0);

  ctx.restore();

  return dataUrlToUint8Array(canvas.toDataURL('image/png'));
}

/**
 * Stamps diagonal watermark (if provided) and bottom-right QR card (if provided) on every given PDF page.
 */
export async function stampReportPages(
  pdfDoc: PDFDocument,
  pages: PDFPage[],
  options: { qrUrl?: string; watermarkText?: string }
): Promise<void> {
  if (!pages || pages.length === 0) {
    return;
  }

  let qrImage: PDFImage | null = null;
  const targetWidth = 46;
  let targetHeight = 0;
  const marginRight = 18;
  const marginBottom = 6;

  if (options.qrUrl) {
    const qrPngBytes = generateQrPngBytes(options.qrUrl);
    qrImage = await pdfDoc.embedPng(qrPngBytes);
    targetHeight = targetWidth * (qrImage.height / qrImage.width);
    const footerReserve = Math.ceil(targetHeight + marginBottom + 2);

    // Reserve clean bottom footer space so QR never overlaps bottom table rows/totals
    for (const page of pages) {
      try {
        const box = page.getCropBox();
        const rot = ((page.getRotation().angle % 360) + 360) % 360;
        if (rot === 0 && box.height > footerReserve * 3) {
          const scale = (box.height - footerReserve) / box.height;
          const tx = box.x * (1 - scale) + (box.width * (1 - scale)) / 2;
          const ty = box.y * (1 - scale) + footerReserve;
          page.scaleContent(scale, scale);
          page.translateContent(tx, ty);
          page.resetPosition();
        }
      } catch (scaleErr) {
        console.warn('ไม่สามารถปรับขอบล่างสำหรับ QR Code ได้:', scaleErr);
      }
    }
  }

  if (options.watermarkText) {
    const wmPngBytes = generateWatermarkPngBytes(options.watermarkText);
    const wmImage = await pdfDoc.embedPng(wmPngBytes);
    for (const page of pages) {
      const box = page.getCropBox();
      const wmSize = Math.min(box.width, box.height) * 0.92;
      const rot = ((page.getRotation().angle % 360) + 360) % 360;
      const rad = (rot * Math.PI) / 180;
      const half = wmSize / 2;
      const cx = box.x + box.width / 2;
      const cy = box.y + box.height / 2;
      const dx = half * Math.cos(rad) - half * Math.sin(rad);
      const dy = half * Math.sin(rad) + half * Math.cos(rad);
      page.drawImage(wmImage, {
        x: cx - dx,
        y: cy - dy,
        width: wmSize,
        height: wmSize,
        rotate: degrees(rot),
        opacity: 0.14,
        blendMode: BlendMode.Multiply
      });
    }
  }

  if (qrImage) {
    for (const page of pages) {
      const box = page.getCropBox();
      page.drawImage(qrImage, {
        x: box.x + box.width - targetWidth - marginRight,
        y: box.y + marginBottom,
        width: targetWidth,
        height: targetHeight
      });
    }
  }
}
