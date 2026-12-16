// Legacy team records use direct GCS URLs. Resolve the same object through
// Firebase's public team rule, without changing the stored record or file.
const bucket = "mukund-website.firebasestorage.app";
const prefix = "https://storage.googleapis.com/" + bucket + "/team/";

export function teamImageUrl(value: string): string {
    if (typeof value !== "string" || !value.startsWith(prefix)) return value;
    try {
        const url = new URL(value);
        if (url.search || url.hash) return value;
        const path = decodeURIComponent(url.pathname.slice(bucket.length + 2));
        if (!/^team\/[^/]+$/.test(path)) return value;
        return "https://firebasestorage.googleapis.com/v0/b/" + bucket + "/o/"
            + encodeURIComponent(path) + "?alt=media";
    } catch {
        return value;
    }
}
