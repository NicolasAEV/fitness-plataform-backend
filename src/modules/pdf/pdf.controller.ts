import {
  Controller,
  Get,
  Param,
  Res,
  UseGuards,
  Request,
} from '@nestjs/common';
import { Response } from 'express';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '@modules/auth/guards/jwt-auth.guard';
import { PdfService } from './pdf.service';

@ApiTags('PDF Export')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('pdf')
export class PdfController {
  constructor(private readonly pdfService: PdfService) {}

  @Get('clients/:clientId/routines/:assignmentId')
  @ApiOperation({ summary: 'Exportar rutina asignada a PDF' })
  async exportRoutinePdf(
    @Param('clientId') clientId: string,
    @Param('assignmentId') assignmentId: string,
    @Request() req,
    @Res() res: Response,
  ): Promise<void> {
    const pdfBuffer = await this.pdfService.generateRoutinePdf(
      clientId,
      assignmentId,
      req.user.userId,
    );

    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="rutina-${assignmentId}.pdf"`,
      'Content-Length': pdfBuffer.length,
    });

    res.end(pdfBuffer);
  }

  @Get('clients/:clientId/nutrition/:assignmentId')
  @ApiOperation({ summary: 'Exportar plan nutricional asignado a PDF' })
  async exportNutritionPlanPdf(
    @Param('clientId') clientId: string,
    @Param('assignmentId') assignmentId: string,
    @Request() req,
    @Res() res: Response,
  ): Promise<void> {
    const pdfBuffer = await this.pdfService.generateNutritionPlanPdf(
      clientId,
      assignmentId,
      req.user.userId,
    );

    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="plan-nutricional-${assignmentId}.pdf"`,
      'Content-Length': pdfBuffer.length,
    });

    res.end(pdfBuffer);
  }

  @Get('clients/:clientId/combined')
  @ApiOperation({
    summary: 'Exportar plan completo (rutina + nutrición) a PDF',
  })
  async exportCombinedPdf(
    @Param('clientId') clientId: string,
    @Request() req,
    @Res() res: Response,
  ): Promise<void> {
    const pdfBuffer = await this.pdfService.generateCombinedPdf(
      clientId,
      req.user.userId,
    );

    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="plan-completo-${clientId}.pdf"`,
      'Content-Length': pdfBuffer.length,
    });

    res.end(pdfBuffer);
  }
}
