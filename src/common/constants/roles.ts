export const ROLE = {
  OWNER: 'Pemilik',
  SUPERVISOR: 'Supervisor',
  CASHIER: 'Kasir',
} as const;

export type RoleName = (typeof ROLE)[keyof typeof ROLE];

export const ALL_ROLES: RoleName[] = [
  ROLE.OWNER,
  ROLE.SUPERVISOR,
  ROLE.CASHIER,
];
export const MANAGER_ROLES: RoleName[] = [ROLE.OWNER, ROLE.SUPERVISOR];
