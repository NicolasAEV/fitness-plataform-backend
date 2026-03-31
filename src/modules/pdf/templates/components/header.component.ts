export function generateHeaderHtml(icon: string, subtitle: string): string {
  return `
    <div class="header">
      <div class="logo">${icon} FitnessPro</div>
      <div class="subtitle">${subtitle}</div>
    </div>
  `;
}
