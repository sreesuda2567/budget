declare module 'pdfmake/src/qrEnc' {
  export interface QrRect {
    type: string;
    x: number;
    y: number;
    w: number;
    h: number;
    lineWidth: number;
    color: string;
  }

  export interface QrNode {
    qr: string;
    eccLevel?: 'L' | 'M' | 'Q' | 'H';
    fit?: number;
    foreground?: string;
    background?: string;
    _canvas?: QrRect[];
    _width?: number;
    _height?: number;
  }

  export function measure(node: QrNode): QrNode;
}
