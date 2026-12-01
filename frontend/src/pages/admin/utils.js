export const peso = (n) => (n == null || n === "" ? "—" : `₱${Number(n).toLocaleString()}`);

export const fmtDate = (s) =>
  s
    ? new Date(`${String(s).slice(0, 10)}T00:00:00`).toLocaleDateString("en-US", {
        month: "short", day: "numeric", year: "numeric",
      })
    : "—";

export const timeAgo = (s) => {
  const mins = Math.floor((Date.now() - new Date(String(s).replace(" ", "T"))) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  return hrs < 24 ? `${hrs}h ago` : `${Math.floor(hrs / 24)}d ago`;
};

export const stars = (n) => "★".repeat(n) + "☆".repeat(5 - n);