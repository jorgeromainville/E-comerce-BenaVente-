import { ConfigService } from '@nestjs/config';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { Role } from '../generated/prisma/client.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import type { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface.js';
import { EnvVars } from '../config/env.validation.js';
import { MockpayWebhookDto } from './dto/mockpay.dto.js';
import { PaymentsService } from './payments.service.js';

function renderPage(
  title: string,
  message: string,
  tone: 'ok' | 'warn',
  webUrl: string,
): string {
  const color = tone === 'ok' ? '#16a34a' : '#f59e0b';
  const icon = tone === 'ok' ? '✓' : '!';

  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title} — MockPay</title>
<style>
  *{box-sizing:border-box}
  body{margin:0;min-height:100vh;display:grid;place-items:center;background:#f5f1e8;color:#121826;font-family:system-ui,Segoe UI,sans-serif;padding:24px}
  .card{max-width:540px;width:100%;padding:40px;border-radius:20px;background:#fffdf8;border:1px solid #e3dccf;text-align:center;box-shadow:0 18px 50px rgba(18,24,38,.08)}
  .dot{width:60px;height:60px;border-radius:50%;display:grid;place-items:center;margin:0 auto 20px;background:${color}22;color:${color};font-size:30px;font-weight:700}
  h1{font-size:24px;margin:0 0 12px;font-family:Georgia,serif}
  p{color:#4b5563;line-height:1.6;margin:0 0 24px}
  a{display:inline-block;padding:12px 22px;border-radius:10px;background:#1d4ed8;color:#fff;font-weight:700;text-decoration:none}
</style>
</head>
<body>
  <main class="card">
    <div class="dot">${icon}</div>
    <h1>${title}</h1>
    <p>${message}</p>
    <a href="${webUrl}/cuenta/pedidos">Volver a BenaVente</a>
  </main>
</body>
</html>`;
}

@ApiTags('Payments (MockPay)')
@Controller('payments/mockpay')
export class MockpayController {
  constructor(
    private readonly paymentsService: PaymentsService,
    private readonly config: ConfigService<EnvVars, true>,
  ) {}

  @Post('webhook')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Webhook público de MockPay (servidor a servidor, idempotente)',
  })
  @ApiBody({ type: MockpayWebhookDto })
  webhook(@Req() request: Request) {
    return this.paymentsService.handleMockpayWebhook(
      request.body as MockpayWebhookDto,
    );
  }

  @Get('result')
  @ApiOperation({ summary: 'Página pública de retorno tras un pago exitoso' })
  result(@Res({ passthrough: false }) response: Response): void {
    const webUrl = this.config.get('WEB_URL', { infer: true });
    response
      .type('html')
      .send(
        renderPage(
          'Pago recibido',
          'MockPay procesó el cobro. Vuelve a tu pedido para ver el estado actualizado; el pedido se marca como pagado cuando llega la confirmación.',
          'ok',
          webUrl,
        ),
      );
  }

  @Get('cancel')
  @ApiOperation({ summary: 'Página pública de retorno tras cancelar el pago' })
  cancel(@Res({ passthrough: false }) response: Response): void {
    const webUrl = this.config.get('WEB_URL', { infer: true });
    response
      .type('html')
      .send(
        renderPage(
          'Pago cancelado',
          'No se completó el cobro. Vuelve a tu pedido y genera una nueva intención de pago cuando quieras.',
          'warn',
          webUrl,
        ),
      );
  }

  @Post(':saleId/intent')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.CUSTOMER, Role.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Crear intención de pago en MockPay (USD) y devolver el checkout',
  })
  createIntent(
    @Param('saleId') saleId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.paymentsService.createMockpayIntent(saleId, user);
  }

  @Post(':saleId/confirm')
  @HttpCode(200)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.CUSTOMER, Role.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Confirmar pago en sandbox (idempotente, mismo flujo que el webhook)',
  })
  confirm(
    @Param('saleId') saleId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.paymentsService.confirmSandboxPayment(saleId, user);
  }
}
