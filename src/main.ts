import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/filters/http-exception.filter';
import * as dotenv from 'dotenv';
import helmet from 'helmet';

// Load environment variables
dotenv.config();

async function bootstrap() {
  // The following settings are highly customizble and you can change them as needed for your environment
  const app = await NestFactory.create(AppModule);

  // Security headers
  app.use(
    helmet({
      contentSecurityPolicy: false, // Disable CSP for Swagger UI
      crossOriginEmbedderPolicy: false, // Disable COEP for development
      hsts: false, // Disable HSTS for development
    }),
  );

  // Enable CORS
  app.enableCors({
    origin: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    credentials: true,
  });

  // Global exception filter
  app.useGlobalFilters(new AllExceptionsFilter());

  // Global validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  // Swagger configuration
  const config = new DocumentBuilder()
    .setTitle('Membership System API')
    .setDescription(
      'A comprehensive membership system with dynamic tier benefits and rebate calculations. ' +
        'This API provides user authentication, membership management, and transaction processing with automatic rebate calculations based on membership tiers.',
    )
    .setVersion('1.0')
    .addBearerAuth()
    .addTag('Authentication', 'User authentication and registration')
    .addTag('Membership', 'Membership tier management and statistics')
    .addTag('Transactions', 'Transaction processing with rebate calculations')
    .addServer('http://localhost:3000', 'Development server')
    .addServer('https://api.membership-system.com', 'Production server')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api', app, document, {
    swaggerOptions: {
      persistAuthorization: true,
      docExpansion: 'list',
      filter: true,
      showRequestHeaders: true,
      showCommonExtensions: true,
      defaultModelsExpandDepth: 2,
      defaultModelExpandDepth: 2,
      displayRequestDuration: true,
      tryItOutEnabled: true,
      syntaxHighlight: {
        activated: true,
        theme: 'monokai',
      },
      layout: 'BaseLayout',
      deepLinking: true,
      displayOperationId: false,
      supportedSubmitMethods: ['get', 'post', 'put', 'delete', 'patch'],
      requestInterceptor: (req) => {
        console.log('Swagger Request:', req);
        return req;
      },
      responseInterceptor: (res) => {
        console.log('Swagger Response:', res);
        return res;
      },
      onComplete: () => {
        console.log('Swagger UI loaded successfully');
      },
      validatorUrl: null,
      dom_id: '#swagger-ui',
      defaultModelRendering: 'example',
      showExtensions: true,
    },
    customSiteTitle: 'Membership System API Documentation',
    customCss: '.swagger-ui .topbar { display: none }',
  });

  const port = process.env.PORT || 3000;
  await app.listen(port);

  console.log(`🚀 Application is running on: http://localhost:${port}`);
  console.log(
    `📚 Swagger documentation available at: http://localhost:${port}/api`,
  );
}

bootstrap().catch((error) => {
  console.error('Error starting application:', error);
  process.exit(1);
});
