import type { Ability, ForcedSubject, TaggedSubject } from '@casl/ability';
import { AbilityBuilder } from '@casl/ability';
import { accessibleBy, createPrismaAbility, type PrismaQueryOf } from '@casl/prisma/runtime';
import type { RequestUser } from '@common/request-context';
import type { Customer, Prisma } from '@generated/prisma/client';
import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import {
  ACTION_KEYS,
  type ActionKey,
  type EffectiveActions,
  isActionKey,
  levelsFor,
} from './actions';

export const roleSelect = {
  id: true,
  key: true,
  name: true,
  permissions: {
    select: {
      permission: {
        select: {
          id: true,
          actions: { select: { actionKey: true, grantLevel: true } },
        },
      },
    },
  },
} satisfies Prisma.RoleSelect;

export async function loadPolicy(db: Prisma.TransactionClient, userId: string, now: Date) {
  const active = { OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] };
  const user = await db.user.findUnique({
    where: { id: userId },
    select: {
      roles: {
        where: active,
        orderBy: { role: { key: 'asc' } },
        select: { expiresAt: true, role: { select: roleSelect } },
      },
      overrides: {
        where: active,
        select: { actionKey: true, effect: true, expiresAt: true },
      },
    },
  });
  if (!user) throw new NotFoundException('Сотрудник не найден');
  return user;
}

type Policy = Awaited<ReturnType<typeof loadPolicy>>;

export function evaluate(policy: Policy, now: Date) {
  const assignments = policy.roles.filter(
    ({ role, expiresAt }) => !expiresAt || (role.key !== 'admin' && expiresAt > now),
  );
  const roles = assignments.map(({ role: { key, name } }) => ({ key, name }));
  const effectiveActions: EffectiveActions = {};

  if (roles.some(({ key }) => key === 'admin')) {
    for (const key of ACTION_KEYS) {
      effectiveActions[key] = levelsFor(key).includes('ALL') ? 'ALL' : 'ALLOW';
    }
    return { roles, effectiveActions };
  }

  for (const { role } of assignments) {
    for (const { permission } of role.permissions) {
      for (const { actionKey, grantLevel } of permission.actions) {
        if (
          isActionKey(actionKey) &&
          levelsFor(actionKey).includes(grantLevel) &&
          effectiveActions[actionKey] !== 'ALL'
        ) {
          effectiveActions[actionKey] = grantLevel;
        }
      }
    }
  }
  for (const { actionKey, effect, expiresAt } of policy.overrides) {
    if (!isActionKey(actionKey) || (expiresAt && expiresAt <= now)) continue;
    if (effect === 'DENY' || !levelsFor(actionKey).includes(effect)) {
      delete effectiveActions[actionKey];
    } else {
      effectiveActions[actionKey] = effect;
    }
  }
  return { roles, effectiveActions };
}

export async function resolveAccess(
  db: Prisma.TransactionClient,
  userId: string,
  now = new Date(),
) {
  return evaluate(await loadPolicy(db, userId, now), now);
}

export function activeSession(userId: string, idleSeconds: number, now: Date) {
  return {
    userId,
    user: { status: 'ACTIVE' },
    expiresAt: { gt: now },
    lastSeenAt: { gt: new Date(now.getTime() - idleSeconds * 1000) },
  } satisfies Prisma.SessionWhereInput;
}

export async function recheckActor(
  db: Prisma.TransactionClient,
  actor: RequestUser,
): Promise<RequestUser> {
  const now = new Date();
  const session = await db.session.findFirst({
    where: {
      id: actor.sessionId,
      ...activeSession(actor.id, actor.idleSeconds, now),
    },
    select: { id: true },
  });
  if (!session) throw new UnauthorizedException();
  return { ...actor, ...(await resolveAccess(db, actor.id, now)) };
}

export async function requireAdmin(db: Prisma.TransactionClient, actor: RequestUser) {
  const current = await recheckActor(db, actor);
  if (!current.roles.some(({ key }) => key === 'admin'))
    throw new ForbiddenException('Недостаточно прав');
}

export async function ensureActiveAdmin(db: Prisma.TransactionClient) {
  const admin = await db.userRoleAssignment.findFirst({
    where: { role: { key: 'admin' }, expiresAt: null, user: { status: 'ACTIVE' } },
    select: { userId: true },
  });
  if (!admin) throw new ConflictException('Должен остаться хотя бы один активный администратор');
}

type CustomerAction = Extract<ActionKey, `customers.${string}`>;
type CustomerAbility = Ability<
  [CustomerAction, Customer & ForcedSubject<'Customer'>],
  PrismaQueryOf<Prisma.TypeMap>,
  TaggedSubject
>;

export function customerScope(
  actor: RequestUser,
  action: CustomerAction,
): Prisma.CustomerWhereInput {
  const level = actor.effectiveActions[action];
  if (!level || !levelsFor(action).includes(level))
    throw new ForbiddenException('Недостаточно прав');
  const { can, build } = new AbilityBuilder<CustomerAbility>(createPrismaAbility);
  if (level === 'OWN') can(action, 'Customer', { assigneeId: actor.id });
  else can(action, 'Customer');
  return accessibleBy(build(), action).ofType('Customer');
}
