import { PrismaClient } from '../../generated/prisma/client';
import { Checklist } from '../../domain/entities/Checklist';
import { IChecklistRepository } from '../../domain/ports/IChecklistRepository';
import { ChecklistPrismaMapper } from './mappers/ChecklistPrismaMapper';

export class PrismaChecklistRepository implements IChecklistRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async save(checklist: Checklist): Promise<void> {
    const exists = await this.prisma.checklist.findUnique({
      where: { id: checklist.id },
      select: { id: true },
    });

    if (!exists) {
      await this.prisma.checklist.create({
        data: ChecklistPrismaMapper.toPrismaCreate(checklist),
      });
    } else {
      await this.prisma.checklist.update({
        where: { id: checklist.id },
        data: ChecklistPrismaMapper.toPrismaUpdate(checklist),
      });
    }
  }

  async findById(id: string): Promise<Checklist | null> {
    const raw = await this.prisma.checklist.findUnique({
      where: { id },
      include: { tasks: true },
    });
    if (!raw) return null;
    return ChecklistPrismaMapper.toDomain(raw);
  }

  async findAll(): Promise<Checklist[]> {
    const rows = await this.prisma.checklist.findMany({
      include: { tasks: true },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map(ChecklistPrismaMapper.toDomain);
  }

  async delete(id: string): Promise<void> {
    await this.prisma.checklist.delete({ where: { id } });
  }
}
