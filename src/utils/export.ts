/** Utilitários de exportação (CSV, JSON) — o PDF fica em utils/pdf.ts e é carregado sob demanda. */

/**
 * Evita "injeção de fórmula": planilhas executam células que começam com = + - @.
 * Prefixamos com apóstrofo para que sejam tratadas como texto.
 */
export function sanitizeCsvText(value: string): string {
  return /^[=+\-@\t\r]/.test(value) ? `'${value}` : value
}

function escapeCell(value: string): string {
  return /[";\n\r]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value
}

/** CSV no padrão brasileiro: separador ";", BOM UTF-8 (o Excel abre os acentos corretamente). */
export function toCSV(rows: ReadonlyArray<ReadonlyArray<string | number>>): string {
  const body = rows
    .map((row) => row.map((cell) => escapeCell(String(cell))).join(';'))
    .join('\r\n')
  return `﻿${body}\r\n`
}

/** 123456 → "1234,56" (decimal com vírgula, sem milhar — formato aceito por Excel/Sheets pt-BR). */
export function centsToCsvNumber(cents: number): string {
  const sign = cents < 0 ? '-' : ''
  const abs = Math.abs(cents)
  const int = Math.floor(abs / 100)
  const frac = String(abs % 100).padStart(2, '0')
  return `${sign}${int},${frac}`
}

export function downloadFile(filename: string, content: string | Blob, mime: string): void {
  const blob = content instanceof Blob ? content : new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
