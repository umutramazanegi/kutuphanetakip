/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Generates an Excel (HTML XLS) file with professional design, color coding, and styling.
 * This is fully compatible with Microsoft Excel and LibreOffice, preserving Turkish characters perfectly.
 */
export function exportExcelStyled(title: string, headers: string[], rows: string[][], filename: string) {
  const dateStr = new Date().toLocaleDateString('tr-TR', { 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric', 
    hour: '2-digit', 
    minute: '2-digit' 
  });
  
  // HTML Template for beautiful Excel
  const html = `
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
<head>
<meta http-equiv="content-type" content="text/plain; charset=UTF-8"/>
<!--[if gte mso 9]><xml>
 <x:ExcelWorkbook>
  <x:ExcelWorksheets>
   <x:ExcelWorksheet>
    <x:Name>${title.substring(0, 30).replace(/[^a-zA-Z0-9 ÇĞİÖŞÜçğıöşü]/g, '')}</x:Name>
    <x:WorksheetOptions>
     <x:DisplayGridlines/>
    </x:WorksheetOptions>
   </x:ExcelWorksheet>
  </x:ExcelWorksheets>
 </x:ExcelWorkbook>
</xml><![endif]-->
<style>
  table { border-collapse: collapse; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; font-size: 11px; }
  th { background-color: #4f46e5; color: #ffffff; font-weight: bold; padding: 10px 14px; border: 1px solid #cbd5e1; text-align: left; font-size: 12px; }
  td { padding: 8px 14px; border: 1px solid #e2e8f0; color: #334155; }
  tr:nth-child(even) { background-color: #f8fafc; }
  .title-cell { font-size: 18px; font-weight: bold; color: #1e1b4b; padding: 20px 10px 5px 10px; font-family: 'Segoe UI', Tahoma, Geneva, sans-serif; }
  .subtitle-cell { font-size: 11px; color: #475569; padding: 0 10px 20px 10px; font-family: 'Segoe UI', Tahoma, Geneva, sans-serif; }
</style>
</head>
<body>
  <table>
    <thead>
      <tr>
        <th colspan="${headers.length}" class="title-cell" style="background-color: transparent; border: none; text-align: left;">
          ${title.toUpperCase()}
        </th>
      </tr>
      <tr>
        <th colspan="${headers.length}" class="subtitle-cell" style="background-color: transparent; border: none; text-align: left;">
          Oluşturulma Tarihi: ${dateStr} | Toplam Kayıt: ${rows.length} | Kütüphane Takip Otomasyonu
        </th>
      </tr>
      <tr>
        ${headers.map(h => `<th style="background-color: #4f46e5; color: #ffffff; font-weight: bold; padding: 10px 14px; border: 1px solid #cbd5e1; text-align: left;">${h}</th>`).join('')}
      </tr>
    </thead>
    <tbody>
      ${rows.map(row => `
        <tr>
          ${row.map(cell => {
            const val = cell !== null && cell !== undefined ? cell.toString() : '';
            const safeVal = val.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
            return `<td style="padding: 8px 14px; border: 1px solid #e2e8f0; color: #334155;">${safeVal}</td>`;
          }).join('')}
        </tr>
      `).join('')}
    </tbody>
  </table>
</body>
</html>
  `;

  const blob = new Blob(["\uFEFF" + html], { type: 'application/vnd.ms-excel;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename.endsWith('.xls') ? filename : filename + '.xls');
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
