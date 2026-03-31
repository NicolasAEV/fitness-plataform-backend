import { Client } from '@modules/clients/entities/client.entity';
import { NutritionPlanAssignment } from '@modules/nutrition/entities/nutrition-plan-assignment.entity';
import { baseStyles } from './base.styles';
import { formatDate } from './utils/format-date.util';
import { calculateMacroPercentages } from './utils/macro-percentages.util';
import { generateClientInfoHtml } from './components/client-info.component';
import { generateCoachInfoHtml, CoachInfo } from './components/coach-info.component';
import { generateHeaderHtml } from './components/header.component';
import { generateFooterHtml } from './components/footer.component';

export function generateNutritionPlanHtml(
  client: Client,
  assignment: NutritionPlanAssignment,
  coach: CoachInfo,
): string {
  const plan = assignment.plan;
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
                <th>Proteína</th>
                <th>Carbos</th>
                <th>Grasas</th>
              </tr>
            </thead>
            <tbody>
              ${meal.foods
                .map(
                  (food) => `
                <tr>
                  <td><strong>${food.name}</strong></td>
                  <td>${food.quantity} ${food.unit}</td>
                  <td>${food.calories || 0} kcal</td>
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
            : '<p class="description">No hay alimentos definidos para esta comida.</p>'
        }
        ${meal.notes ? `<div class="notes" style="margin-top: 12px;">${meal.notes}</div>` : ''}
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
    <!DOCTYPE html>
    <html lang="es">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Plan Nutricional - ${plan.title}</title>
      <style>${baseStyles}</style>
    </head>
    <body>
      <div class="container">
        ${generateHeaderHtml('🥗', 'Plan Nutricional Personalizado')}
        
        ${generateCoachInfoHtml(coach)}
        
        <div class="card">
          <h1>${plan.title}</h1>
          ${plan.description ? `<p class="description">${plan.description}</p>` : ''}
          
          ${restrictions ? `<div style="margin-bottom: 16px;">${restrictions}</div>` : ''}
          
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
        
        <div class="card">
          <h2>Objetivos Nutricionales</h2>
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
              <div class="macro-label">Carbohidratos (${macroPercentages.carbs}%)</div>
            </div>
            <div class="macro-card">
              <div class="macro-value fats">${plan.macros?.fats || 0}g</div>
              <div class="macro-label">Grasas (${macroPercentages.fats}%)</div>
            </div>
          </div>
        </div>
        
        ${generateClientInfoHtml(client)}
        
        <div class="card">
          <h2>Plan de Comidas</h2>
          ${meals.length > 0 ? mealsHtml : '<p class="description">No hay comidas definidas para este plan.</p>'}
        </div>
        
        ${
          assignment.notes
            ? `
          <div class="card">
            <h2>Notas del Nutricionista</h2>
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
