/**
 * URL base de la API de CareLog.
 *
 * En desarrollo Docker:
 * http://localhost:3000
 */

const apiUrl =
  import.meta.env.VITE_API_URL || "http://localhost:3000";

export const API_BASE_URL = apiUrl.replace(/\/+$/, "");
