import { PlanType } from '../dto/generate-plan.dto';
import {
  ChatProperties,
  TRAINING_GOALS,
  NUTRITION_PACES,
  TrainingGoalKey,
  NutritionPaceKey,
} from '../properties/chat-properties.properties';

const SEPARATOR = '═══════════════════════════════════════════════════';

export class ContextBuilder {
  static buildTrainingGoalContext(goal: string): string {
    const goalInfo =
      TRAINING_GOALS[goal as TrainingGoalKey] || TRAINING_GOALS.volume;

    return `
${SEPARATOR}
${goalInfo.title}
${SEPARATOR}

${goalInfo.description}

IMPORTANTE:
- Diseña la rutina específicamente para este objetivo
- Ajusta volumen, intensidad y frecuencia según el objetivo
- Selecciona ejercicios apropiados para el objetivo
`;
  }

  static buildNutritionPaceContext(pace: string): string {
    const paceInfo =
      NUTRITION_PACES[pace as NutritionPaceKey] || NUTRITION_PACES.moderate;

    return `
${SEPARATOR}
${paceInfo.title}
${SEPARATOR}

${paceInfo.description}

IMPORTANTE:
- Ajusta el plan calórico según el ritmo especificado
- Mantén la distribución de macronutrientes apropiada
- Asegura que el plan sea sostenible y saludable
`;
  }

  static buildClientContext(client: any): string {
    const parts: string[] = [
      SEPARATOR,
      'INFORMACIÓN COMPLETA DEL CLIENTE',
      SEPARATOR,
      '',
    ];

    this.addPersonalData(parts, client);
    this.addGoals(parts, client);
    this.addMedicalNotes(parts, client);
    this.addProgressHistory(parts, client);
    this.addActiveRoutines(parts, client);
    this.addCompletedRoutines(parts, client);
    this.addActiveNutritionPlans(parts, client);
    this.addCompletedNutritionPlans(parts, client);

    parts.push('', SEPARATOR, ChatProperties.CLIENT_CONTEXT_INSTRUCTIONS, '');

    return parts.join('\n');
  }

  static buildPlanContext(plan: any, planType: PlanType): string {
    const parts: string[] = [
      SEPARATOR,
      `${planType === PlanType.ROUTINE ? 'RUTINA' : 'PLAN NUTRICIONAL'} ACTUAL`,
      SEPARATOR,
      '',
    ];

    if (planType === PlanType.ROUTINE) {
      this.addRoutineContext(parts, plan);
    } else {
      this.addNutritionContext(parts, plan);
    }

    parts.push('', SEPARATOR, '');

    return parts.join('\n');
  }

  private static addPersonalData(parts: string[], client: any): void {
    const items: string[] = [
      'DATOS PERSONALES:',
      `   • Nombre: ${client.firstName} ${client.lastName}`,
    ];

    if (client.dateOfBirth) {
      const age = this.calculateAge(new Date(client.dateOfBirth));
      items.push(`   • Edad: ${age} años`);
    }

    if (client.height) {
      items.push(`   • Altura: ${client.height} cm`);
    }
    if (client.weight) {
      items.push(`   • Peso actual: ${client.weight} kg`);
    }

    parts.push(...items);
  }

  private static addGoals(parts: string[], client: any): void {
    if (!client.goals) return;
    parts.push('', 'OBJETIVOS Y METAS:', `   ${client.goals}`);
  }

  private static addMedicalNotes(parts: string[], client: any): void {
    if (!client.medicalNotes) return;
    parts.push(
      '',
      'NOTAS MÉDICAS / RESTRICCIONES:',
      `   ${client.medicalNotes}`,
    );
  }

  private static addProgressHistory(parts: string[], client: any): void {
    if (!client.progressRecords?.length) return;

    parts.push('', 'HISTORIAL DE PROGRESO (últimas 5 mediciones):');

    const recentProgress = [...client.progressRecords]
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 5);

    recentProgress.forEach((record: any) => {
      const date = new Date(record.date).toLocaleDateString('es-ES');
      const recordItems: string[] = [
        `   • ${date}:`,
        ...(record.weight ? [`     - Peso: ${record.weight} kg`] : []),
        ...(record.bodyFat
          ? [`     - Grasa corporal: ${record.bodyFat}%`]
          : []),
        ...(record.muscleMass
          ? [`     - Masa muscular: ${record.muscleMass} kg`]
          : []),
        ...(record.chest ? [`     - Pecho: ${record.chest} cm`] : []),
        ...(record.waist ? [`     - Cintura: ${record.waist} cm`] : []),
        ...(record.hips ? [`     - Cadera: ${record.hips} cm`] : []),
        ...(record.arms ? [`     - Brazos: ${record.arms} cm`] : []),
        ...(record.legs ? [`     - Piernas: ${record.legs} cm`] : []),
      ];
      parts.push(...recordItems);
    });

    if (recentProgress.length >= 2) {
      const weightChange =
        recentProgress[0].weight - (recentProgress.at(-1)?.weight ?? 0);
      const trend = this.calculateWeightTrend(weightChange);
      parts.push(
        `   → Tendencia: Peso ${trend} (${Math.abs(weightChange).toFixed(1)} kg)`,
      );
    }
  }

  private static addActiveRoutines(parts: string[], client: any): void {
    if (!client.routineAssignments?.length) return;

    const activeRoutines = client.routineAssignments.filter(
      (a: any) => a.status === 'ACTIVE',
    );
    if (!activeRoutines.length) return;

    parts.push('', 'RUTINAS ACTIVAS ACTUALES:');

    activeRoutines.forEach((assignment: any) => {
      const startDate = new Date(assignment.startDate).toLocaleDateString(
        'es-ES',
      );
      const routineItems: string[] = [
        `   • ${assignment.routine?.title || 'Rutina sin título'}`,
        `     - Inicio: ${startDate}`,
      ];
      if (assignment.routine?.type)
        routineItems.push(`     - Tipo: ${assignment.routine.type}`);
      if (assignment.routine?.durationWeeks) {
        routineItems.push(
          `     - Duración: ${assignment.routine.durationWeeks} semanas`,
        );
      }
      if (assignment.routine?.description) {
        routineItems.push(
          `     - Descripción: ${assignment.routine.description}`,
        );
      }

      if (assignment.routine?.exercises?.length) {
        routineItems.push(
          `     - Ejercicios (${assignment.routine.exercises.length} total):`,
        );
        const exerciseSummary = assignment.routine.exercises
          .slice(0, 5)
          .map((ex: any) => `${ex.name} (${ex.sets}x${ex.repsScheme})`)
          .join(', ');
        routineItems.push(
          `       ${exerciseSummary}${assignment.routine.exercises.length > 5 ? '...' : ''}`,
        );
      }

      if (assignment.notes)
        routineItems.push(`     - Notas: ${assignment.notes}`);
      parts.push(...routineItems);
    });
  }

  private static addCompletedRoutines(parts: string[], client: any): void {
    if (!client.routineAssignments?.length) return;

    const completedRoutines = client.routineAssignments
      .filter((a: any) => a.status === 'COMPLETED')
      .sort(
        (a: any, b: any) =>
          new Date(b.endDate).getTime() - new Date(a.endDate).getTime(),
      )
      .slice(0, 3);

    if (!completedRoutines.length) return;

    parts.push('', 'RUTINAS COMPLETADAS RECIENTEMENTE:');

    completedRoutines.forEach((assignment: any) => {
      const endDate = new Date(assignment.endDate).toLocaleDateString('es-ES');
      parts.push(
        `   • ${assignment.routine?.title || 'Rutina sin título'} (finalizada: ${endDate})`,
      );
      if (assignment.routine?.description) {
        parts.push(`     - Descripción: ${assignment.routine.description}`);
      }
      if (assignment.routine?.exercises?.length) {
        parts.push(
          `     - Total ejercicios: ${assignment.routine.exercises.length}`,
        );
      }
    });
  }

  private static addActiveNutritionPlans(parts: string[], client: any): void {
    if (!client.nutritionPlanAssignments?.length) return;

    const activePlans = client.nutritionPlanAssignments.filter(
      (a: any) => a.status === 'ACTIVE',
    );
    if (!activePlans.length) return;

    parts.push('', 'PLANES NUTRICIONALES ACTIVOS:');

    activePlans.forEach((assignment: any) => {
      const startDate = new Date(assignment.startDate).toLocaleDateString(
        'es-ES',
      );
      parts.push(
        `   • ${assignment.plan?.title || 'Plan sin título'}`,
        `     - Inicio: ${startDate}`,
      );
      if (assignment.plan?.description)
        parts.push(`     - Descripción: ${assignment.plan.description}`);
      if (assignment.plan?.targetCalories) {
        parts.push(
          `     - Calorías objetivo: ${assignment.plan.targetCalories} kcal/día`,
        );
      }
      if (assignment.plan?.macros) {
        const { protein, carbs, fats } = assignment.plan.macros;
        parts.push(
          `     - Macros: ${protein}g proteína, ${carbs}g carbohidratos, ${fats}g grasas`,
        );
      }
      if (assignment.plan?.meals?.length) {
        parts.push(`     - Comidas diarias: ${assignment.plan.meals.length}`);
        const mealTypes = assignment.plan.meals
          .map((m: any) => m.type || m.name)
          .join(', ');
        parts.push(`     - Tipos: ${mealTypes}`);
      }
      if (assignment.notes) parts.push(`     - Notas: ${assignment.notes}`);
    });
  }

  private static addCompletedNutritionPlans(
    parts: string[],
    client: any,
  ): void {
    if (!client.nutritionPlanAssignments?.length) return;

    const completedPlans = client.nutritionPlanAssignments
      .filter((a: any) => a.status === 'COMPLETED')
      .sort(
        (a: any, b: any) =>
          new Date(b.endDate).getTime() - new Date(a.endDate).getTime(),
      )
      .slice(0, 3);

    if (!completedPlans.length) return;

    parts.push('', 'PLANES NUTRICIONALES COMPLETADOS RECIENTEMENTE:');

    completedPlans.forEach((assignment: any) => {
      const endDate = new Date(assignment.endDate).toLocaleDateString('es-ES');
      parts.push(
        `   • ${assignment.plan?.title || 'Plan sin título'} (finalizado: ${endDate})`,
      );
      if (assignment.plan?.targetCalories) {
        parts.push(
          `     - Calorías: ${assignment.plan.targetCalories} kcal/día`,
        );
      }
      if (assignment.plan?.macros) {
        const { protein, carbs, fats } = assignment.plan.macros;
        parts.push(`     - Macros: ${protein}g P, ${carbs}g C, ${fats}g G`);
      }
    });
  }

  private static addRoutineContext(parts: string[], plan: any): void {
    parts.push(`Título: ${plan.title}`);
    parts.push(`Descripción: ${plan.description || 'Sin descripción'}`);
    parts.push(`Tipo: ${plan.type || 'No especificado'}`);
    if (plan.durationWeeks)
      parts.push(`Duración: ${plan.durationWeeks} semanas`);
    parts.push('');
    parts.push('EJERCICIOS:');

    if (plan.exercises?.length) {
      plan.exercises.forEach((ex: any, index: number) => {
        parts.push(`\n${index + 1}. ${ex.name}`);
        parts.push(`   - Series: ${ex.sets}`);
        parts.push(`   - Repeticiones: ${ex.repsScheme}`);
        if (ex.weight) parts.push(`   - Peso: ${ex.weight}`);
        if (ex.restSeconds) parts.push(`   - Descanso: ${ex.restSeconds}s`);
        if (ex.muscleGroups?.length) {
          parts.push(`   - Grupos musculares: ${ex.muscleGroups.join(', ')}`);
        }
        if (ex.notes) parts.push(`   - Notas: ${ex.notes}`);
      });
    }
  }

  private static addNutritionContext(parts: string[], plan: any): void {
    parts.push(`Título: ${plan.title}`);
    parts.push(`Descripción: ${plan.description || 'Sin descripción'}`);
    if (plan.targetCalories)
      parts.push(`Calorías objetivo: ${plan.targetCalories} kcal/día`);
    if (plan.macros) {
      const { protein, carbs, fats } = plan.macros;
      parts.push(
        `Macros: ${protein}g proteína, ${carbs}g carbohidratos, ${fats}g grasas`,
      );
    }
    if (plan.dietaryRestrictions?.length) {
      parts.push(`Restricciones: ${plan.dietaryRestrictions.join(', ')}`);
    }
    parts.push('');
    parts.push('COMIDAS:');

    if (plan.meals?.length) {
      plan.meals.forEach((meal: any, index: number) => {
        parts.push(`\n${index + 1}. ${meal.name} (${meal.type})`);
        if (meal.suggestedTime)
          parts.push(`   Hora sugerida: ${meal.suggestedTime}`);
        if (meal.foods?.length) {
          parts.push('   Alimentos:');
          meal.foods.forEach((food: any) => {
            parts.push(`     - ${food.name}: ${food.quantity}${food.unit}`);
            if (food.calories) parts.push(`       (${food.calories} kcal)`);
          });
        }
        if (meal.notes) parts.push(`   Notas: ${meal.notes}`);
      });
    }
  }

  private static calculateAge(birthDate: Date): number {
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();

    if (
      monthDiff < 0 ||
      (monthDiff === 0 && today.getDate() < birthDate.getDate())
    ) {
      age--;
    }

    return age;
  }

  private static calculateWeightTrend(weightChange: number): string {
    if (weightChange > 0) {
      return 'aumentando';
    }
    if (weightChange < 0) {
      return 'disminuyendo';
    }
    return 'estable';
  }
}
