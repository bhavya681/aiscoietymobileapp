import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import { Platform, Alert } from "react-native";
import { api } from "@/api/client";

export async function downloadAndSharePdf(
  url: string,
  filename: string,
  authToken?: string | null
): Promise<void> {
  try {
    const headers: Record<string, string> = {
      Accept: "application/pdf",
    };

    if (authToken) {
      headers["Authorization"] = `Bearer ${authToken}`;
      if (Platform.OS !== "web") {
        headers["Cookie"] = `token=${authToken}`;
      }
    }

    const response = await fetch(`${api.defaults.baseURL}${url}`, {
      method: "GET",
      headers,
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => "");
      throw new Error(
        `Failed to download PDF: ${response.status} ${errorText}`
      );
    }

    const blob = await response.blob();
    const arrayBuffer = await blob.arrayBuffer();
    const base64 = arrayBufferToBase64(arrayBuffer);

    if (Platform.OS === "web") {
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(blobUrl);
      return;
    }

    const fileUri = `${FileSystem.cacheDirectory}${filename}`;
    await FileSystem.writeAsStringAsync(fileUri, base64, {
      encoding: FileSystem.EncodingType.Base64,
    });

    const isAvailable = await Sharing.isAvailableAsync();
    if (isAvailable) {
      await Sharing.shareAsync(fileUri, {
        mimeType: "application/pdf",
        UTI: "com.adobe.pdf",
        dialogTitle: `Share ${filename}`,
      });
    } else {
      Alert.alert(
        "Saved",
        `PDF saved to ${fileUri}. Use a file manager to access it.`
      );
    }
  } catch (error) {
    console.error("PDF download/share error:", error);
    Alert.alert(
      "Error",
      error instanceof Error ? error.message : "Failed to download PDF"
    );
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
  await downloadAndSharePdf(`/billing/${billId}/pdf`, filename, authToken);
}