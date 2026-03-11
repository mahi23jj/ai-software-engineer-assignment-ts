### 1. What was the bug?

There were two issues.

**Bug 1 - Token refresh logic**

The original condition relied on a truthiness check:

```ts
!this.oauth2Token || (this.oauth2Token instanceof OAuth2Token && this.oauth2Token.expired)
```

Since plain objects are truthy in JavaScript, a token stored as a plain object (e.g. `{ accessToken, expiresAt }`) would bypass the refresh logic even though it was not a valid `OAuth2Token` instance. As a result, the client could skip refreshing an invalid token.

**safety/scalability issue - Header mutation**

When adding the `Authorization` header, the code reused `opts.headers` directly. This mutated the caller's object, which could cause unexpected side effects if the same headers object was reused elsewhere.

---

### 2. Why did it happen?

The bug occurred because the conditional logic did not fully align with the `TokenState` type:

* `OAuth2Token`
* `Record<string, unknown>` (plain object)
* `null`

The original condition only handled `null` and expired `OAuth2Token` instances. A plain object is truthy but not an `OAuth2Token`, so the condition evaluated to `false` and the refresh step was skipped.

The header issue happened because the function modified the same object provided by the caller instead of working on a copy.

---

### 3. Why does your fix solve it?

**Fix for token refresh**

```ts
if (!(this.oauth2Token instanceof OAuth2Token) || this.oauth2Token.expired) {
	this.refreshOAuth2();
}
```

This ensures the token is refreshed whenever:

* the token is **not an `OAuth2Token` instance** (covers `null` and plain objects), or
* the token **is expired**.

This guarantees that only a valid, non-expired `OAuth2Token` is used.

**Fix for header mutation**

A shallow copy of headers is created:

```ts
const headers = { ...(opts?.headers ?? {}) };
```

This prevents mutating the caller's object while still allowing the client to safely add the `Authorization` header.

---

### 4. What's one realistic edge case your tests still don't cover?

One realistic edge case is when `api` is `false` but a token exists. In this situation, the client should not refresh the token or add an `Authorization` header. Adding a test for this case would verify that authentication logic is only applied when `api` requests are explicitly enabled.