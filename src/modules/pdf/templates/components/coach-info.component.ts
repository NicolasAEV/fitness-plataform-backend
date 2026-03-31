export interface CoachInfo {
  firstName: string;
  lastName: string;
  email?: string;
}

export function generateCoachInfoHtml(coach: CoachInfo): string {
  return `
    <div class="card">
      <h2>Tu Entrenador</h2>
      <div class="info-item">
        <div class="info-label">Nombre</div>
        <div class="info-value">${coach.firstName} ${coach.lastName}</div>
      </div>
      ${
        coach.email
          ? `
        <div class="info-item" style="margin-top: 12px;">
          <div class="info-label">Contacto</div>
          <div class="info-value">${coach.email}</div>
        </div>
      `
          : ''
      }
    </div>
  `;
}
