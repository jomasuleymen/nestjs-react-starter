import { applyDecorators, SetMetadata } from '@nestjs/common';
import { ApiCookieAuth, ApiSecurity } from '@nestjs/swagger';

export const IS_PUBLIC_KEY = 'isPublic';

// The cookie option documents the endpoint. The handler still validates the cookie.
export const Public = (auth?: 'cookie') =>
  applyDecorators(
    SetMetadata(IS_PUBLIC_KEY, true),
    auth === 'cookie' ? ApiCookieAuth() : ApiSecurity({}),
  );
