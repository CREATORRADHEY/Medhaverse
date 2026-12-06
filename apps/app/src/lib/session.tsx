import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, type MeResponse, type OrganisationSummary, type Role } from './api';

export type { Role };

type SessionContextValue = {
  role: Role;
  setRole: (role: Role) => void;
  organisationId: string | null;
  setOrganisationId: (id: string | null) => void;
  organisations: OrganisationSummary[];
  activeOrganisation: OrganisationSummary | null;
  me: MeResponse | null;
  apiOnline: boolean | null;
  refreshMe: () => Promise<void>;
};

const DEFAULT_ORG: Record<Role, string | null> = {
  producer: 'producer',
  operator: 'producer',
  buyer: 'buyer',
  compliance: 'producer',
  reviewer: null,
};

const Session = createContext<SessionContextValue>({
  role: 'producer',
  setRole: () => {},
  organisationId: 'producer',
  setOrganisationId: () => {},
  organisations: [],
  activeOrganisation: null,
  me: null,
  apiOnline: null,
  refreshMe: async () => {},
});

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [role, setRoleState] = useState<Role>('producer');
  const [selectedOrgId, setSelectedOrgId] = useState<string | null>('producer');
  const [me, setMe] = useState<MeResponse | null>(null);
  const [apiOnline, setApiOnline] = useState<boolean | null>(null);

  const applyMeSuccess = useCallback(
    (data: MeResponse, currentRole: Role) => {
      setMe(data);
      setApiOnline(true);
      if (currentRole === 'reviewer') {
        setSelectedOrgId(null);
      } else {
        setSelectedOrgId((prev) => {
          if (prev && data.organisations.some((o) => o.id === prev)) return prev;
          return data.activeOrganisationId ?? data.organisations[0]?.id ?? DEFAULT_ORG[currentRole];
        });
      }
    },
    []
  );

  const applyMeFailure = useCallback((currentRole: Role) => {
    setApiOnline(false);
    setMe(null);
    setSelectedOrgId(DEFAULT_ORG[currentRole]);
  }, []);

  const refreshMe = useCallback(async () => {
    try {
      const data = await api<MeResponse>(role, '/v1/me');
      applyMeSuccess(data, role);
    } catch {
      applyMeFailure(role);
    }
  }, [role, applyMeSuccess, applyMeFailure]);

  useEffect(() => {
    let active = true;
    api<MeResponse>(role, '/v1/me')
      .then((data) => {
        if (active) applyMeSuccess(data, role);
      })
      .catch(() => {
        if (active) applyMeFailure(role);
      });
    return () => {
      active = false;
    };
  }, [role, applyMeSuccess, applyMeFailure]);

  const setRole = useCallback((nextRole: Role) => {
    setRoleState(nextRole);
    setSelectedOrgId(DEFAULT_ORG[nextRole]);
  }, []);

  const organisations = useMemo(() => me?.organisations ?? [], [me]);
  const activeOrganisation = useMemo(
    () => organisations.find((o) => o.id === selectedOrgId) ?? null,
    [organisations, selectedOrgId]
  );

  const value = useMemo(
    () => ({
      role,
      setRole,
      organisationId: role === 'reviewer' ? null : selectedOrgId ?? DEFAULT_ORG[role],
      setOrganisationId: setSelectedOrgId,
      organisations,
      activeOrganisation,
      me,
      apiOnline,
      refreshMe,
    }),
    [role, setRole, selectedOrgId, organisations, activeOrganisation, me, apiOnline, refreshMe]
  );

  return <Session.Provider value={value}>{children}</Session.Provider>;
}

export const useSession = () => useContext(Session);
