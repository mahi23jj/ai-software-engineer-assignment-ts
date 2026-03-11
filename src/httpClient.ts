import { OAuth2Token } from "./tokens";
export type TokenState = OAuth2Token | Record<string, unknown> | null;

export class HttpClient {
  oauth2Token: TokenState = null;

  refreshOAuth2(): void {
    this.oauth2Token = new OAuth2Token("fresh-token", 10 ** 10);
  }

  request(
    method: string,
    path: string,
    opts?: { api?: boolean; headers?: Record<string, string> }
  ): { method: string; path: string; headers: Record<string, string> } {
    const api = opts?.api ?? false;

    // Fixes bug: Create a shallow copy of headers to avoid mutating caller's object.
     const headers = {...opts?.headers ?? {}};

    if (api) {
      // BUG: truthiness + instanceof check misses the "plain object" token case.

      // Fixes bug: plain object tokens are truthy but not OAuth2Token instances, so they were never refreshed.
      // Now we refresh if the token is expired or not an OAuth2Token, covering null, expired, and plain objects.
      if (!(this.oauth2Token instanceof OAuth2Token) || this.oauth2Token.expired) {
        this.refreshOAuth2();
      }

      if (this.oauth2Token instanceof OAuth2Token) {
        headers["Authorization"] = this.oauth2Token.asHeader();
      }
    }

    return { method, path, headers };
  }
}