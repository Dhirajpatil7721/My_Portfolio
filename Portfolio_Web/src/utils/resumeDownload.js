import Dhiraj_Patil from "../../public/Dhiraj_Patil.pdf";

/**
 * Triggers a browser file download for a URL or blob object URL.
 */
export function triggerFileDownload(url, filename) {
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Downloads the active resume PDF from the backend API, falling back to the bundled static PDF.
 */
export async function downloadResume() {
  const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "/api";
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 5000);

  try {
    const response = await fetch(`${API_BASE_URL}/resume`, {
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    const contentType = response.headers.get("content-type") || "";
    if (response.ok && contentType.includes("application/pdf")) {
      const blob = await response.blob();
      if (blob.size > 0) {
        const rawHeader = response.headers.get("x-resume-filename");
        let dbFilename = "Dhiraj_Patil_Resume.pdf";
        if (rawHeader) {
          try {
            dbFilename = decodeURIComponent(rawHeader);
          } catch {
            dbFilename = rawHeader;
          }
        }
        const objectUrl = URL.createObjectURL(blob);
        triggerFileDownload(objectUrl, dbFilename);
        setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
        return;
      }
    }
  } catch {
    // Fall back to static frontend resume if DB or network is unavailable
  } finally {
    clearTimeout(timeoutId);
  }

  triggerFileDownload(Dhiraj_Patil, "Dhiraj_Patil_Resume.pdf");
}
