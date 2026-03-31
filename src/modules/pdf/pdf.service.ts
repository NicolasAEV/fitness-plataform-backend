import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as puppeteer from 'puppeteer';
import { Client } from '@modules/clients/entities/client.entity';
import { User } from '@modules/auth/entities/user.entity';
import {
  RoutineAssignment,
  AssignmentStatus,
} from '@modules/routines/entities/routine-assignment.entity';
import {
  NutritionPlanAssignment,
  NutritionAssignmentStatus,
} from '@modules/nutrition/entities/nutrition-plan-assignment.entity';
import {
  generateRoutineHtml,
  generateNutritionPlanHtml,
  generateCombinedPlanHtml,
} from './templates';

@Injectable()
export class PdfService {
  constructor(
    @InjectRepository(Client)
    private readonly clientRepository: Repository<Client>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(RoutineAssignment)
    private readonly routineAssignmentRepository: Repository<RoutineAssignment>,
    @InjectRepository(NutritionPlanAssignment)
    private readonly nutritionAssignmentRepository: Repository<NutritionPlanAssignment>,
  ) {}

  private async generatePdf(html: string): Promise<Buffer> {
    const browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    });

    try {
      const page = await browser.newPage();
      await page.setContent(html, { waitUntil: 'networkidle0' });

      const pdfBuffer = await page.pdf({
        format: 'A4',
        printBackground: true,
      });

      return Buffer.from(pdfBuffer);
    } finally {
      await browser.close();
    }
  }

  async generateRoutinePdf(
    clientId: string,
    assignmentId: string,
    coachId: string,
  ): Promise<Buffer> {
    const client = await this.clientRepository.findOne({
      where: { id: clientId, coachId },
    });

    if (!client) {
      throw new NotFoundException('Cliente no encontrado');
    }

    const coach = await this.userRepository.findOne({
      where: { id: coachId },
    });

    if (!coach) {
      throw new NotFoundException('Coach no encontrado');
    }

    const assignment = await this.routineAssignmentRepository.findOne({
      where: { id: assignmentId, clientId },
      relations: ['routine', 'routine.exercises'],
    });

    if (!assignment) {
      throw new NotFoundException('Asignación de rutina no encontrada');
    }

    const coachInfo = {
      firstName: coach.firstName,
      lastName: coach.lastName,
      email: coach.email,
    };

    const html = generateRoutineHtml(client, assignment, coachInfo);
    return this.generatePdf(html);
  }

  async generateNutritionPlanPdf(
    clientId: string,
    assignmentId: string,
    coachId: string,
  ): Promise<Buffer> {
    const client = await this.clientRepository.findOne({
      where: { id: clientId, coachId },
    });

    if (!client) {
      throw new NotFoundException('Cliente no encontrado');
    }

    const coach = await this.userRepository.findOne({
      where: { id: coachId },
    });

    if (!coach) {
      throw new NotFoundException('Coach no encontrado');
    }

    const assignment = await this.nutritionAssignmentRepository.findOne({
      where: { id: assignmentId, clientId },
      relations: ['plan', 'plan.meals', 'plan.meals.foods'],
    });

    if (!assignment) {
      throw new NotFoundException(
        'Asignación de plan nutricional no encontrada',
      );
    }

    const coachInfo = {
      firstName: coach.firstName,
      lastName: coach.lastName,
      email: coach.email,
    };

    const html = generateNutritionPlanHtml(client, assignment, coachInfo);
    return this.generatePdf(html);
  }

  async generateCombinedPdf(
    clientId: string,
    coachId: string,
  ): Promise<Buffer> {
    const client = await this.clientRepository.findOne({
      where: { id: clientId, coachId },
    });

    if (!client) {
      throw new NotFoundException('Cliente no encontrado');
    }

    const coach = await this.userRepository.findOne({
      where: { id: coachId },
    });

    if (!coach) {
      throw new NotFoundException('Coach no encontrado');
    }

    const routineAssignments = await this.routineAssignmentRepository.find({
      where: { clientId, status: AssignmentStatus.ACTIVE },
      relations: ['routine', 'routine.exercises'],
      order: { startDate: 'DESC' },
    });

    const nutritionAssignments =
      await this.nutritionAssignmentRepository.find({
        where: { clientId, status: NutritionAssignmentStatus.ACTIVE },
        relations: ['plan', 'plan.meals', 'plan.meals.foods'],
        order: { startDate: 'DESC' },
      });

    const coachInfo = {
      firstName: coach.firstName,
      lastName: coach.lastName,
      email: coach.email,
    };

    const html = generateCombinedPlanHtml(
      client,
      routineAssignments,
      nutritionAssignments,
      coachInfo,
    );
    return this.generatePdf(html);
  }
}
