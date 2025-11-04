import {ZodSchema, ZodError } from 'zod';
import { Request, Response, NextFunction } from 'express';
import {  ValidationError } from '../../utils/app_error.js';
import logger from '../../utils/logger.js';
import { log } from 'console';

type Source = 'body' | 'params' | 'query';

const validate = (schema: ZodSchema, source: Source) => {
  return async (req: Request, _: Response, next: NextFunction): Promise<void> => {
    try {
        // logger.info(`${source}`,{meta:req[source]})
      await schema.parseAsync(req[source]);
      next();
    } catch (err) {
      if (err instanceof ZodError) {
        const errors = err.errors.map(issue => issue.message);
        logger.error("validation error",{meta:err})
        return next(new ValidationError('Invalid form data',errors));
      } else {
        next(err);
      }
    }
  };
};

const validateRequestBody = (schema: ZodSchema) => {
  return validate(schema, 'body');
};

const validateRequestParams = (schema: ZodSchema) => {
  return validate(schema, 'params');
};

const validateRequestQuery = (schema: ZodSchema) => {
  return validate(schema, 'query');
};

export { validateRequestBody, validateRequestParams, validateRequestQuery };
