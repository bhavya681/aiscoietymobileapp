import { create } from "zustand";

import {
  changePassword,
  deleteAccount,
  getProfile,
  loginRequest,
  logoutRequest,
  signupRequest,
  updateProfile,
} from "@/api/auth";
import { setAuthToken, setUnauthorizedHandler } from "@/api/client";
import { queryClient } from "@/api/query-client";
import {
  createSociety,
  getSocieties,
  joinSociety,
  switchSociety,
} from "@/api/societies";
import { STORAGE_KEYS } from "@/constants/config";
import { useAssistantStore } from "@/store/assistant-store";
import type {
  ActiveSociety,
  ChangePasswordInput,
  MembershipRole,
  Profile,
  SignupInput,
  SocietySummary,
  UpdateProfileInput,
  AssociationRelationship,
} from "@/types/api";
import { errorMessage } from "@/utils/errors";
import { deleteStoredItem, getStoredItem, setStoredItem } from "@/utils/storage";

export type AuthMode = "bearer" | "cookie";
export type AuthStatus = "loading" | "authenticated" | "unauthenticated";
export type AdminMode = "resident" | "society" | "platform";

type PersistedSession = {
  version: 2;
  token: string | null;
  mode: AuthMode;
  user: Profile | null;
  adminMode: AdminMode;
  savedAt: string;
};

type AuthState = {
  status: AuthStatus;
  hydrated: boolean;
  hydrating: boolean;
  user: Profile | null;
  token: string | null;
  mode: AuthMode;
  adminMode: AdminMode;
  offline: boolean;
  sessionExpired: boolean;
  error: string | null;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (input: SignupInput) => Promise<void>;
  signOut: () => Promise<void>;
  hydrate: () => Promise<void>;
  refreshProfile: () => Promise<Profile | null>;
  saveProfile: (profile: Profile) => Promise<void>;
  updateProfile: (input: UpdateProfileInput) => Promise<Profile>;
  changePassword: (input: ChangePasswordInput) => Promise<void>;
  deleteAccount: () => Promise<void>;
  switchActiveSociety: (societyId: string) => Promise<void>;
  createAndActivateSociety: (input: {
    name: string;
    address?: string;
  }) => Promise<{ inviteCode?: string }>;
  joinAndActivateSociety: (input: { inviteCode: string; flatId: string; relationship: AssociationRelationship }) => Promise<{ pendingApproval?: boolean }>;
  handleUnauthorized: () => void;
  clearError: () => void;
  dismissSessionExpired: () => void;
  setAdminMode: (mode: AdminMode) => void;
};

let hydrating = false;

function persistSession(
  token: string | null,
  mode: AuthMode,
  user: Profile | null,
  adminMode: AdminMode
) {
  const session: PersistedSession = {
    version: 2,
    token,
    mode,
    user,
    adminMode,
    savedAt: new Date().toISOString(),
  };

  return setStoredItem(STORAGE_KEYS.session, JSON.stringify(session));
}

async function clearPersistedSession() {
  await deleteStoredItem(STORAGE_KEYS.session);
}

function clearAccountCaches() {
  queryClient.clear();
  useAssistantStore.getState().reset();
}

function isInvalidSessionError(error: unknown): boolean {
  const status =
    typeof error === "object" && error !== null && "status" in error
      ? (error as { status?: number }).status
      : undefined;

  return status === 401 || status === 403 || status === 404;
}

function fallbackProfileFromLogin(
  loginUser: NonNullable<Awaited<ReturnType<typeof loginRequest>>["user"]>
): Profile {
  return {
    _id: loginUser.id,
    name: loginUser.name,
    email: loginUser.email,
    phone: loginUser.phone ?? "",
    address: loginUser.address ?? "",
    role: loginUser.role,
    activeSocietyId: loginUser.activeSocietyId ?? null,
    activeFlatId: loginUser.activeFlatId ?? null,
    activeSociety: loginUser.activeSociety ?? null,
    societies: loginUser.societies ?? [],
  };
}

function withSocieties(
  profile: Profile,
  societies?: SocietySummary[],
  activeSocietyId?: string | null,
  activeSociety?: ActiveSociety | null
): Profile {
  const list = societies ?? profile.societies ?? [];
  const requestedId = activeSocietyId ?? profile.activeSocietyId ?? null;
  const matchingSociety = requestedId
    ? list.find((society) => society._id === requestedId) ?? null
    : null;
  const providedSociety = activeSociety ?? profile.activeSociety ?? null;
  const validProvidedSociety =
    providedSociety && (!requestedId || providedSociety._id === requestedId)
      ? providedSociety
      : null;
  const active =
    matchingSociety ??
    validProvidedSociety ??
    list.find((society) => society.role === "owner" || society.role === "admin") ??
    list[0] ??
    null;
  const activeId = active?._id ?? requestedId ?? null;

  return {
    ...profile,
    societies: list,
    activeSocietyId: activeId,
    activeSociety: active,
  };
}

export function getActiveMembershipRole(user: Profile | null): MembershipRole | null {
  if (!user) return null;

  const activeId = user.activeSocietyId ?? user.activeSociety?._id ?? null;
  const matchingSociety = activeId
    ? user.societies?.find((society) => society._id === activeId)
    : null;
  const providedSociety =
    user.activeSociety &&
    (!activeId || user.activeSociety._id === activeId)
      ? user.activeSociety
      : null;
  const active =
    matchingSociety ??
    providedSociety ??
    user.societies?.find((society) => society.role === "owner" || society.role === "admin");

  return active?.role ?? null;
}

export function canManageActiveSociety(user: Profile | null): boolean {
  const role = getActiveMembershipRole(user);
  return role === "owner" || role === "admin" || role === "chairman" || role === "secretary" || role === "treasurer";
}

export function canUseSocietyWorkspace(user: Profile | null): boolean {
  const role = getActiveMembershipRole(user);
  return Boolean(role && role !== "resident" && role !== "watchman");
}

export function isPlatformAdmin(user: Profile | null): boolean {
  return user?.platformAdmin === true;
}

export function resolveAdminMode(user: Profile | null, requested: AdminMode): AdminMode {
  if (requested === "resident") return "resident";
  if (requested === "platform" && isPlatformAdmin(user)) return "platform";
  if (requested === "society" && canUseSocietyWorkspace(user)) return "society";
  if (isPlatformAdmin(user)) return "platform";
  if (canUseSocietyWorkspace(user)) return "society";
  return "resident";
}

export const useAuthStore = create<AuthState>((set, get) => ({
  status: "loading",
  hydrated: false,
  hydrating: false,
  user: null,
  token: null,
  mode: "bearer",
  adminMode: "resident",
  offline: false,
  sessionExpired: false,
  error: null,

  hydrate: async () => {
    if (get().hydrated || hydrating) {
      return;
    }

    hydrating = true;
    set({ hydrating: true });

    try {
      const raw = await getStoredItem(STORAGE_KEYS.session);

      if (!raw) {
        setAuthToken(null);
        set({
          status: "unauthenticated",
          hydrated: true,
          hydrating: false,
          user: null,
          token: null,
        });
        return;
      }

      let session: PersistedSession | null = null;

      try {
        session = JSON.parse(raw) as PersistedSession;
      } catch {
        session = null;
      }

      if (
        !session ||
        ![1, 2].includes(session.version) ||
        (!session.token && session.mode !== "cookie")
      ) {
        await clearPersistedSession();
        setAuthToken(null);
        set({
          status: "unauthenticated",
          hydrated: true,
          hydrating: false,
          user: null,
          token: null,
        });
        return;
      }

      setAuthToken(session.token);
      set({
        token: session.token,
        mode: session.mode,
        user: session.user,
        adminMode: session.adminMode ?? "society",
      });

      try {
        const profile = await getProfile();

        const restoredMode = resolveAdminMode(profile, session.adminMode ?? "resident");

        set({
          status: "authenticated",
          hydrated: true,
          hydrating: false,
          user: profile,
          adminMode: restoredMode,
          offline: false,
          sessionExpired: false,
        });

        void persistSession(session.token, session.mode, profile, restoredMode);
      } catch (error) {
        if (isInvalidSessionError(error)) {
          await clearPersistedSession();
          setAuthToken(null);
          set({
            status: "unauthenticated",
            hydrated: true,
            hydrating: false,
            user: null,
            token: null,
            mode: "bearer",
          });
          return;
        }

        if (session.user) {
          set({
            status: "authenticated",
            hydrated: true,
            hydrating: false,
            offline: true,
            user: session.user,
          });
          return;
        }

        setAuthToken(null);
        set({
          status: "unauthenticated",
          hydrated: true,
          hydrating: false,
          user: null,
          token: null,
        });
      }
    } finally {
      hydrating = false;
      set({ hydrating: false });
    }
  },

  signIn: async (email, password) => {
    set({ error: null, sessionExpired: false });

    const result = await loginRequest({
      email: email.trim().toLowerCase(),
      password,
    });

    setAuthToken(result.token);

    let profile: Profile;

    try {
      profile = await getProfile();
    } catch (error) {
      if (!result.token && !result.user) {
        setAuthToken(null);
        throw error;
      }

      if (result.user) {
        profile = fallbackProfileFromLogin(result.user);
      } else {
        throw error;
      }
    }

    if (result.user?.societies || result.user?.activeSociety !== undefined) {
      profile = withSocieties(
        profile,
        result.user?.societies,
        result.user?.activeSocietyId,
        result.user?.activeSociety
      );
    }

    const mode: AuthMode = result.token ? "bearer" : "cookie";
    clearAccountCaches();

    const isPlatAdmin = isPlatformAdmin(profile);
    const canManageSoc = canManageActiveSociety(profile);
    const initialAdminMode: AdminMode = isPlatAdmin ? "platform" : canManageSoc ? "society" : "resident";

    set({
      status: "authenticated",
      hydrated: true,
      user: profile,
      token: result.token,
      mode,
      adminMode: initialAdminMode,
      offline: false,
      sessionExpired: false,
      error: null,
    });

    await persistSession(result.token, mode, profile, initialAdminMode);
  },

  signUp: async (input) => {
    set({ error: null });
    await signupRequest(input);
  },

  signOut: async () => {
    await clearPersistedSession();
    setAuthToken(null);
    clearAccountCaches();
    set({
      status: "unauthenticated",
      user: null,
      token: null,
      mode: "bearer",
      offline: false,
      sessionExpired: false,
      error: null,
    });

    void logoutRequest().catch(() => undefined);
  },

  refreshProfile: async () => {
    try {
      const [profile, societiesRes] = await Promise.all([
        getProfile(),
        getSocieties().catch(() => null),
      ]);
      const merged = societiesRes
        ? withSocieties(profile, societiesRes.societies, societiesRes.activeSocietyId)
        : profile;
      const { token, mode, adminMode } = get();

      const nextAdminMode = resolveAdminMode(merged, adminMode);
      set({ user: merged, adminMode: nextAdminMode, offline: false });
      void persistSession(token, mode, merged, nextAdminMode);

      return merged;
    } catch (error) {
      if (isInvalidSessionError(error)) {
        get().handleUnauthorized();
        return null;
      }

      if (get().user) {
        set({ offline: true });
      }

      return null;
    }
  },

  saveProfile: async (profile) => {
    const { token, mode, adminMode } = get();
    set({ user: profile });
    await persistSession(token, mode, profile, adminMode);
  },

  updateProfile: async (input) => {
    const profile = await updateProfile(input);
    const current = get().user;
    const merged = withSocieties(
      profile,
      current?.societies,
      profile.activeSocietyId ?? current?.activeSocietyId,
      profile.activeSociety ?? current?.activeSociety
    );
    await get().saveProfile(merged);
    return merged;
  },

  changePassword: async (input) => {
    await changePassword(input);
  },

  deleteAccount: async () => {
    await deleteAccount();
    await clearPersistedSession();
    setAuthToken(null);
    clearAccountCaches();
    set({
      status: "unauthenticated",
      user: null,
      token: null,
      mode: "bearer",
      offline: false,
      sessionExpired: false,
    });
  },

  switchActiveSociety: async (societyId) => {
    await switchSociety(societyId);
    clearAccountCaches();
    await get().refreshProfile();
  },

  createAndActivateSociety: async (input) => {
    const society = await createSociety(input);
    clearAccountCaches();
    await get().refreshProfile();
    return { inviteCode: society.inviteCode };
  },

  joinAndActivateSociety: async (input) => {
    const result = await joinSociety(input);
    clearAccountCaches();
    await get().refreshProfile();
    return { pendingApproval: result.pendingApproval };
  },

  handleUnauthorized: () => {
    if (get().status !== "authenticated") {
      return;
    }

    setAuthToken(null);
    void clearPersistedSession();
    clearAccountCaches();
    set({
      status: "unauthenticated",
      user: null,
      token: null,
      mode: "bearer",
      offline: false,
      sessionExpired: true,
      error: null,
    });
  },

  clearError: () => set({ error: null }),

  dismissSessionExpired: () => set({ sessionExpired: false }),

  setAdminMode: (mode: AdminMode) => {
    const { token, user, mode: authMode } = get();
    const nextMode = resolveAdminMode(user, mode);
    set({ adminMode: nextMode });
    if (user) {
      void persistSession(token, authMode, user, nextMode);
    }
  },
}));

setUnauthorizedHandler(() => {
  useAuthStore.getState().handleUnauthorized();
});

export function authErrorMessage(error: unknown): string {
  return errorMessage(error);
}

