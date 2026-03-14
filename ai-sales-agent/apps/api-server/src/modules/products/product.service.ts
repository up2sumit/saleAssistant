import { prisma } from '../../database/prisma/client';
import { NotFoundError, BadRequestError } from '../../core/errors';
import { AuditService } from '../audit-logs/audit.service';
import { AuditAction, ActorType } from 'shared-types';
import { CreateProductInput, UpdateProductInput } from './product.validator';

export class ProductService {
  static async getAll(status?: string) {
    const where = status ? { status } : {};
    const products = await prisma.product.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });
    return products.map(p => ({ ...p, images: JSON.parse(p.images) }));
  }

  static async getById(id: string) {
    const product = await prisma.product.findUnique({ where: { id } });
    if (!product) throw new NotFoundError('Product not found');
    return { ...product, images: JSON.parse(product.images) };
  }

  static async create(data: CreateProductInput, adminId: string) {
    const product = await prisma.product.create({
      data: {
        name: data.name,
        description: data.description,
        listedPrice: data.listedPrice,
        floorPrice: data.floorPrice,
        category: data.category || null,
        images: JSON.stringify(data.images || []),
      },
    });

    await AuditService.log({
      action: AuditAction.PRODUCT_CREATED,
      actorType: ActorType.ADMIN,
      actorId: adminId,
      entityType: 'Product',
      entityId: product.id,
      metadata: { name: product.name, listedPrice: product.listedPrice },
    });

    return { ...product, images: JSON.parse(product.images) };
  }

  static async update(id: string, data: UpdateProductInput, adminId: string) {
    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) throw new NotFoundError('Product not found');

    // Cross-validate floor/listed price with existing values
    const newListed = data.listedPrice ?? existing.listedPrice;
    const newFloor = data.floorPrice ?? existing.floorPrice;
    if (newFloor > newListed) {
      throw new BadRequestError('Floor price cannot exceed listed price');
    }

    const product = await prisma.product.update({
      where: { id },
      data: {
        ...(data.name !== undefined && { name: data.name }),
        ...(data.description !== undefined && { description: data.description }),
        ...(data.listedPrice !== undefined && { listedPrice: data.listedPrice }),
        ...(data.floorPrice !== undefined && { floorPrice: data.floorPrice }),
        ...(data.category !== undefined && { category: data.category }),
        ...(data.images !== undefined && { images: JSON.stringify(data.images) }),
        ...(data.status !== undefined && { status: data.status }),
      },
    });

    await AuditService.log({
      action: AuditAction.PRODUCT_UPDATED,
      actorType: ActorType.ADMIN,
      actorId: adminId,
      entityType: 'Product',
      entityId: product.id,
      metadata: { changes: data },
    });

    return { ...product, images: JSON.parse(product.images) };
  }

  static async deactivate(id: string, adminId: string) {
    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) throw new NotFoundError('Product not found');

    const product = await prisma.product.update({
      where: { id },
      data: { status: 'INACTIVE' },
    });

    await AuditService.log({
      action: AuditAction.PRODUCT_DEACTIVATED,
      actorType: ActorType.ADMIN,
      actorId: adminId,
      entityType: 'Product',
      entityId: product.id,
    });

    return product;
  }
}
