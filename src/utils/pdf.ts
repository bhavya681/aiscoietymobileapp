import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import { Platform, Alert } from "react-native";
import { api } from "@/api/client";

type PdfAction = "share" | "download";

function sanitizeFilename(name: string) {
  return name.replace(/[^a-zA-Z0-9._-]+/g, "_").slice(0, 120) || "report.pdf";
}

export function resolveApiUrl(url: string) {
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  const base = api.defaults.baseURL ?? "";
  // Avoid double /api when backend returns canonical /api/... paths.
  if (base.endsWith("/api") && url.startsWith("/api/")) return `${base.slice(0, -4)}${url}`;
  return `${base}${url}`;
}

async function fetchPdf(url: string, authToken?: string | null) {
  const headers: Record<string, string> = { Accept: "application/pdf" };
  if (authToken) {
    headers["Authorization"] = `Bearer ${authToken}`;
    if (Platform.OS !== "web") headers["Cookie"] = `token=${authToken}`;
  }
  const response = await fetch(resolveApiUrl(url), { method: "GET", headers });
  if (!response.ok) {
    const errorText = await response.text().catch(() => "");
    throw new Error(`Failed to download PDF: ${response.status} ${errorText}`);
  }
  return response;
}

async function shareOrSaveNative(fileUri: string, filename: string, action: PdfAction) {
  if (action === "share") {
    const isAvailable = await Sharing.isAvailableAsync();
    if (!isAvailable) {
      Alert.alert("Sharing unavailable", "Sharing is not available on this device. Use Download PDF instead.");
      return;
    }
    await Sharing.shareAsync(fileUri, {
      mimeType: "application/pdf",
      UTI: "com.adobe.pdf",
      dialogTitle: `Share ${filename}`,
    });
    return;
  }

  // Download/save: on Android let user pick a destination via SAF; otherwise keep cached file.
  const saf = (FileSystem as any).StorageAccessFramework;
  if (Platform.OS === "android" && saf?.requestDirectoryPermissionsAsync) {
    const perm = await saf.requestDirectoryPermissionsAsync();
    if (perm.granted) {
      const base64 = await FileSystem.readAsStringAsync(fileUri, { encoding: FileSystem.EncodingType.Base64 });
      const destUri = await saf.createFileAsync(perm.directoryUri, filename, "application/pdf");
      await FileSystem.writeAsStringAsync(destUri, base64, { encoding: FileSystem.EncodingType.Base64 });
      Alert.alert("Saved", "PDF saved successfully.");
      return;
    }
  }

  Alert.alert("Downloaded", `PDF downloaded to app storage:
${fileUri}`);
}

export async function downloadAndSharePdf(
  url: string,
  filename: string,
  authToken?: string | null,
  action: PdfAction = "share"
): Promise<void> {
  const safeName = sanitizeFilename(filename.endsWith(".pdf") ? filename : `${filename}.pdf`);
  try {
    const response = await fetchPdf(url, authToken);
    const blob = await response.blob();

    if (Platform.OS === "web") {
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = safeName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(blobUrl);
      return;
    }

    const arrayBuffer = await blob.arrayBuffer();
    const base64 = arrayBufferToBase64(arrayBuffer);
    const fileUri = `${FileSystem.cacheDirectory}${safeName}`;
    await FileSystem.writeAsStringAsync(fileUri, base64, { encoding: FileSystem.EncodingType.Base64 });
    await shareOrSaveNative(fileUri, safeName, action);
  } catch (error) {
    console.error("PDF download/share error:", error);
    Alert.alert("Error", error instanceof Error ? error.message : "Failed to download PDF");
    throw error;
  }
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  let binary = "";
  const bytes = new Uint8Array(buffer);
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export async function downloadInvoicePdf(
  invoiceId: string,
  authToken?: string | null
): Promise<void> {
  const filename = `invoice-${invoiceId}.pdf`;
  await downloadAndSharePdf(
    `/maintenance/invoice/${invoiceId}/pdf`,
    filename,
    authToken
  );
}

export async function downloadReceiptPdf(
  receiptId: string,
  authToken?: string | null
): Promise<void> {
  const filename = `receipt-${receiptId}.pdf`;
  await downloadAndSharePdf(
    `/maintenance/receipt/${receiptId}/pdf`,
    filename,
    authToken
  );
}

export async function downloadBillPdf(
  billId: string,
  authToken?: string | null
): Promise<void> {
  const filename = `bill-${billId}.pdf`;
  await downloadAndSharePdf(`/maintenance/invoice/${billId}/pdf`, filename, authToken);
}

export async function downloadReportPdf(
  downloadPath: string,
  filename: string,
  authToken?: string | null,
  action: "share" | "download" = "download"
): Promise<void> {
  await downloadAndSharePdf(downloadPath, filename, authToken, action);
}
