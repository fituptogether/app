/** Número do produto dentro do código. Os QR de produto trazem-no num endereço do tipo /01/0560… */
export function productCode(v) {
  if (/^\d{8,14}$/.test(v)) return v;
  const m = v.match(/\/01\/(\d{8,14})/) || v.match(/\(01\)(\d{14})/) || v.match(/^01(\d{14})/) || v.match(/[?&/=](\d{13})(?:\D|$)/);
  return m ? m[1].replace(/^0(?=\d{13}$)/, "") : null;
}
