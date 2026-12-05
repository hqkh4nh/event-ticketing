import * as Joi from 'joi';

/**
 * Validates process.env at boot. Missing/invalid required vars fail fast.
 */
export const envValidationSchema = Joi.object({
  NODE_ENV: Joi.string()
    .valid('development', 'test', 'production')
    .default('development'),
  PORT: Joi.number().default(3000),
  FRONTEND_URL: Joi.string().allow('').default('*'),

  DATABASE_URL: Joi.string()
    .pattern(/^postgres(ql)?:\/\//)
    .required()
    .messages({
      'string.pattern.base':
        'DATABASE_URL must start with postgres:// or postgresql://',
    }),

  JWT_SECRET: Joi.string().min(16).required(),
  JWT_EXPIRES_IN: Joi.string().default('1d'),
  SCANNER_JWT_EXPIRES_IN: Joi.string().default('30d'),

  TICKET_HMAC_SECRET: Joi.string().min(16).required(),

  ORDER_HOLD_MINUTES: Joi.number().default(15),

  WITHDRAWAL_MIN_AMOUNT_VND: Joi.number().integer().min(0).default(100000),

  SEPAY_WEBHOOK_API_KEY: Joi.string().allow('').default(''),
  SEPAY_BANK: Joi.string().allow('').default(''),
  SEPAY_ACCOUNT_NUMBER: Joi.string().allow('').default(''),

  CLOUDINARY_CLOUD_NAME: Joi.string().allow('').default(''),
  CLOUDINARY_API_KEY: Joi.string().allow('').default(''),
  CLOUDINARY_API_SECRET: Joi.string().allow('').default(''),
  CLOUDINARY_UPLOAD_PRESET: Joi.string().allow('').default(''),

  OPENAI_API_KEY: Joi.string().trim().allow('').default(''),
  OPENAI_BASE_URL: Joi.string()
    .trim()
    .uri({ scheme: ['https', 'http'] })
    .allow('')
    .default(''),
  OPENAI_CHAT_MODEL: Joi.string().trim().default('gpt-4.1-mini'),
  OPENAI_CHAT_MAX_TOKENS: Joi.number().integer().min(1).default(1200),
  OPENAI_EMBEDDING_API_KEY: Joi.string().trim().allow('').default(''),
  OPENAI_EMBEDDING_BASE_URL: Joi.string()
    .trim()
    .uri({ scheme: ['https', 'http'] })
    .allow('')
    .default(''),
  OPENAI_EMBEDDING_MODEL: Joi.string().trim().default('text-embedding-3-small'),
  OPENAI_EMBEDDING_DIMENSIONS: Joi.number().integer().min(1).empty(''),
  ASSISTANT_DEMO_TRACE: Joi.boolean().default(false),

  SMTP_HOST: Joi.string().allow('').default(''),
  SMTP_PORT: Joi.number().default(587),
  SMTP_SECURE: Joi.boolean().default(true),
  SMTP_USER: Joi.string().allow('').default(''),
  SMTP_PASS: Joi.string().allow('').default(''),
  MAIL_FROM: Joi.string()
    .allow('')
    .default('Event Ticketing <no-reply@example.com>'),
});
