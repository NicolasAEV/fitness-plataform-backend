import { Entity, Column, OneToMany } from 'typeorm';
import { BaseEntity } from '@common/entities/base.entity';
import { Client } from '@modules/clients/entities/client.entity';
import { Routine } from '@modules/routines/entities/routine.entity';
import { NutritionPlan } from '@modules/nutrition/entities/nutrition-plan.entity';

export enum UserRole {
  COACH = 'COACH',
  ADMIN = 'ADMIN',
  CLIENT = 'CLIENT',
}

@Entity('users', { schema: 'auth' })
export class User extends BaseEntity {
  @Column({ unique: true })
  email: string;

  @Column({ nullable: true })
  password: string;

  @Column()
  firstName: string;

  @Column()
  lastName: string;

  @Column({ nullable: true, unique: true })
  facebookId: string;

  @Column({
    type: 'enum',
    enum: UserRole,
    default: UserRole.COACH,
  })
  role: UserRole;

  @Column({ default: true })
  isActive: boolean;

  @OneToMany(() => Client, (client) => client.coach)
  clients: Client[];

  @OneToMany(() => Routine, (routine) => routine.createdBy)
  routines: Routine[];

  @OneToMany(() => NutritionPlan, (plan) => plan.createdBy)
  nutritionPlans: NutritionPlan[];
}
