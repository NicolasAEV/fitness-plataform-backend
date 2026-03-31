import { formatDate } from '../utils/format-date.util';

export function generateFooterHtml(): string {
  return `
    <div class="footer">
      <p>Documento generado el ${formatDate(new Date())}</p>
      <p style="margin-top: 8px;">© FitnessPro - Plataforma de Entrenamiento Personal</p>
    </div>
  `;
}
