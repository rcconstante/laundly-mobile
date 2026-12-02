import { useLocale, useMoney } from "../../shared/i18n/LocaleProvider";
import { useState } from 'react';
import { Linking, Platform, StyleSheet, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import * as Print from 'expo-print';
import createQr from 'qrcode-generator';
import { Action, Copy, ErrorText, Field, Panel } from '../../shared/ui/WorkspaceUI';
import { balanceFor, statusLabels, type Branch, type Load } from '../../entities/owner/model';
import { claimCode } from '../../entities/owner/workspace';
import { websiteUrl } from '../../shared/brand/brand';

function qrData(value: string) {
  const qr = createQr(0, 'M');
  qr.addData(value);
  qr.make();
  return qr.createDataURL(4, 10);
}

export function CodeTile({ value }: { value: string }) {
  const { t } = useLocale();
  return <View style={styles.code}>
    <Image source={{ uri: qrData(value) }} style={styles.qrImage} accessibilityLabel={t("QR code for ") + value} />
    <Copy>{value}</Copy>
  </View>;
}

export async function capturePhoto(): Promise<string | undefined> {
  const pick = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.25, base64: true });
  if (pick.canceled) return;
  const photo = pick.assets[0]?.base64;
  if (!photo || photo.length > 280000) throw new Error('Choose a smaller photo for this device preview.');
  return 'data:image/jpeg;base64,' + photo;
}

export function PhotoField({ photo, onChange }: { photo?: string; onChange: (photo: string | undefined) => void }) {
  const { t } = useLocale();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  return <>
    {photo ? <><Image source={{ uri: photo }} style={styles.photo} contentFit="cover" accessibilityLabel={t("Attached photo")} />
      <Action secondary label={t("Remove photo")} onPress={() => onChange(undefined)} /></> : null}
    <ErrorText message={error} />
    <Action secondary disabled={busy} label={busy ? t("Opening photos…") : t("Attach a photo")} onPress={() => {
      setError('');
      setBusy(true);
      void capturePhoto().then((result) => { if (result) onChange(result); }).catch((reason: unknown) =>
        setError(reason instanceof Error ? reason.message : 'Unable to open photos.')).finally(() => setBusy(false));
    }} />
  </>;
}

const escape = (value: string) => value.replace(/[&<>"']/g, (character) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character] ?? character
));

export function ClaimTicket({ branch, load }: { branch: Branch; load: Load }) {
  const { t } = useLocale();
  const money = useMoney(branch.region?.currency);
  const [error, setError] = useState('');
  const code = claimCode(branch, load.id);
  return <>
    <Copy>{branch.operations?.receiptNote || t("Show this code when collecting your laundry.")}</Copy>
    <CodeTile value={code} />
    <Action secondary label={t("Print claim stub")} onPress={() => {
      const html = '<h1>' + escape(branch.name) + '</h1><h2>Claim stub #' + load.number + '</h2><p>' +
        escape(load.serviceName) + ' · ' + escape(statusLabels[load.status]) + '</p><p>Balance: ' +
        escape(money(balanceFor(load))) + '</p><img src="' + qrData(code) + '" alt="Claim QR"><p>' + escape(code) + '</p><p>' +
        escape(branch.operations?.receiptNote ?? '') + '</p>';
      void Print.printAsync({ html }).catch(() => setError('The print dialog could not open.'));
    }} />
    <ErrorText message={error} />
  </>;
}

export function NativeScan({ onResult }: { onResult: (code: string) => void }) {
  const { t } = useLocale();
  const [permission, requestPermission] = useCameraPermissions();
  if (!permission?.granted) return <Action secondary label={t("Allow camera access")}
    onPress={() => { void requestPermission(); }} />;
  return <CameraView style={styles.camera} barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
    onBarcodeScanned={({ data }) => onResult(data)} />;
}

export function ScanClaim({ branch, onFound, allowHandoff = false }: {
  branch: Branch; onFound?: (load: Load) => string | undefined; allowHandoff?: boolean;
}) {
  const { t } = useLocale();
  const money = useMoney(branch.region?.currency);
  const [code, setCode] = useState('');
  const [load, setLoad] = useState<Load>();
  const [error, setError] = useState('');
  const [scanning, setScanning] = useState(false);
  function lookup(input: string) {
    setScanning(false);
    setCode(input);
    setError('');
    const found = branch.loads.find((item) => claimCode(branch, item.id) === input.trim());
    setLoad(found);
    if (!found) setError('This code does not match a load at your selected branch.');
  }
  const current = branch.loads.find((item) => item.id === load?.id);
  return <Panel title={t("Laundry claim lookup")}>
    <Field label={t("Claim code")} value={code} onChangeText={setCode} autoCapitalize="none" />
    <Action label={t("Find laundry")} onPress={() => lookup(code)} />
    {Platform.OS !== 'web' && <Action secondary label={scanning ? t("Close camera") : t("Scan QR code")} onPress={() => setScanning(!scanning)} />}
    {scanning && <NativeScan onResult={lookup} />}
    <ErrorText message={error} />
    {current && <>
      <Copy>{t("Load #") + current.number + ' · ' + t(statusLabels[current.status])}</Copy>
      <Copy>{t("Outstanding: ") + money(balanceFor(current))}</Copy>
      {allowHandoff && current.status === 'ready' && <Action label={t("Confirm laundry release")}
        onPress={() => setError(onFound?.(current) ?? '')} />}
    </>}
  </Panel>;
}

export function openDirections(address: string) {
  return Linking.openURL('https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(address));
}
export const publicTrackingUrl = websiteUrl + '/track';

const styles = StyleSheet.create({
  qrImage: { height: 132, width: 132, backgroundColor: '#fff' },
  code: { alignItems: 'center', gap: 8 },
  camera: { minHeight: 230, borderRadius: 12, overflow: 'hidden' },
  photo: { width: '100%', height: 180, borderRadius: 12 },
});
