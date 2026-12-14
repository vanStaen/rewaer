// Only the user with the id 1 is admin. The backend enforces it as well.
export const ADMIN_USER_ID = 1;

export const isAdminUser = (id: number | string | null | undefined): boolean =>
  id !== null && id !== undefined && Number(id) === ADMIN_USER_ID;
