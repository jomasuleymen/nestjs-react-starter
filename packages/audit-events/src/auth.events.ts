const securityUser = { category: 'SECURITY', entityType: 'User' } as const;

export const authEvents = {
  'credential.issued': securityUser,
  'user.activated': securityUser,
  'password.reset': securityUser,
  'auth.login': securityUser,
  'auth.logout': securityUser,
  'session.revoked': securityUser,
} as const satisfies Record<
  `${'credential' | 'password' | 'auth' | 'session'}.${string}` | 'user.activated',
  unknown
>;
