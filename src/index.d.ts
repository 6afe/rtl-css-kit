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

export declare const TAILWIND_LOGICAL_PREFIXES: Readonly<Record<string, string>>;
export declare function toLogicalTailwind(classes: string): string;
export declare function toLogicalTailwind(classes: string[]): string[];

export declare function physicalToLogicalProperty(prop: string): string | null;

export type StyleObject = Record<string, string | number | null | undefined>;
export declare function toLogicalStyle(style: StyleObject): StyleObject;
export declare function flipStyle(style: StyleObject): StyleObject;

declare const ittijah: {
  LOGICAL_MAP: typeof LOGICAL_MAP;
  toLogicalCss: typeof toLogicalCss;
  auditRtlCss: typeof auditRtlCss;
  flipCss: typeof flipCss;
  isLogicalProperty: typeof isLogicalProperty;
  cssDirectionForLocale: typeof cssDirectionForLocale;
  convertDeclaration: typeof convertDeclaration;
  TAILWIND_LOGICAL_PREFIXES: typeof TAILWIND_LOGICAL_PREFIXES;
  toLogicalTailwind: typeof toLogicalTailwind;
  physicalToLogicalProperty: typeof physicalToLogicalProperty;
  toLogicalStyle: typeof toLogicalStyle;
  flipStyle: typeof flipStyle;
};
export default ittijah;
