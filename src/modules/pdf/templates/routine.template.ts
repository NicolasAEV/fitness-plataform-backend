import { Client } from '@modules/clients/entities/client.entity';
import { RoutineAssignment } from '@modules/routines/entities/routine-assignment.entity';
import { baseStyles } from './base.styles';
import { formatDate } from './utils/format-date.util';
import { generateClientInfoHtml } from './components/client-info.component';
import { generateCoachInfoHtml, CoachInfo } from './components/coach-info.component';
import { generateHeaderHtml } from './components/header.component';
import { generateFooterHtml } from './components/footer.component';

export function generateRoutineHtml(
  client: Client,
  assignment: RoutineAssignment,
  coach: CoachInfo,
): string {
  const routine = assignment.routine;
  const exercises = routine.exercises || [];

  const sortedExercises = [...exercises].sort(
    (a, b) => a.orderIndex - b.orderIndex,
  );

  const exercisesRows = sortedExercises
    .map(
      (exercise, index) => `
      <tr class="exercise-row">
        <td>${index + 1}</td>
        <td><strong>${exercise.name}</strong></td>
        <td>${exercise.sets}</td>
        <td>${exercise.repsScheme}</td>
        <td>${exercise.weight || '-'}</td>
        <td>${exercise.restSeconds || '-'}s</td>
        <td>${exercise.notes || '-'}</td>
      </tr>
    `,
    )
    .join('');

  const tags =
    routine.tags
      ?.map((tag) => `<span class="badge badge-purple">${tag}</span>`)
      .join('') || '';

  return `
    <!DOCTYPE html>
    <html lang="es">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Rutina - ${routine.title}</title>
      <style>${baseStyles}</style>
    </head>
    <body>
      <div class="container">
        ${generateHeaderHtml('💪', 'Plan de Entrenamiento Personalizado')}
        
        ${generateCoachInfoHtml(coach)}
        
        <div class="card">
          <h1>${routine.title}</h1>
          ${routine.description ? `<p class="description">${routine.description}</p>` : ''}
          
          <div style="margin-bottom: 16px;">
            <span class="badge badge-orange">${routine.type || 'General'}</span>
            ${routine.durationWeeks ? `<span class="badge badge-blue">${routine.durationWeeks} semanas</span>` : ''}
            ${tags}
          </div>
          
          <div class="date-info">
            <div class="date-item">
              <span>📅 Inicio:</span>
              <strong>${formatDate(assignment.startDate)}</strong>
            </div>
            ${
              assignment.endDate
                ? `
              <div class="date-item">
                <span>🏁 Fin:</span>
                <strong>${formatDate(assignment.endDate)}</strong>
              </div>
            `
                : ''
            }
            <div class="date-item">
              <span>📊 Estado:</span>
              <span class="badge badge-${assignment.status === 'ACTIVE' ? 'green' : 'orange'}">${assignment.status}</span>
            </div>
          </div>
        </div>
        
        ${generateClientInfoHtml(client)}
        
        <div class="card">
          <h2>Ejercicios</h2>
          ${
            exercises.length > 0
              ? `
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Ejercicio</th>
                  <th>Series</th>
                  <th>Reps</th>
                  <th>Peso</th>
                  <th>Descanso</th>
                  <th>Notas</th>
                </tr>
              </thead>
              <tbody>
                ${exercisesRows}
              </tbody>
            </table>
          `
              : '<p class="description">No hay ejercicios definidos para esta rutina.</p>'
          }
        </div>
        
        ${
          assignment.notes
            ? `
          <div class="card">
            <h2>Notas del Entrenador</h2>
            <div class="notes">${assignment.notes}</div>
          </div>
        `
            : ''
        }
        
        ${generateFooterHtml()}
      </div>
    </body>
    </html>
  `;
}
