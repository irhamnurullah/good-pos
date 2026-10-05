import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Logger, ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { ResponseInterceptor } from '@common/interceptors/response.interceptor';
import { EncryptIdInterceptor } from '@common/interceptors/ecnrypt-id.interceptor';
import { GlobalExceptionFilter } from '@common/filters/http-exception.filter';

async function bootstrap() {
  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create(AppModule);

  // Enable shutdown hooks so Prisma's onModuleDestroy gets triggered when app shuts down
  app.enableShutdownHooks();

  // Enable CORS for Vite frontend, Swagger, and local development
  app.enableCors({
    origin: (origin, callback) => {
      // Izinkan request tanpa origin (seperti Postman desktop, curl, mobile app)
      if (!origin) {
        return callback(null, true);
      }

      // Daftar origin eksplisit
      const allowedOrigins = [
        'http://localhost:5173',
        'http://localhost:5174',
        'http://localhost:5175',
        'http://localhost:3000',
        'http://localhost:3001',
        'http://127.0.0.1:5173',
        'http://127.0.0.1:5174',
        'http://127.0.0.1:5175',
        'http://127.0.0.1:3000',
        'http://127.0.0.1:3001',
        process.env.FRONTEND_URL,
      ].filter(Boolean);

      // Regex untuk mengizinkan semua port localhost, 127.0.0.1, IPv6 [::1], dan LAN IP privat
      const isLocalOrPrivate =
        /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\]|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+)(:\d+)?$/.test(
          origin,
        );

      if (isLocalOrPrivate || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(null, false);
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'Accept',
      'Origin',
      'X-Requested-With',
    ],
    credentials: true,
  });

  // Custom ValidationPipe agar parameter URL yang terenkripsi tidak di-convert menjadi NaN oleh Number metatype
  class AppValidationPipe extends ValidationPipe {
    protected transformPrimitive(value: any, metadata: any) {
      if (
        metadata.type === 'param' &&
        typeof value === 'string' &&
        value.includes(':')
      ) {
        return value;
      }
      return super.transformPrimitive(value, metadata);
    }
  }

  app.useGlobalPipes(
    new AppValidationPipe({
      whitelist: true,
      transform: true,
    }),
  );

  app.useGlobalInterceptors(
    new ResponseInterceptor(),
    new EncryptIdInterceptor(),
  );
  app.useGlobalFilters(new GlobalExceptionFilter());

  // Swagger / OpenAPI Documentation
  const config = new DocumentBuilder()
    .setTitle('POS Backend API')
    .setDescription(
      'API dokumentasi untuk Point of Sale (POS) Backend. ' +
        'Semua response menggunakan format standar { status, data, message? }. ' +
        'Semua ID pada response ter-encrypt otomatis.',
    )
    .setVersion('1.0')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        name: 'Authorization',
        description: 'Masukkan JWT token',
        in: 'header',
      },
      'access-token',
    )
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api-docs', app, document);

  const port = process.env.PORT ?? 3000;
  await app.listen(port);

  logger.log(`Server is running on port ${port}`);
  logger.log(`Swagger docs available at http://localhost:${port}/api-docs`);
}
bootstrap();
