import { Client } from '@modules/clients/entities/client.entity';
import { RoutineAssignment } from '@modules/routines/entities/routine-assignment.entity';
import { NutritionPlanAssignment } from '@modules/nutrition/entities/nutrition-plan-assignment.entity';
import { baseStyles } from './base.styles';
import { formatDate } from './utils/format-date.util';
import { calculateMacroPercentages } from './utils/macro-percentages.util';
import { generateClientInfoHtml } from './components/client-info.component';
import { generateCoachInfoHtml, CoachInfo } from './components/coach-info.component';
import { generateHeaderHtml } from './components/header.component';
import { generateFooterHtml } from './components/footer.component';

function generateRoutineSection(routineAssignment: RoutineAssignment): string {
  const routine = routineAssignment.routine;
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
    <div class="card" style="page-break-inside: avoid;">
      <h2>🏋️ Rutina de Entrenamiento</h2>
      <h3 style="color: #f8fafc; margin-bottom: 8px;">${routine.title}</h3>
      ${routine.description ? `<p class="description">${routine.description}</p>` : ''}
      
      <div style="margin: 16px 0;">
        <span class="badge badge-orange">${routine.type || 'General'}</span>
        ${routine.durationWeeks ? `<span class="badge badge-blue">${routine.durationWeeks} semanas</span>` : ''}
        ${tags}
      </div>
      
      <div class="date-info" style="margin-bottom: 16px;">
        <div class="date-item">
          <span>📅 Inicio:</span>
          <strong>${formatDate(routineAssignment.startDate)}</strong>
        </div>
        ${
          routineAssignment.endDate
            ? `
          <div class="date-item">
            <span>🏁 Fin:</span>
            <strong>${formatDate(routineAssignment.endDate)}</strong>
          </div>
        `
            : ''
        }
      </div>
      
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
          : '<p class="description">No hay ejercicios definidos.</p>'
      }
      
      ${routineAssignment.notes ? `<div class="notes" style="margin-top: 16px;">${routineAssignment.notes}</div>` : ''}
    </div>
  `;
}

function generateNutritionSection(
  nutritionAssignment: NutritionPlanAssignment,
): string {
  const plan = nutritionAssignment.plan;
  const meals = plan.meals || [];
  const sortedMeals = [...meals].sort((a, b) => a.orderIndex - b.orderIndex);

  const mealsHtml = sortedMeals
    .map(
      (meal) => `
      <div class="meal-card">
        <div class="meal-header">
          <span class="meal-name">${meal.name}</span>
          ${meal.suggestedTime ? `<span class="meal-time">🕐 ${meal.suggestedTime}</span>` : ''}
        </div>
        ${
          meal.foods && meal.foods.length > 0
            ? `
          <table>
            <thead>
              <tr>
                <th>Alimento</th>
                <th>Cantidad</th>
                <th>Calorías</th>
                <th>P</th>
                <th>C</th>
                <th>G</th>
              </tr>
            </thead>
            <tbody>
              ${meal.foods
                .map(
                  (food) => `
                <tr>
                  <td><strong>${food.name}</strong></td>
                  <td>${food.quantity} ${food.unit}</td>
                  <td>${food.calories || 0}</td>
                  <td>${food.macros?.protein || 0}g</td>
                  <td>${food.macros?.carbs || 0}g</td>
                  <td>${food.macros?.fats || 0}g</td>
                </tr>
              `,
                )
                .join('')}
            </tbody>
          </table>
        `
            : '<p class="description">No hay alimentos definidos.</p>'
        }
        ${meal.notes ? `<div class="notes" style="margin-top: 8px; font-size: 12px;">${meal.notes}</div>` : ''}
      </div>
    `,
    )
    .join('');

  const restrictions =
    plan.dietaryRestrictions
      ?.map((r) => `<span class="badge badge-orange">${r}</span>`)
      .join('') || '';

  const macroPercentages = calculateMacroPercentages(
    plan.macros?.protein || 0,
    plan.macros?.carbs || 0,
    plan.macros?.fats || 0,
    plan.targetCalories || 0,
  );

  return `
    <div class="card" style="page-break-before: always;">
      <h2>🥗 Plan Nutricional</h2>
      <h3 style="color: #f8fafc; margin-bottom: 8px;">${plan.title}</h3>
      ${plan.description ? `<p class="description">${plan.description}</p>` : ''}
      
      ${restrictions ? `<div style="margin: 16px 0;">${restrictions}</div>` : ''}
      
      <div class="date-info" style="margin-bottom: 16px;">
        <div class="date-item">
          <span>📅 Inicio:</span>
          <strong>${formatDate(nutritionAssignment.startDate)}</strong>
        </div>
        ${
          nutritionAssignment.endDate
            ? `
          <div class="date-item">
            <span>🏁 Fin:</span>
            <strong>${formatDate(nutritionAssignment.endDate)}</strong>
          </div>
        `
            : ''
        }
      </div>
      
      <div class="macros-grid">
        <div class="macro-card">
          <div class="macro-value calories">${plan.targetCalories || 0}</div>
          <div class="macro-label">Calorías</div>
        </div>
        <div class="macro-card">
          <div class="macro-value protein">${plan.macros?.protein || 0}g</div>
          <div class="macro-label">Proteína (${macroPercentages.protein}%)</div>
        </div>
        <div class="macro-card">
          <div class="macro-value carbs">${plan.macros?.carbs || 0}g</div>
          <div class="macro-label">Carbos (${macroPercentages.carbs}%)</div>
        </div>
        <div class="macro-card">
          <div class="macro-value fats">${plan.macros?.fats || 0}g</div>
          <div class="macro-label">Grasas (${macroPercentages.fats}%)</div>
        </div>
      </div>
    </div>
    
    <div class="card">
      <h2>Plan de Comidas</h2>
      ${meals.length > 0 ? mealsHtml : '<p class="description">No hay comidas definidas.</p>'}
      
      ${nutritionAssignment.notes ? `<div class="notes" style="margin-top: 16px;">${nutritionAssignment.notes}</div>` : ''}
    </div>
  `;
}

export function generateCombinedPlanHtml(
  client: Client,
  routineAssignments: RoutineAssignment[],
  nutritionAssignments: NutritionPlanAssignment[],
  coach: CoachInfo,
): string {
  const routineSections =
    routineAssignments && routineAssignments.length > 0
      ? routineAssignments
          .filter((assignment) => assignment.routine)
          .map((assignment, index) => {
            const pageBreak = index > 0 ? 'style="page-break-before: always;"' : '';
            return `<div ${pageBreak}>${generateRoutineSection(assignment)}</div>`;
          })
          .join('')
      : '<div class="card"><h2>🏋️ Rutinas de Entrenamiento</h2><p class="description">No hay rutinas activas asignadas.</p></div>';

  const nutritionSections =
    nutritionAssignments && nutritionAssignments.length > 0
      ? nutritionAssignments
          .filter((assignment) => assignment.plan)
          .map((assignment) => generateNutritionSection(assignment))
          .join('')
      : '<div class="card" style="page-break-before: always;"><h2>🥗 Planes Nutricionales</h2><p class="description">No hay planes nutricionales activos asignados.</p></div>';

  return `
    <!DOCTYPE html>
    <html lang="es">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Plan Completo - ${client.firstName} ${client.lastName}</title>
      <style>${baseStyles}</style>
    </head>
    <body>
      <div class="container">
        ${generateHeaderHtml('💪', 'Plan Integral de Entrenamiento y Nutrición')}

        ${generateCoachInfoHtml(coach)}

        ${generateClientInfoHtml(client)}

        ${routineSections}

        ${nutritionSections}

        ${generateFooterHtml()}
      </div>
    </body>
    </html>
  `;
}
