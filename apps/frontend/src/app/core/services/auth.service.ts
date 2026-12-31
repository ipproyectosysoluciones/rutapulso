import {
  Injectable,
  signal,
  computed,
  effect,
  inject,
  PLATFORM_ID,
} from "@angular/core";
import { isPlatformBrowser } from "@angular/common";
import { HttpClient } from "@angular/common/http";
import { Router } from "@angular/router";
import { tap } from "rxjs";
import { environment } from "../../../environments/environment";
import {
  User,
  UserRole,
  AuthTokens,
  LoginRequest,
  RegisterRequest,
  RefreshTokenRequest,
  ForgotPasswordRequest,
  ResetPasswordRequest,
  ChangePasswordRequest,
  UserProfileUpdate,
  DEFAULT_PERMISSIONS_BY_ROLE,
  Permission,
  hasPermission,
  hasRole,
} from "../models/user.model";

@Injectable({
  providedIn: "root",
})
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);
  private platformId = inject(PLATFORM_ID);

  // State signals
  private _user = signal<User | null>(null);
  private _accessToken = signal<string | null>(null);
  private _refreshToken = signal<string | null>(null);
  private _isAuthenticated = signal(false);
  private _isLoading = signal(false);
  private _tokenExpiry = signal<number | null>(null);

  // Public computed signals
  readonly currentUser = this._user.asReadonly();
  readonly accessToken = this._accessToken.asReadonly();
  readonly isAuthenticated = this._isAuthenticated.asReadonly();
  readonly isLoading = this._isLoading.asReadonly();
  readonly isTokenExpired = computed(() => {
    const expiry = this._tokenExpiry();
    if (!expiry) return true;
    return Date.now() >= expiry;
  });

  // Permissions computed from role
  readonly permissions = computed(() => {
    const user = this._user();
    if (!user) return [];
    return DEFAULT_PERMISSIONS_BY_ROLE[user.role] || [];
  });

  // Role hierarchy check
  readonly roleLevel = computed(() => {
    const user = this._user();
    if (!user) return 0;
    const hierarchy: Record<UserRole, number> = {
      SUPER_ADMIN: 100,
      ADMIN: 90,
      FLEET_MANAGER: 70,
      OPERATIONS: 65,
      MAINTENANCE_MANAGER: 60,
      CRM_MANAGER: 60,
      FINANCE_MANAGER: 60,
      INVENTORY_MANAGER: 55,
      COMMUNICATIONS_MANAGER: 55,
      AUTOMATION_MANAGER: 55,
      ACCOUNTANT: 50,
      SALES: 45,
      MECHANIC: 40,
      DRIVER: 30,
      VIEWER: 10,
    };
    return hierarchy[user.role] || 0;
  });

  constructor() {
    // Initialize from storage on browser
    if (isPlatformBrowser(this.platformId)) {
      this.loadFromStorage();
    }

    // Auto-refresh token before expiry
    effect(() => {
      const expiry = this._tokenExpiry();
      if (expiry && isPlatformBrowser(this.platformId)) {
        const now = Date.now();
        const timeUntilExpiry = expiry - now;
        // Refresh 5 minutes before expiry
        if (timeUntilExpiry > 0 && timeUntilExpiry < 5 * 60 * 1000) {
          this.refreshAccessToken().catch(() => this.logout());
        }
      }
    });
  }

  private loadFromStorage() {
    try {
      const accessToken = localStorage.getItem("access_token");
      const refreshToken = localStorage.getItem("refresh_token");
      const userJson = localStorage.getItem("user");
      const expiry = localStorage.getItem("token_expiry");

      if (accessToken && refreshToken && userJson && expiry) {
        const expiryTime = parseInt(expiry, 10);
        if (expiryTime > Date.now()) {
          this._accessToken.set(accessToken);
          this._refreshToken.set(refreshToken);
          this._user.set(JSON.parse(userJson));
          this._tokenExpiry.set(expiryTime);
          this._isAuthenticated.set(true);
        } else {
          this.clearStorage();
        }
      }
    } catch (e) {
      console.error("Failed to load auth from storage:", e);
      this.clearStorage();
    }
  }

  private saveToStorage(tokens: AuthTokens, user: User) {
    if (isPlatformBrowser(this.platformId)) {
      const expiryTime = Date.now() + tokens.expiresIn * 1000;
      localStorage.setItem("access_token", tokens.accessToken);
      localStorage.setItem("refresh_token", tokens.refreshToken);
      localStorage.setItem("user", JSON.stringify(user));
      localStorage.setItem("token_expiry", expiryTime.toString());
    }
  }

  private clearStorage() {
    if (isPlatformBrowser(this.platformId)) {
      localStorage.removeItem("access_token");
      localStorage.removeItem("refresh_token");
      localStorage.removeItem("user");
      localStorage.removeItem("token_expiry");
    }
    this._accessToken.set(null);
    this._refreshToken.set(null);
    this._user.set(null);
    this._tokenExpiry.set(null);
    this._isAuthenticated.set(false);
  }

  // API Methods
  login(credentials: LoginRequest) {
    this._isLoading.set(true);
    return this.http
      .post<{ user: User; tokens: AuthTokens }>(
        `${environment.apiUrl}/auth/login`,
        credentials,
      )
      .pipe(
        tap({
          next: (response) => {
            this._user.set(response.user);
            this._accessToken.set(response.tokens.accessToken);
            this._refreshToken.set(response.tokens.refreshToken);
            this._tokenExpiry.set(
              Date.now() + response.tokens.expiresIn * 1000,
            );
            this._isAuthenticated.set(true);
            this.saveToStorage(response.tokens, response.user);
            this._isLoading.set(false);
            this.router.navigate(["/dashboard"]);
          },
          error: () => {
            this._isLoading.set(false);
          },
        }),
      );
  }

  register(data: RegisterRequest) {
    this._isLoading.set(true);
    return this.http
      .post<{ user: User; tokens: AuthTokens }>(
        `${environment.apiUrl}/auth/register`,
        data,
      )
      .pipe(
        tap({
          next: (response) => {
            this._user.set(response.user);
            this._accessToken.set(response.tokens.accessToken);
            this._refreshToken.set(response.tokens.refreshToken);
            this._tokenExpiry.set(
              Date.now() + response.tokens.expiresIn * 1000,
            );
            this._isAuthenticated.set(true);
            this.saveToStorage(response.tokens, response.user);
            this._isLoading.set(false);
            this.router.navigate(["/dashboard"]);
          },
          error: () => {
            this._isLoading.set(false);
          },
        }),
      );
  }

  logout() {
    const refreshToken = this._refreshToken();
    if (refreshToken) {
      this.http
        .post(`${environment.apiUrl}/auth/logout`, { refreshToken })
        .subscribe({
          complete: () => this.clearAndRedirect(),
          error: () => this.clearAndRedirect(),
        });
    } else {
      this.clearAndRedirect();
    }
  }

  private clearAndRedirect() {
    this.clearStorage();
    this.router.navigate(["/auth/login"]);
  }

  refreshAccessToken() {
    const refreshToken = this._refreshToken();
    if (!refreshToken) {
      return Promise.reject(new Error("No refresh token"));
    }

    return this.http
      .post<AuthTokens>(`${environment.apiUrl}/auth/refresh`, {
        refreshToken,
      } as RefreshTokenRequest)
      .toPromise()
      .then((tokens) => {
        if (tokens) {
          this._accessToken.set(tokens.accessToken);
          this._refreshToken.set(tokens.refreshToken);
          this._tokenExpiry.set(Date.now() + tokens.expiresIn * 1000);
          if (isPlatformBrowser(this.platformId)) {
            localStorage.setItem("access_token", tokens.accessToken);
            localStorage.setItem("refresh_token", tokens.refreshToken);
            localStorage.setItem(
              "token_expiry",
              (Date.now() + tokens.expiresIn * 1000).toString(),
            );
          }
        }
      })
      .catch(() => {
        this.logout();
        throw new Error("Token refresh failed");
      });
  }

  forgotPassword(email: string) {
    return this.http.post<void>(`${environment.apiUrl}/auth/forgot-password`, {
      email,
    } as ForgotPasswordRequest);
  }

  resetPassword(data: ResetPasswordRequest) {
    return this.http.post<void>(
      `${environment.apiUrl}/auth/reset-password`,
      data,
    );
  }

  changePassword(data: ChangePasswordRequest) {
    return this.http.post<void>(
      `${environment.apiUrl}/auth/change-password`,
      data,
    );
  }

  updateProfile(data: UserProfileUpdate) {
    return this.http.patch<User>(`${environment.apiUrl}/users/me`, data).pipe(
      tap((user) => {
        this._user.set(user);
        if (isPlatformBrowser(this.platformId)) {
          localStorage.setItem("user", JSON.stringify(user));
        }
      }),
    );
  }

  // Permission helpers
  hasPermission(permission: string | string[]): boolean {
    const required = (
      Array.isArray(permission) ? permission : [permission]
    ) as Permission[];
    return hasPermission(this.permissions(), required);
  }

  hasRole(role: UserRole | UserRole[]): boolean {
    const user = this._user();
    if (!user) return false;
    return hasRole(user.role, role);
  }

  canAccess(requiredRoles: UserRole | UserRole[]): boolean {
    const user = this._user();
    if (!user) return false;
    const requiredArray = Array.isArray(requiredRoles)
      ? requiredRoles
      : [requiredRoles];
    return requiredArray.some(
      (r) =>
        this.roleLevel() >=
        (r === "SUPER_ADMIN"
          ? 100
          : r === "ADMIN"
            ? 90
            : r === "FLEET_MANAGER"
              ? 70
              : r === "OPERATIONS"
                ? 65
                : r === "MAINTENANCE_MANAGER"
                  ? 60
                  : r === "CRM_MANAGER"
                    ? 60
                    : r === "FINANCE_MANAGER"
                      ? 60
                      : r === "INVENTORY_MANAGER"
                        ? 55
                        : r === "COMMUNICATIONS_MANAGER"
                          ? 55
                          : r === "AUTOMATION_MANAGER"
                            ? 55
                            : r === "ACCOUNTANT"
                              ? 50
                              : r === "SALES"
                                ? 45
                                : r === "MECHANIC"
                                  ? 40
                                  : r === "DRIVER"
                                    ? 30
                                    : 10),
    );
  }

  // Get authorization header
  getAuthHeader(): string | null {
    const token = this._accessToken();
    return token ? `Bearer ${token}` : null;
  }
}
