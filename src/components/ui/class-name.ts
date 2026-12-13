export function uiClass(base: string, className?: string) {
  return className ? `${base} ${className}` : base;
}
