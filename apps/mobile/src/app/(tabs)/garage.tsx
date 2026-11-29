// Garage (design/stitch/2_set_up_your_profile): your photo, name and car.
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/Avatar';
import { CarSilhouette } from '@/components/CarSilhouette';
import { Icon } from '@/components/Icon';
import { MemberMarker } from '@/components/MemberMarker';
import {
  BODY_STYLES,
  carTag,
  firstNameOf,
  initialsOf,
  useProfile,
  type Profile,
} from '@/features/profile/profileStore';
import type { PaintColor } from '@/theme/paint';
import { radii, spacing, touchTarget } from '@/theme/tokens';
import { isValidPhone, MAX_CONTACTS, useSos } from '@/features/sos/sosStore';
import { makeStyles, useAppearance, useTheme, type Appearance } from '@/theme/theme';
import { fonts, type } from '@/theme/typography';

const PAINTS: { id: PaintColor; label: string }[] = [
  { id: 'blue', label: 'Blue' },
  { id: 'purple', label: 'Purple' },
  { id: 'green', label: 'Green' },
  { id: 'yellow', label: 'Yellow' },
  { id: 'white', label: 'White' },
];

const PICKER_OPTIONS: ImagePicker.ImagePickerOptions = {
  mediaTypes: ['images'],
  allowsEditing: true,
  aspect: [1, 1],
  quality: 0.7,
};

export default function Garage() {
  const styles = useStyles();
  // The form starts from the saved profile, so wait until it has been read from disk.
  const hydrated = useProfile((s) => s.hydrated);
  if (!hydrated) return <View style={styles.screen} />;
  return <GarageForm />;
}

function GarageForm() {
  const styles = useStyles();
  const { colors, paint } = useTheme();
  const insets = useSafeAreaInsets();
  const { profile, save } = useProfile();
  const [draft, setDraft] = useState<Profile>(() => useProfile.getState().profile);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  const update = (patch: Partial<Profile>) => {
    setDraft((d) => ({ ...d, ...patch }));
    setSavedAt(null);
  };

  const takePhoto = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Camera is off', 'Allow the camera in Settings to take a profile photo.');
      return;
    }
    const res = await ImagePicker.launchCameraAsync(PICKER_OPTIONS);
    if (!res.canceled && res.assets[0]) update({ photoUri: res.assets[0].uri });
  };

  const choosePhoto = async () => {
    const res = await ImagePicker.launchImageLibraryAsync(PICKER_OPTIONS);
    if (!res.canceled && res.assets[0]) update({ photoUri: res.assets[0].uri });
  };

  const name = draft.displayName.trim();
  const canSave = name.length > 0 && !saving;
  const dirty = JSON.stringify(draft) !== JSON.stringify(profile);

  const onSave = async () => {
    setSaving(true);
    try {
      await save({ ...draft, displayName: name, carModel: draft.carModel.trim() });
      setSavedAt(Date.now());
    } catch (e) {
      Alert.alert('Could not save', String(e));
    } finally {
      setSaving(false);
    }
  };

  const carPaint = paint[draft.paint];

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + spacing.md }]}
      keyboardShouldPersistTaps="handled">
      <View style={styles.header}>
        <View>
          <Text style={styles.eyebrow}>Garage</Text>
          <Text style={styles.title}>Your identity</Text>
        </View>
        <View style={styles.chip}>
          <Text style={styles.chipText}>Face on the grid</Text>
        </View>
      </View>

      {/* 1 · Driver */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>1 · Driver</Text>
        <View style={styles.photoRow}>
          <View>
            <Avatar
              initials={initialsOf(draft.displayName)}
              paint={draft.paint}
              photoUrl={draft.photoUri}
              size={96}
            />
            <View style={styles.camBadge}>
              <Icon name="photo_camera" size={16} color={colors.onPrimary} />
            </View>
          </View>
          <View style={styles.photoButtons}>
            <Pressable accessibilityRole="button" onPress={takePhoto} style={styles.secondary}>
              <Icon name="photo_camera" size={20} color={colors.primary} />
              <Text style={styles.secondaryText}>Take photo</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={choosePhoto} style={styles.secondary}>
              <Icon name="photo_library" size={20} color={colors.textMuted} />
              <Text style={styles.secondaryText}>Choose from library</Text>
            </Pressable>
          </View>
        </View>
        {draft.photoUri ? (
          <Pressable accessibilityRole="button" onPress={() => update({ photoUri: null })}>
            <Text style={styles.link}>Use initials instead</Text>
          </Pressable>
        ) : null}

        <Text style={styles.fieldLabel}>Display name</Text>
        <TextInput
          value={draft.displayName}
          onChangeText={(v) => update({ displayName: v })}
          placeholder="Your name"
          placeholderTextColor={colors.textMuted}
          autoCapitalize="words"
          maxLength={40}
          style={styles.input}
        />
      </View>

      {/* 2 · Car */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>2 · Your car</Text>
        <View style={styles.bodyGrid}>
          {BODY_STYLES.map((b) => {
            const on = draft.bodyStyle === b.id;
            return (
              <Pressable
                key={b.id}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                accessibilityLabel={b.label}
                onPress={() => update({ bodyStyle: b.id })}
                style={[styles.bodyCard, on && styles.bodyCardOn]}>
                <CarSilhouette style={b.id} color={on ? carPaint : colors.outline} width={84} />
                <Text style={[styles.bodyLabel, on && { color: colors.text }]}>{b.label}</Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.twoCol}>
          <View style={{ flex: 2 }}>
            <Text style={styles.fieldLabel}>Car model</Text>
            <TextInput
              value={draft.carModel}
              onChangeText={(v) => update({ carModel: v })}
              placeholder="e.g. Mazda RX-8"
              placeholderTextColor={colors.textMuted}
              autoCapitalize="words"
              maxLength={30}
              style={styles.input}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.fieldLabel}>Year</Text>
            <TextInput
              value={draft.carYear}
              onChangeText={(v) => update({ carYear: v.replace(/\D/g, '').slice(0, 4) })}
              placeholder="Year"
              placeholderTextColor={colors.textMuted}
              keyboardType="number-pad"
              maxLength={4}
              style={styles.input}
            />
          </View>
        </View>

        <Text style={styles.fieldLabel}>Paint color</Text>
        <View style={styles.swatches}>
          {PAINTS.map((p) => {
            const on = draft.paint === p.id;
            return (
              <Pressable
                key={p.id}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                accessibilityLabel={p.label}
                onPress={() => update({ paint: p.id })}
                style={[styles.swatchRing, on && { borderColor: colors.text }]}>
                <View style={[styles.swatch, { backgroundColor: paint[p.id] }]} />
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Preview */}
      <View style={[styles.card, styles.preview]}>
        <View style={{ flex: 1, gap: spacing.xs }}>
          <Text style={styles.fieldLabel}>Map preview</Text>
          <Text style={styles.previewText}>How your crew sees you</Text>
          <Text style={[styles.previewTag, { color: carPaint }]}>{carTag(draft)}</Text>
          <CarSilhouette style={draft.bodyStyle} color={carPaint} width={110} />
        </View>
        <MemberMarker
          initials={initialsOf(draft.displayName)}
          paint={draft.paint}
          label={firstNameOf(draft.displayName) || 'You'}
          photoUrl={draft.photoUri}
        />
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: !canSave }}
        disabled={!canSave}
        onPress={onSave}
        style={[styles.cta, !canSave && styles.ctaDisabled]}>
        <Icon
          name={savedAt && !dirty ? 'check' : 'garage'}
          size={22}
          color={canSave ? colors.onPrimary : colors.textMuted}
        />
        <Text style={[styles.ctaText, !canSave && { color: colors.textMuted }]}>
          {saving ? 'Saving…' : savedAt && !dirty ? 'Saved to garage' : 'Save to garage'}
        </Text>
      </Pressable>
      {!name ? <Text style={styles.hint}>Add your name to save.</Text> : null}

      <EmergencyContactsCard />

      <AppearanceCard />
    </ScrollView>
  );
}

/** Up to 3 people who get your SOS text. Saved on the phone straight away. */
function EmergencyContactsCard() {
  const styles = useStyles();
  const { colors } = useTheme();
  const contacts = useSos((s) => s.contacts);
  const addContact = useSos((s) => s.addContact);
  const removeContact = useSos((s) => s.removeContact);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const full = contacts.length >= MAX_CONTACTS;
  const canAdd = name.trim().length > 0 && isValidPhone(phone) && !full;

  const add = () => {
    if (!canAdd) return;
    addContact(name, phone);
    setName('');
    setPhone('');
  };

  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Emergency contacts</Text>
      <Text style={styles.muted}>
        {'When you send an SOS, they get a text with your location. Kept on this phone only.'}
      </Text>
      {contacts.map((c) => (
        <View key={c.id} style={styles.contactRow}>
          <Icon name="contact_phone" size={22} color={colors.statusDanger} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={styles.contactName} numberOfLines={1}>
              {c.name}
            </Text>
            <Text style={styles.muted}>{c.phone}</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Remove ${c.name}`}
            onPress={() => removeContact(c.id)}
            hitSlop={12}>
            <Icon name="delete" size={22} color={colors.textMuted} />
          </Pressable>
        </View>
      ))}
      {full ? (
        <Text style={styles.muted}>{`That's the maximum of ${MAX_CONTACTS}.`}</Text>
      ) : (
        <>
          <View style={styles.twoCol}>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Name"
              placeholderTextColor={colors.textMuted}
              autoCapitalize="words"
              maxLength={30}
              style={[styles.input, { flex: 1 }]}
            />
            <TextInput
              value={phone}
              onChangeText={setPhone}
              placeholder="Mobile number"
              placeholderTextColor={colors.textMuted}
              keyboardType="phone-pad"
              maxLength={18}
              style={[styles.input, { flex: 1.3 }]}
            />
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: !canAdd }}
            disabled={!canAdd}
            onPress={add}
            style={[styles.secondary, !canAdd && { opacity: 0.5 }]}>
            <Icon name="person_add" size={20} color={colors.statusDanger} />
            <Text style={styles.secondaryText}>Add contact</Text>
          </Pressable>
        </>
      )}
    </View>
  );
}
const APPEARANCES: { id: Appearance; label: string; icon: 'brightness_auto' | 'light_mode' | 'dark_mode' }[] =
  [
    { id: 'system', label: 'System', icon: 'brightness_auto' },
    { id: 'light', label: 'Light', icon: 'light_mode' },
    { id: 'dark', label: 'Dark', icon: 'dark_mode' },
  ];

/** App-wide light / dark setting. Applies straight away (not part of Save to garage). */
function AppearanceCard() {
  const styles = useStyles();
  const { colors } = useTheme();
  const appearance = useAppearance((s) => s.appearance);
  const setAppearance = useAppearance((s) => s.setAppearance);
  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>Appearance</Text>
      <View style={styles.segments}>
        {APPEARANCES.map((a) => {
          const on = appearance === a.id;
          return (
            <Pressable
              key={a.id}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              accessibilityLabel={`${a.label} appearance`}
              onPress={() => setAppearance(a.id)}
              style={[styles.segment, on && styles.segmentOn]}>
              <Icon name={a.icon} size={22} color={on ? colors.primaryText : colors.textMuted} />
              <Text style={[styles.segmentLabel, on && styles.segmentLabelOn]}>{a.label}</Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={styles.muted}>{"System follows your phone's dark mode setting."}</Text>
    </View>
  );
}
const useStyles = makeStyles((colors) => ({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: spacing.md, paddingBottom: spacing.xl, gap: spacing.md },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  eyebrow: { ...type.label, color: colors.primaryText },
  title: { ...type.display, color: colors.text, marginTop: spacing.xs },
  chip: {
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: spacing.xs + 2,
    borderRadius: radii.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.outline,
  },
  chipText: { ...type.label, color: colors.textMuted },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.outlineSubtle,
    padding: spacing.md,
    gap: spacing.sm,
  },
  cardTitle: { ...type.headline, color: colors.text },
  photoRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginTop: spacing.xs },
  camBadge: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.primary,
    borderWidth: 2,
    borderColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoButtons: { flex: 1, gap: spacing.sm },
  secondary: {
    minHeight: touchTarget,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.outline,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  secondaryText: { ...type.label, fontSize: 15, color: colors.text },
  link: { ...type.label, color: colors.primaryText, paddingVertical: spacing.xs },
  fieldLabel: { ...type.label, color: colors.textMuted, marginTop: spacing.sm },
  input: {
    minHeight: touchTarget + 4,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.outline,
    paddingHorizontal: spacing.md,
    color: colors.text,
    fontFamily: fonts.body,
    fontSize: 15,
  },
  bodyGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.xs },
  bodyCard: {
    width: '31.5%',
    minHeight: 92,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1.5,
    borderColor: colors.outline,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
  },
  bodyCardOn: { borderColor: colors.primary },
  bodyLabel: { ...type.label, color: colors.textMuted },
  twoCol: { flexDirection: 'row', gap: spacing.sm },
  swatches: { flexDirection: 'row', gap: spacing.sm + 4 },
  swatchRing: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 2,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatch: { width: 40, height: 40, borderRadius: 20 },
  preview: { flexDirection: 'row', alignItems: 'center' },
  previewText: { ...type.body, color: colors.text },
  previewTag: { ...type.label, fontSize: 15 },
  cta: {
    minHeight: 56,
    borderRadius: radii.lg,
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  ctaDisabled: { backgroundColor: colors.surfaceMuted },
  ctaText: { ...type.headline, color: colors.onPrimary },
  hint: { ...type.label, color: colors.textMuted, textAlign: 'center' },
  muted: { ...type.body, color: colors.textMuted },
  contactRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: touchTarget },
  contactName: { ...type.body, fontFamily: fonts.bodyStrong, color: colors.text },
  segments: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xs },
  segment: {
    flex: 1,
    minHeight: touchTarget + 8,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1.5,
    borderColor: colors.outline,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  segmentOn: { borderColor: colors.primary },
  segmentLabel: { ...type.label, color: colors.textMuted },
  segmentLabelOn: { color: colors.text },
}));
