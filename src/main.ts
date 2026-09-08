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

  app.useGlobalPipes(
    new ValidationPipe({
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
