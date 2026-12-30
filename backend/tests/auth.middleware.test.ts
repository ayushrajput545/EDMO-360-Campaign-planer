import assert from "node:assert/strict";
import test from "node:test";
import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { authenticate, authorize } from "../src/middleware/auth.middleware.js";

process.env.JWT_SECRET = "test-secret-that-is-long-enough-for-authentication";

function responseStub() {
  const response = {
    statusCode: 200,
    body: undefined as unknown,
    status(code: number) {
      this.statusCode = code;
      return this;
    },
    json(body: unknown) {
      this.body = body;
      return this;
    },
  };
  return response;
}

test("authentication rejects a missing token with 401", () => {
  const request = { headers: {}, cookies: {} } as unknown as Request;
  const response = responseStub();
  let nextCalled = false;

  authenticate(request, response as unknown as Response, (() => { nextCalled = true; }) as NextFunction);

  assert.equal(response.statusCode, 401);
  assert.equal(nextCalled, false);
});

test("authorization rejects an authenticated admissions user with 403", () => {
  const request = { user: { id: "admissions-user", role: "ADMISSIONS" } } as Request;
  const response = responseStub();
  let nextCalled = false;

  authorize("MARKETING")(request, response as unknown as Response, (() => { nextCalled = true; }) as NextFunction);

  assert.equal(response.statusCode, 403);
  assert.equal(nextCalled, false);
});

test("authentication accepts a signed marketing token", () => {
  const token = jwt.sign(
    { sub: "marketing-user", role: "MARKETING" },
    process.env.JWT_SECRET as string,
  );
  const request = {
    headers: { authorization: `Bearer ${token}` },
    cookies: {},
  } as unknown as Request;
  const response = responseStub();
  let nextCalled = false;

  authenticate(request, response as unknown as Response, (() => { nextCalled = true; }) as NextFunction);

  assert.equal(request.user?.role, "MARKETING");
  assert.equal(nextCalled, true);
});
