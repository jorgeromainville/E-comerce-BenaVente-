import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateAddressDto, UpdateAddressDto } from './dto/address.dto.js';

export function formatAddress(address: {
  recipientName: string;
  line1: string;
  line2?: string | null;
  district?: string | null;
  city: string;
  region?: string | null;
  reference?: string | null;
}): string {
  const parts = [
    address.line1,
    address.line2,
    address.district,
    address.city,
    address.region,
  ].filter((part): part is string => Boolean(part && part.trim()));

  return `${address.recipientName} — ${parts.join(', ')}${
    address.reference ? ` (Ref: ${address.reference})` : ''
  }`;
}

@Injectable()
export class AddressesService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(userId: string) {
    return this.prisma.address.findMany({
      where: { userId },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
    });
  }

  async findOne(id: string, userId: string) {
    const address = await this.prisma.address.findFirst({
      where: { id, userId },
    });

    if (!address) {
      throw new NotFoundException('Dirección no encontrada');
    }

    return address;
  }

  async create(userId: string, dto: CreateAddressDto) {
    const count = await this.prisma.address.count({ where: { userId } });
    const makeDefault = dto.isDefault === true || count === 0;

    return this.prisma.$transaction(async (tx) => {
      if (makeDefault) {
        await tx.address.updateMany({
          where: { userId, isDefault: true },
          data: { isDefault: false },
        });
      }

      return tx.address.create({
        data: {
          userId,
          label: dto.label?.trim() || null,
          recipientName: dto.recipientName.trim(),
          phone: dto.phone.trim(),
          line1: dto.line1.trim(),
          line2: dto.line2?.trim() || null,
          district: dto.district?.trim() || null,
          city: dto.city.trim(),
          region: dto.region?.trim() || null,
          reference: dto.reference?.trim() || null,
          isDefault: makeDefault,
        },
      });
    });
  }

  async update(id: string, userId: string, dto: UpdateAddressDto) {
    await this.findOne(id, userId);

    return this.prisma.$transaction(async (tx) => {
      if (dto.isDefault === true) {
        await tx.address.updateMany({
          where: { userId, isDefault: true, id: { not: id } },
          data: { isDefault: false },
        });
      }

      const data: Prisma.AddressUpdateInput = {
        ...(dto.label !== undefined ? { label: dto.label?.trim() || null } : {}),
        ...(dto.recipientName !== undefined
          ? { recipientName: dto.recipientName.trim() }
          : {}),
        ...(dto.phone !== undefined ? { phone: dto.phone.trim() } : {}),
        ...(dto.line1 !== undefined ? { line1: dto.line1.trim() } : {}),
        ...(dto.line2 !== undefined ? { line2: dto.line2?.trim() || null } : {}),
        ...(dto.district !== undefined
          ? { district: dto.district?.trim() || null }
          : {}),
        ...(dto.city !== undefined ? { city: dto.city.trim() } : {}),
        ...(dto.region !== undefined ? { region: dto.region?.trim() || null } : {}),
        ...(dto.reference !== undefined
          ? { reference: dto.reference?.trim() || null }
          : {}),
        ...(dto.isDefault !== undefined ? { isDefault: dto.isDefault } : {}),
      };

      return tx.address.update({ where: { id }, data });
    });
  }

  async setDefault(id: string, userId: string) {
    await this.findOne(id, userId);

    return this.prisma.$transaction(async (tx) => {
      await tx.address.updateMany({
        where: { userId, isDefault: true },
        data: { isDefault: false },
      });
      return tx.address.update({
        where: { id },
        data: { isDefault: true },
      });
    });
  }

  async remove(id: string, userId: string) {
    const address = await this.findOne(id, userId);

    await this.prisma.$transaction(async (tx) => {
      await tx.address.delete({ where: { id } });

      if (address.isDefault) {
        const next = await tx.address.findFirst({
          where: { userId },
          orderBy: { createdAt: 'asc' },
        });
        if (next) {
          await tx.address.update({
            where: { id: next.id },
            data: { isDefault: true },
          });
        }
      }
    });

    return { id, deleted: true };
  }
}
