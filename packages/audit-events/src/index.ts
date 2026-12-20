const adminUser = { category: 'ADMINISTRATION', entityType: 'User' } as const;
const securityUser = { category: 'SECURITY', entityType: 'User' } as const;
const customer = { category: 'BUSINESS', entityType: 'Customer' } as const;
const file = { category: 'BUSINESS', entityType: 'File' } as const;
const role = { category: 'ADMINISTRATION', entityType: 'Role' } as const;
const permission = { category: 'ADMINISTRATION', entityType: 'Permission' } as const;

export const AUDIT_EVENTS = {
  'user.bootstrap': adminUser,
  'users.create': adminUser,
  'users.update': adminUser,
  'users.status': adminUser,
  'credential.issued': securityUser,
  'user.activated': securityUser,
  'password.reset': securityUser,
  'auth.login': securityUser,
  'auth.logout': securityUser,
  'session.revoked': securityUser,
  'users.roles': adminUser,
  'users.override': adminUser,
  'customers.create': customer,
  'customers.update': customer,
  'customers.archive': customer,
  'customers.restore': customer,
  'customers.assign': customer,
  'customers.delete': customer,
  'files.upload_expired': file,
  'files.storage_deleted': file,
  'files.upload_link_issued': file,
  'files.upload_completed': file,
  'files.download_link_issued': file,
  'files.delete_requested': file,
  'roles.create': role,
  'roles.update': role,
  'roles.delete': role,
  'permissions.create': permission,
  'permissions.update': permission,
  'permissions.delete': permission,
  'audit.export': { category: 'SECURITY', entityType: null },
} as const;

export type AuditEventKey = keyof typeof AUDIT_EVENTS;
