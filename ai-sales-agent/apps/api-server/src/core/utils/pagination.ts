import { Request } from 'express';

export interface PaginationParams {
  page: number;
  limit: number;
  skip: number;
}

/**
 * Extracts and validates ?page and ?limit query params.
 * Defaults: page=1, limit=20. Maximum limit: 100.
 */
export function getPagination(req: Request): PaginationParams {
  const page = Math.max(1, parseInt(req.query.page as string) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string) || 20));
  return { page, limit, skip: (page - 1) * limit };
}

/**
 * Wraps a list result with standard pagination metadata.
 */
export function paginatedResponse<T>(
  data: T[],
  total: number,
  params: PaginationParams,
) {
  return {
    success: true,
    data,
    pagination: {
      page: params.page,
      limit: params.limit,
      total,
      totalPages: Math.ceil(total / params.limit),
    },
  };
}
