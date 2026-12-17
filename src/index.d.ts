export declare const LOGICAL_MAP: Readonly<Record<string, string>>;

export declare function toLogicalCss(cssText: string): string;

export interface RtlIssue {
  property: string;
  value: string;
  suggestion: string;
  line: number;
}
export declare function auditRtlCss(cssText: string): RtlIssue[];

export declare function flipCss(cssText: string): string;
export declare function convertDeclaration(
  property: string,
  value: string,
): Record<string, string>;

export declare function isLogicalProperty(prop: string): boolean;

export declare function cssDirectionForLocale(locale: string): "rtl" | "ltr";

declare const rtlCssKit: {
  LOGICAL_MAP: typeof LOGICAL_MAP;
  toLogicalCss: typeof toLogicalCss;
  auditRtlCss: typeof auditRtlCss;
  flipCss: typeof flipCss;
  isLogicalProperty: typeof isLogicalProperty;
  cssDirectionForLocale: typeof cssDirectionForLocale;
  convertDeclaration: typeof convertDeclaration;
};
export default rtlCssKit;
