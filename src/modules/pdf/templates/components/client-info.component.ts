import { Client } from '@modules/clients/entities/client.entity';

export function generateClientInfoHtml(client: Client): string {
  return `
    <div class="card">
      <h2>Datos del Cliente</h2>
      <div class="client-info">
        <div class="info-item">
          <div class="info-label">Nombre</div>
          <div class="info-value">${client.firstName} ${client.lastName}</div>
        </div>
        <div class="info-item">
          <div class="info-label">Email</div>
          <div class="info-value">${client.email}</div>
        </div>
        ${
          client.height
            ? `
          <div class="info-item">
            <div class="info-label">Altura</div>
            <div class="info-value">${client.height} cm</div>
          </div>
        `
            : ''
        }
        ${
          client.weight
            ? `
          <div class="info-item">
            <div class="info-label">Peso</div>
            <div class="info-value">${client.weight} kg</div>
          </div>
        `
            : ''
        }
      </div>
      ${
        client.goals
          ? `
        <div class="info-item" style="margin-top: 8px;">
          <div class="info-label">Objetivos</div>
          <div class="info-value">${client.goals}</div>
        </div>
      `
          : ''
      }
    </div>
  `;
}
