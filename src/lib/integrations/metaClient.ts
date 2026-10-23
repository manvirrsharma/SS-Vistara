import crypto from "crypto";
import { parseBudgetValue } from "@/lib/leadImport/normalize";

export interface MetaLeadData {
  id: string; // leadgen_id
  created_time: string;
  ad_id?: string;
  ad_name?: string;
  adset_id?: string;
  adset_name?: string;
  campaign_id?: string;
  campaign_name?: string;
  form_id: string;
  page_id?: string;
  field_data: Array<{
    name: string;
    values: string[];
  }>;
}

export interface NormalizedMetaLead {
  externalLeadId: string;
  name: string;
  phone: string;
  email?: string | null;
  requirement?: string | null;
  interestedType?: string | null;
  budgetMin?: number | null;
  budgetMax?: number | null;
  preferredLocation?: string | null;
  preferredConfig?: string | null;
  notes?: string | null;
  campaignName?: string | null;
  formId: string;
  pageId?: string;
  createdTime?: string;
}

export interface MetaApiClientOptions {
  apiVersion?: string;
  timeoutMs?: number;
}

/**
 * Meta Graph API Client Adapter for Lead Ads
 * Allows injection of a custom fetcher for testing without live Meta credentials.
 */
export class MetaApiClient {
  private apiVersion: string;
  private timeoutMs: number;
  private fetchFn: typeof fetch;

  constructor(options: MetaApiClientOptions = {}, customFetch?: typeof fetch) {
    this.apiVersion = options.apiVersion || "v21.0";
    this.timeoutMs = options.timeoutMs || 10000;
    this.fetchFn = customFetch || fetch;
  }

  /**
   * Fetches lead details from Meta Graph API using the leadgen_id and page/system access token.
   * Documentation: https://developers.facebook.com/docs/graph-api/reference/lead/
   */
  async fetchLead(leadgenId: string, accessToken: string, appSecret?: string): Promise<MetaLeadData> {
    if (!leadgenId?.trim()) {
      throw new Error("Missing Meta leadgen_id.");
    }
    if (!accessToken?.trim()) {
      throw new Error("Missing Meta Access Token.");
    }

    const cleanLeadId = leadgenId.trim();
    let url = `https://graph.facebook.com/${this.apiVersion}/${cleanLeadId}?access_token=${encodeURIComponent(
      accessToken.trim()
    )}`;

    // Optional App Secret Proof for enhanced Graph API security
    if (appSecret?.trim()) {
      const appSecretProof = crypto
        .createHmac("sha256", appSecret.trim())
        .update(accessToken.trim())
        .digest("hex");
      url += `&appsecret_proof=${appSecretProof}`;
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), this.timeoutMs);

    let res: Response;
    try {
      res = await this.fetchFn(url, {
        method: "GET",
        headers: {
          Accept: "application/json",
          "User-Agent": "EstateCore-Meta-Connector/1.0",
        },
        signal: controller.signal,
      });
    } catch (err: any) {
      if (err.name === "AbortError") {
        throw new Error(`Meta Graph API timeout after ${this.timeoutMs}ms.`);
      }
      throw new Error(`Meta Graph API network error: ${err.message}`);
    } finally {
      clearTimeout(timeout);
    }

    const rawText = await res.text();
    let data: any;
    try {
      data = JSON.parse(rawText);
    } catch {
      throw new Error(`Meta Graph API returned unparseable response: HTTP ${res.status}`);
    }

    if (!res.ok || data.error) {
      const errorObj = data.error || {};
      const errMsg = errorObj.message || `HTTP ${res.status}`;
      const errCode = errorObj.code;
      const errSubcode = errorObj.error_subcode;

      // Rate limit error classification (Meta error code 4, 17, 32, 613)
      if (errCode === 4 || errCode === 17 || errCode === 32 || errCode === 613) {
        throw new Error(`META_RATE_LIMIT: Meta Graph API rate limit exceeded: ${errMsg}`);
      }

      // Expired / Invalid token error classification (Meta error code 190)
      if (errCode === 190) {
        throw new Error(`META_AUTH_EXPIRED: Meta Access Token is invalid or expired (subcode ${errSubcode}): ${errMsg}`);
      }

      // Permission / Scope denied (Meta error code 10, 200-299)
      if (errCode === 10 || (errCode >= 200 && errCode <= 299)) {
        throw new Error(`META_PERMISSION_DENIED: Meta permissions error: ${errMsg}`);
      }

      // Resource not found / lead already deleted by user or expired (100)
      if (errCode === 100) {
        throw new Error(`META_NOT_FOUND: Meta lead ${cleanLeadId} not found or expired: ${errMsg}`);
      }

      throw new Error(`Meta Graph API Error [${errCode || res.status}]: ${errMsg}`);
    }

    if (!data.id || !Array.isArray(data.field_data)) {
      throw new Error("Malformed Meta lead data: missing 'id' or 'field_data'.");
    }

    return data as MetaLeadData;
  }
}

/**
 * Normalizes field_data array returned by Meta Lead Ads into EstateCore lead fields.
 * Handles common Meta form field keys (full_name, first_name, last_name, phone_number, email, etc.)
 */
export function normalizeMetaLeadFields(metaLead: MetaLeadData): NormalizedMetaLead {
  const fields = metaLead.field_data || [];
  const fieldMap = new Map<string, string>();

  for (const f of fields) {
    if (f.name && Array.isArray(f.values) && f.values.length > 0) {
      const cleanVal = String(f.values[0] || "").trim();
      fieldMap.set(f.name.toLowerCase().trim(), cleanVal);
    }
  }

  // 1. Resolve Name
  let name =
    fieldMap.get("full_name") ||
    fieldMap.get("name") ||
    fieldMap.get("your_name") ||
    fieldMap.get("client_name") ||
    "";

  if (!name) {
    const firstName = fieldMap.get("first_name") || "";
    const lastName = fieldMap.get("last_name") || "";
    name = `${firstName} ${lastName}`.trim();
  }

  // 2. Resolve Phone
  const phone =
    fieldMap.get("phone_number") ||
    fieldMap.get("phone") ||
    fieldMap.get("mobile_number") ||
    fieldMap.get("contact_number") ||
    fieldMap.get("whatsapp_number") ||
    "";

  // 3. Resolve Email
  const email = fieldMap.get("email") || fieldMap.get("email_address") || null;

  // 4. Resolve Configuration / Property Preferences
  const preferredConfig =
    fieldMap.get("configuration") ||
    fieldMap.get("bhk") ||
    fieldMap.get("unit_type") ||
    fieldMap.get("preferred_config") ||
    fieldMap.get("apartment_type") ||
    null;

  const preferredLocation =
    fieldMap.get("location") ||
    fieldMap.get("preferred_location") ||
    fieldMap.get("city") ||
    null;

  // 5. Budget values
  const budgetRaw =
    fieldMap.get("budget") ||
    fieldMap.get("price_range") ||
    fieldMap.get("expected_budget") ||
    null;

  let budgetMin: number | null = null;
  let budgetMax: number | null = null;

  if (budgetRaw) {
    // Check if range e.g. "50L - 1Cr" or "50L to 1Cr"
    const rangeParts = budgetRaw.split(/\s*[-–—to]\s*/i);
    if (rangeParts.length === 2) {
      budgetMin = parseBudgetValue(rangeParts[0]);
      budgetMax = parseBudgetValue(rangeParts[1]);
    } else {
      budgetMax = parseBudgetValue(budgetRaw);
    }
  }

  // 6. Collect all other custom questions into Notes
  const standardKeys = new Set([
    "full_name",
    "name",
    "your_name",
    "client_name",
    "first_name",
    "last_name",
    "phone_number",
    "phone",
    "mobile_number",
    "contact_number",
    "whatsapp_number",
    "email",
    "email_address",
    "configuration",
    "bhk",
    "unit_type",
    "preferred_config",
    "apartment_type",
    "location",
    "preferred_location",
    "city",
    "budget",
    "price_range",
    "expected_budget",
  ]);

  const customNotesList: string[] = [];
  for (const [key, val] of fieldMap.entries()) {
    if (!standardKeys.has(key) && val) {
      customNotesList.push(`${key}: ${val}`);
    }
  }

  const notes = customNotesList.length > 0 ? customNotesList.join("\n") : null;

  return {
    externalLeadId: metaLead.id,
    name,
    phone,
    email,
    requirement: "Buy",
    budgetMin,
    budgetMax,
    preferredLocation,
    preferredConfig,
    notes,
    campaignName: metaLead.campaign_name || null,
    formId: metaLead.form_id,
    pageId: metaLead.page_id,
    createdTime: metaLead.created_time,
  };
}
