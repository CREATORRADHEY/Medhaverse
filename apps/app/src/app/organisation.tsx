import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { Text, View } from 'react-native';
import { api, errorMessage, type EvidenceFile, type Site } from '@/lib/api';
import { useSession } from '@/lib/session';
import {
  Button,
  C,
  ChipSelect,
  Input,
  Notice,
  Pill,
  SectionHead,
  Shell,
  styles,
} from '@/components/medha';

type OrgDetail = {
  id: string;
  name: string;
  registrationRef?: string | null;
  city?: string | null;
  state?: string | null;
  status: string;
  reviewReason?: string | null;
  sites: Site[];
  members: { actorId: string; role: string; status: string; displayName?: string; email?: string }[];
  evidence: EvidenceFile[];
};

export default function OrganisationScreen() {
  const { role, organisationId, refreshMe } = useSession();
  const [org, setOrg] = useState<OrgDetail | null>(null);
  const [error, setError] = useState('');
  const [okMsg, setOkMsg] = useState('');
  const [busy, setBusy] = useState(false);

  // Create org form
  const [newOrgName, setNewOrgName] = useState('');
  const [newOrgCity, setNewOrgCity] = useState('Jaipur');
  const [newOrgRegRef, setNewOrgRegRef] = useState('');

  // Create site form
  const [siteName, setSiteName] = useState('');
  const [siteCity, setSiteCity] = useState('Jaipur');
  const [siteArea, setSiteArea] = useState('');

  // Invite member form
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteName, setInviteName] = useState('');
  const [inviteRole, setInviteRole] = useState<'operator' | 'buyer' | 'compliance' | 'owner'>(
    'operator'
  );
  const [inviteSiteId, setInviteSiteId] = useState('');

  // Org evidence metadata
  const [evTitle, setEvTitle] = useState('');
  const [evFileName, setEvFileName] = useState('');

  const load = useCallback(async () => {
    if (!organisationId || role === 'reviewer') {
      setOrg(null);
      return;
    }
    setError('');
    try {
      const data = await api<OrgDetail>(role, `/v1/organisations/${encodeURIComponent(organisationId)}`);
      setOrg(data);
      if (data.sites.length && !inviteSiteId) {
        setInviteSiteId(data.sites[0].id);
      }
    } catch (e) {
      setError(errorMessage(e));
    }
  }, [organisationId, role, inviteSiteId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const createOrg = async () => {
    setBusy(true);
    setError('');
    setOkMsg('');
    try {
      const created = await api<{ id: string; status: string }>(role, '/v1/organisations', {
        method: 'POST',
        body: {
          name: newOrgName.trim(),
          city: newOrgCity.trim(),
          state: 'Rajasthan',
          registrationRef: newOrgRegRef.trim() || undefined,
        },
      });
      setNewOrgName('');
      setNewOrgRegRef('');
      await refreshMe();
      setOkMsg(`Organisation created (${created.status}). Switch active organisation in the demo bar to manage it.`);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const submitForVerification = async () => {
    if (!org) return;
    setBusy(true);
    setError('');
    try {
      await api(role, `/v1/organisations/${org.id}/submit-verification`, { method: 'POST' });
      await refreshMe();
      await load();
      setOkMsg('Submitted for internal marketplace review (not government accreditation).');
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const addSite = async () => {
    if (!org) return;
    setBusy(true);
    setError('');
    try {
      await api(role, '/v1/sites', {
        method: 'POST',
        body: {
          organisationId: org.id,
          name: siteName.trim(),
          city: siteCity.trim(),
          state: 'Rajasthan',
          industrialArea: siteArea.trim() || undefined,
        },
      });
      setSiteName('');
      setSiteArea('');
      await load();
      setOkMsg('Site added to organisation.');
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const inviteMember = async () => {
    if (!org) return;
    setBusy(true);
    setError('');
    try {
      await api(role, `/v1/organisations/${org.id}/invites`, {
        method: 'POST',
        body: {
          email: inviteEmail.trim(),
          displayName: inviteName.trim() || inviteEmail.trim(),
          role: inviteRole,
          siteIds: inviteRole === 'operator' && inviteSiteId ? [inviteSiteId] : [],
        },
      });
      setInviteEmail('');
      setInviteName('');
      await load();
      setOkMsg('User added to organisation.');
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const addOrgEvidence = async () => {
    if (!org) return;
    setBusy(true);
    setError('');
    try {
      await api(role, '/v1/evidence', {
        method: 'POST',
        body: {
          organisationId: org.id,
          entityType: 'organisation',
          entityId: org.id,
          title: evTitle.trim(),
          docType: 'org_registration',
          fileName: evFileName.trim(),
          mimeType: 'application/pdf',
          sizeBytes: 48000,
        },
      });
      setEvTitle('');
      setEvFileName('');
      await load();
      setOkMsg('Evidence metadata saved for internal review (not government verified).');
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Shell>
      <SectionHead
        eyebrow="ORGANISATION, SITES & PEOPLE"
        title="Manage company onboarding & site access."
        description="Internal marketplace verification checks company identity and site ownership before trading. It never represents government accreditation."
      />

      {role === 'reviewer' ? (
        <Notice>
          Reviewer accounts inspect pending organisations in the Review Queue rather than owning a
          trading tenant.
        </Notice>
      ) : (
        <View style={{ gap: 18 }}>
          {!!error && <Notice error>{error}</Notice>}
          {!!okMsg && <Notice tone="ok">{okMsg}</Notice>}

          {!!org && (
            <View style={styles.card}>
              <View style={[styles.row, { justifyContent: 'space-between' }]}>
                <View style={{ gap: 2 }}>
                  <Text style={{ fontSize: 21, fontWeight: '800', color: C.ink }}>{org.name}</Text>
                  <Text style={styles.small}>
                    {org.city || 'Rajasthan'}, {org.state || 'India'} · Ref:{' '}
                    {org.registrationRef || 'Not provided'}
                  </Text>
                </View>
                <Pill label={org.status} />
              </View>
              {!!org.reviewReason && <Notice>{org.reviewReason}</Notice>}
              {(org.status === 'unverified' || org.status === 'needs_changes') &&
                role === 'producer' && (
                  <Button
                    label="Submit organisation for internal verification"
                    disabled={busy}
                    onPress={submitForVerification}
                    style={{ alignSelf: 'flex-start' }}
                  />
                )}
            </View>
          )}

          {/* Sites & Add Site */}
          {!!org && (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16 }}>
              <View style={[styles.card, { flex: 1, minWidth: 280 }]}>
                <Text style={{ fontSize: 18, fontWeight: '800', color: C.ink }}>
                  Sites ({org.sites.length})
                </Text>
                {org.sites.map((s) => (
                  <View
                    key={s.id}
                    style={{ borderTopWidth: 1, borderColor: C.line, paddingTop: 10, gap: 2 }}
                  >
                    <Text style={{ fontWeight: '700', color: C.ink }}>{s.name}</Text>
                    <Text style={styles.small}>
                      {s.city}, {s.state}
                      {s.industrialArea ? ` · ${s.industrialArea}` : ''}
                    </Text>
                  </View>
                ))}
                {role === 'producer' && (
                  <>
                    <View style={styles.divider} />
                    <Text style={styles.label}>Add site</Text>
                    <Input
                      label="Site name"
                      value={siteName}
                      onChangeText={setSiteName}
                      placeholder="e.g. Neemrana Unit II"
                    />
                    <Input
                      label="City"
                      value={siteCity}
                      onChangeText={setSiteCity}
                      placeholder="e.g. Neemrana"
                    />
                    <Input
                      label="Industrial area (optional)"
                      value={siteArea}
                      onChangeText={setSiteArea}
                      placeholder="e.g. RIICO Phase I"
                    />
                    <Button
                      secondary
                      label="Create site"
                      disabled={busy || siteName.trim().length < 2}
                      onPress={addSite}
                    />
                  </>
                )}
              </View>

              {/* People & Invites */}
              <View style={[styles.card, { flex: 1, minWidth: 280 }]}>
                <Text style={{ fontSize: 18, fontWeight: '800', color: C.ink }}>
                  Team memberships ({org.members.length})
                </Text>
                {org.members.map((m) => (
                  <View
                    key={m.actorId}
                    style={{ borderTopWidth: 1, borderColor: C.line, paddingTop: 10, gap: 3 }}
                  >
                    <View style={[styles.row, { justifyContent: 'space-between' }]}>
                      <Text style={{ fontWeight: '700', color: C.ink }}>
                        {m.displayName || m.actorId}
                      </Text>
                      <Pill label={m.role} tone="neutral" />
                    </View>
                    {!!(m.email || m.actorId) && (
                      <Text style={styles.small}>{m.email || m.actorId}</Text>
                    )}
                  </View>
                ))}
                {role === 'producer' && (
                  <>
                    <View style={styles.divider} />
                    <Text style={styles.label}>Invite team member</Text>
                    <Input
                      label="Work email"
                      value={inviteEmail}
                      onChangeText={setInviteEmail}
                      keyboardType="email-address"
                      placeholder="operator@company.example"
                    />
                    <Input
                      label="Display name"
                      value={inviteName}
                      onChangeText={setInviteName}
                      placeholder="e.g. Suresh Verma"
                    />
                    <ChipSelect
                      label="Role"
                      options={[
                        { value: 'operator', label: 'Site operator' },
                        { value: 'compliance', label: 'Compliance' },
                        { value: 'buyer', label: 'Buyer' },
                        { value: 'owner', label: 'Owner' },
                      ]}
                      value={inviteRole}
                      onChange={setInviteRole}
                    />
                    {inviteRole === 'operator' && org.sites.length > 0 && (
                      <ChipSelect
                        label="Assign site"
                        options={org.sites.map((s) => ({ value: s.id, label: s.name }))}
                        value={inviteSiteId || org.sites[0].id}
                        onChange={setInviteSiteId}
                      />
                    )}
                    <Button
                      secondary
                      label="Send invite"
                      disabled={busy || !inviteEmail.includes('@')}
                      onPress={inviteMember}
                    />
                  </>
                )}
              </View>
            </View>
          )}

          {/* Org Evidence & Create Another Org */}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16 }}>
            {!!org && (
              <View style={[styles.card, { flex: 1, minWidth: 280 }]}>
                <Text style={{ fontSize: 18, fontWeight: '800', color: C.ink }}>
                  Organisation evidence ({org.evidence.length})
                </Text>
                {org.evidence.map((ev) => (
                  <View key={ev.id} style={[styles.row, { justifyContent: 'space-between' }]}>
                    <Text style={styles.small}>
                      {ev.title} ({ev.fileName})
                    </Text>
                    <Pill label={ev.status} />
                  </View>
                ))}
                {role === 'producer' && (
                  <>
                    <Input
                      label="Document title"
                      value={evTitle}
                      onChangeText={setEvTitle}
                      placeholder="e.g. Factory GST & consent copy"
                    />
                    <Input
                      label="File name"
                      value={evFileName}
                      onChangeText={setEvFileName}
                      placeholder="e.g. factory-gst.pdf"
                    />
                    <Button
                      secondary
                      label="Attach metadata"
                      disabled={busy || evTitle.trim().length < 3 || evFileName.trim().length < 3}
                      onPress={addOrgEvidence}
                    />
                  </>
                )}
              </View>
            )}

            <View style={[styles.card, { flex: 1, minWidth: 280 }]}>
              <Text style={{ fontSize: 18, fontWeight: '800', color: C.ink }}>
                Create another organisation
              </Text>
              <Text style={styles.small}>
                Test multi-organisation membership and unverified-company gates.
              </Text>
              <Input
                label="Organisation name"
                value={newOrgName}
                onChangeText={setNewOrgName}
                placeholder="e.g. Kota Corrugated Converters"
              />
              <Input
                label="City"
                value={newOrgCity}
                onChangeText={setNewOrgCity}
                placeholder="e.g. Kota"
              />
              <Input
                label="Registration reference (optional)"
                value={newOrgRegRef}
                onChangeText={setNewOrgRegRef}
                placeholder="Leave blank to start unverified"
              />
              <Button
                label="Create organisation"
                disabled={busy || newOrgName.trim().length < 2}
                onPress={createOrg}
              />
            </View>
          </View>
        </View>
      )}
    </Shell>
  );
}
