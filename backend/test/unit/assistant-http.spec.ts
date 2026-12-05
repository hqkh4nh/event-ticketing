import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { Test } from '@nestjs/testing';
import supertest from 'supertest';
import type { App } from 'supertest/types';

import { AssistantController } from '../../src/modules/assistant/assistant.controller';
import { AssistantService } from '../../src/modules/assistant/assistant.service';
import { JwtAuthGuard } from '../../src/modules/auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../src/modules/auth/guards/roles.guard';
import { JwtStrategy } from '../../src/modules/auth/jwt.strategy';
import { PrismaService } from '../../src/prisma/prisma.service';

describe('Assistant API access', () => {
  let app: INestApplication<App>;
  const jwt = new JwtService({ secret: 'assistant-http-test-secret' });
  const chat = jest.fn(() => ({
    answer: '',
    status: 'unavailable',
    actions: [],
    sources: [],
  }));
  const body = { message: 'How do I find my tickets?', locale: 'en' };

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [PassportModule.register({ defaultStrategy: 'jwt' })],
      controllers: [AssistantController],
      providers: [
        JwtStrategy,
        RolesGuard,
        { provide: APP_GUARD, useClass: JwtAuthGuard },
        {
          provide: ConfigService,
          useValue: new ConfigService({
            jwt: { secret: 'assistant-http-test-secret' },
          }),
        },
        { provide: AssistantService, useValue: { chat } },
        {
          provide: PrismaService,
          useValue: {
            authSession: {
              findFirst: ({ where }) => ({
                user: {
                  id: where.userId,
                  role: where.userId === 'buyer' ? 'ATTENDEE' : 'ORGANIZER',
                  status: 'ACTIVE',
                },
              }),
            },
          },
        },
      ],
    }).compile();
    app = module.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
  });

  afterAll(async () => app?.close());

  const token = (sub: string) => jwt.sign({ sub, sid: 'active-session' });

  it('rejects requests without an attendee session or with injected identity fields', async () => {
    const client = supertest(app.getHttpServer());
    await client.post('/api/assistant/chat').send(body).expect(401);
    await client
      .post('/api/assistant/chat')
      .auth(token('organizer'), { type: 'bearer' })
      .send(body)
      .expect(403);
    await client
      .post('/api/assistant/chat')
      .auth(token('buyer'), { type: 'bearer' })
      .send({ ...body, userId: 'someone-else' })
      .expect(400);
    expect(chat).not.toHaveBeenCalled();
  });

  it('passes the authenticated ID to the assistant', async () => {
    await supertest(app.getHttpServer())
      .post('/api/assistant/chat')
      .auth(token('buyer'), { type: 'bearer' })
      .send(body)
      .expect(200)
      .expect({ answer: '', status: 'unavailable', actions: [], sources: [] });
    expect(chat).toHaveBeenCalledWith(body, 'buyer');
  });
});
