import { z } from 'zod';

export const createProductSchema = z.object({
  name: z.string().min(1, 'Product name is required').max(200),
  description: z.string().min(1, 'Description is required').max(2000),
  listedPrice: z.number().positive('Listed price must be positive'),
  floorPrice: z.number().positive('Floor price must be positive'),
  category: z.string().max(100).optional(),
  images: z.array(z.string()).optional(),
}).refine((data) => data.floorPrice <= data.listedPrice, {
  message: 'Floor price cannot exceed listed price',
  path: ['floorPrice'],
});

export const updateProductSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  description: z.string().min(1).max(2000).optional(),
  listedPrice: z.number().positive().optional(),
  floorPrice: z.number().positive().optional(),
  category: z.string().max(100).optional(),
  images: z.array(z.string()).optional(),
  status: z.enum(['ACTIVE', 'INACTIVE']).optional(),
}).refine((data) => {
  if (data.floorPrice && data.listedPrice) {
    return data.floorPrice <= data.listedPrice;
  }
  return true;
}, {
  message: 'Floor price cannot exceed listed price',
  path: ['floorPrice'],
});

export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
