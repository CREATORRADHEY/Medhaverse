import React, { createContext, useContext, useMemo, useState } from 'react';

export type Role = 'producer' | 'buyer' | 'reviewer';
const Session = createContext<{ role: Role; setRole: (role: Role) => void; organisationId: string | null }>({role:'producer',setRole:()=>{},organisationId:'producer'});

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [role, setRole] = useState<Role>('producer');
  const value = useMemo(() => ({ role, setRole, organisationId: role === 'reviewer' ? null : role }), [role]);
  return <Session.Provider value={value}>{children}</Session.Provider>;
}
export const useSession = () => useContext(Session);
