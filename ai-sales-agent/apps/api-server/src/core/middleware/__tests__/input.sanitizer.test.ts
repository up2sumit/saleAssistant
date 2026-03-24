import { describe, it, expect, vi } from 'vitest';
import { inputSanitizer } from '../input.sanitizer';
import { Request, Response, NextFunction } from 'express';

function makeReq(overrides: Partial<Request> = {}): Request {
  return {
    body: {},
    query: {},
    params: {},
    ...overrides,
  } as unknown as Request;
}

const res = {} as Response;
const next: NextFunction = vi.fn();

describe('inputSanitizer middleware', () => {
  it('strips HTML tags from string values in body', () => {
    const req = makeReq({ body: { name: '<script>alert("xss")</script>hello' } });
    inputSanitizer(req, res, next);
    expect(req.body.name).not.toContain('<script>');
    expect(req.body.name).toContain('hello');
  });

  it('recursively sanitizes nested objects', () => {
    const req = makeReq({
      body: { user: { bio: '<b>bold</b> text' } },
    });
    inputSanitizer(req, res, next);
    expect(req.body.user.bio).not.toContain('<b>');
    expect(req.body.user.bio).toContain('text');
  });

  it('sanitizes strings inside arrays', () => {
    const req = makeReq({
      body: { tags: ['<em>tag1</em>', 'tag2'] },
    });
    inputSanitizer(req, res, next);
    expect(req.body.tags[0]).not.toContain('<em>');
    expect(req.body.tags[1]).toBe('tag2');
  });

  it('leaves numbers and booleans untouched', () => {
    const req = makeReq({ body: { price: 99.99, active: true } });
    inputSanitizer(req, res, next);
    expect(req.body.price).toBe(99.99);
    expect(req.body.active).toBe(true);
  });

  it('sanitizes query params', () => {
    const req = makeReq({ query: { search: '<img src=x onerror=alert(1)>' } as never });
    inputSanitizer(req, res, next);
    expect((req.query as Record<string, string>).search).not.toContain('<img');
  });

  it('calls next() after sanitization', () => {
    const mockNext = vi.fn();
    const req = makeReq({ body: { msg: 'clean text' } });
    inputSanitizer(req, res, mockNext);
    expect(mockNext).toHaveBeenCalledOnce();
  });
});
