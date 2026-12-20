import type { EventLabels } from './labels.types';

export const authEventLabels = {
  'credential.issued': 'Выдача одноразовой ссылки',
  'user.activated': 'Активация аккаунта',
  'password.reset': 'Сброс пароля',
  'auth.login': 'Вход в систему',
  'auth.logout': 'Выход из системы',
  'session.revoked': 'Завершение сеанса',
} satisfies EventLabels<'auth' | 'session' | 'credential' | 'password'> & {
  'user.activated': string;
};
