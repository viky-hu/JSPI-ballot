declare module "@/lib/vendor/qrcode-generator.cjs" {
  type ErrorCorrectionLevel = "L" | "M" | "Q" | "H";

  interface QRCodeInstance {
    addData(data: string, mode?: string): void;
    make(): void;
    getModuleCount(): number;
    isDark(row: number, col: number): boolean;
  }

  function qrcode(
    typeNumber: number,
    errorCorrectionLevel: ErrorCorrectionLevel,
  ): QRCodeInstance;

  export = qrcode;
}
