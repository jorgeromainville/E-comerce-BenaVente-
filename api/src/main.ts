import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import 'dotenv/config';
import { AppModule } from './app.module.js';
import { EnvVars } from './config/env.validation.js';
import { LoggingInterceptor } from './common/logging.interceptor.js';
import { TransformInterceptor } from './common/transform.interceptor.js';
import { PrismaExceptionFilter } from './prisma/prisma-exception.filter.js';

function buildAllowedOriginMatcher(patterns: string[]) {
  const exact = new Set<string>();
  const regexes: RegExp[] = [];

  for (const raw of patterns) {
    const pattern = raw.trim();
    if (!pattern) continue;
    if (pattern.includes('*')) {
      const escaped = pattern
        .split('*')
        .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
        .join('.*');
      regexes.push(new RegExp(`^${escaped}$`));
    } else {
      exact.add(pattern);
    }
  }

  return (origin: string | undefined): boolean => {
    if (!origin) return true; // server-to-server, curl, health checks
    if (exact.has(origin)) return true;
    return regexes.some((regex) => regex.test(origin));
  };
}

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  const configService = app.get(ConfigService<EnvVars, true>);
  const port = configService.get('PORT', { infer: true });
  const corsOrigin = configService.get('CORS_ORIGIN', { infer: true });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );

  app.useGlobalFilters(new PrismaExceptionFilter());

  app.useGlobalInterceptors(
    new LoggingInterceptor(),
    new TransformInterceptor(),
  );

  const isOriginAllowed =
    corsOrigin.trim() === '*'
      ? () => true
      : buildAllowedOriginMatcher(corsOrigin.split(','));

  app.enableCors({
    origin: (origin, callback) => {
      if (isOriginAllowed(origin)) {
        callback(null, true);
      } else {
        callback(null, false);
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
  });

  app.set('trust proxy', 1);
  app.enableShutdownHooks();

  const serverUrl = process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : `http://localhost:${port}`;

  const swaggerConfig = new DocumentBuilder()
    .setTitle('BenaVente API')
    .setDescription(
      'API de BenaVente: tienda online de ropa funcional + panel administrativo y POS. ' +
        'Autenticación JWT con roles ADMIN, CASHIER, WAREHOUSE y CUSTOMER. ' +
        'Precios base en soles (PEN) con soporte de cobro en dólares (USD).',
    )
    .setVersion('2.0.0')
    .addBearerAuth()
    .addTag('Auth', 'Registro, login, refresh y perfil')
    .addTag('Users', 'Gestión de usuarios y roles')
    .addTag('Addresses', 'Direcciones de entrega del cliente')
    .addTag('Categories', 'Catálogo: categorías')
    .addTag('Products', 'Catálogo: productos, variantes e imágenes')
    .addTag('Settings', 'Configuración de la tienda (moneda, envío, IGV)')
    .addTag('Cart', 'Carrito por variante (invitado y autenticado)')
    .addTag('Orders (E-commerce)', 'Pedidos online y su línea de tiempo')
    .addTag('Payments', 'Pagos y MockPay sandbox')
    .addTag('Inventory', 'Inventario, kárdex y stock bajo por variante')
    .addTag('Sales', 'POS: ventas de caja')
    .addTag('Cash Sessions', 'Sesiones y movimientos de caja')
    .addTag('Shipments', 'Envíos y transiciones de pedidos')
    .addTag('Dashboard', 'KPIs del panel administrativo')
    .addTag('Health', 'Estado del servicio')
    .addServer(serverUrl, 'Servidor actual')
    .build();

  const documentFactory = () => SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, documentFactory, {
    swaggerOptions: { persistAuthorization: true },
  });

  await app.listen(port, '0.0.0.0');
}

void bootstrap();
