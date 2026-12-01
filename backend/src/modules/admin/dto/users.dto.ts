import { IsEmail, IsIn, IsOptional, Matches, MaxLength, MinLength } from 'class-validator';

export const ADMIN_ASSIGNABLE_ROLES = ['citizen', 'officer', 'admin'] as const;

export const DEPARTMENTS = [
  'Roads & Infrastructure',
  'Electrical & Streetlight',
  'Waste Management',
  'Water Supply',
  'Drainage & Sewerage',
  'Parks & Environment',
  'Traffic & Road Safety',
  'Building & Public Property',
  'Sanitation & Public Facilities',
  'Telecommunications & Public Infrastructure',
] as const;

/*
  Admin user DTOs — Day 7 (user management). Password rules mirror
  the app's sign-up rules (8+ chars, lowercase, uppercase, digit)
  so an admin-issued officer account is never weaker than a
  self-registered one. The frontend validates the same rules in
  real time; these DTOs are the server-side lock.
*/
export class CreateUserDto {
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @MinLength(8)
  @MaxLength(128)
  @Matches(/[a-z]/, { message: 'password must contain a lowercase letter' })
  @Matches(/[A-Z]/, { message: 'password must contain an uppercase letter' })
  @Matches(/[0-9]/, { message: 'password must contain a number' })
  password!: string;

  @IsIn(ADMIN_ASSIGNABLE_ROLES)
  role!: (typeof ADMIN_ASSIGNABLE_ROLES)[number];

  @IsOptional()
  @IsIn(DEPARTMENTS)
  department?: (typeof DEPARTMENTS)[number];
}

export class UpdateUserDto {
  @IsIn(ADMIN_ASSIGNABLE_ROLES)
  role!: (typeof ADMIN_ASSIGNABLE_ROLES)[number];

  @IsOptional()
  @IsIn(DEPARTMENTS)
  department?: (typeof DEPARTMENTS)[number] | null;
}
