export const CATEGORIES = [
  { value: "COOKED_MEALS", label: "Cooked Meals" },
  { value: "BAKERY", label: "Bakery & Bread" },
  { value: "PRODUCE", label: "Fresh Produce" },
  { value: "DAIRY", label: "Dairy & Eggs" },
  { value: "PACKAGED", label: "Packaged Food" },
  { value: "BEVERAGES", label: "Beverages" },
  { value: "OTHER", label: "Other" },
];

export const UNITS = [
  { value: "MEALS", label: "Meals" },
  { value: "KG", label: "Kilograms" },
  { value: "BOXES", label: "Boxes" },
  { value: "LITERS", label: "Liters" },
  { value: "ITEMS", label: "Items" },
];

export const categoryLabel = (code) =>
  CATEGORIES.find((c) => c.value === code)?.label || code;

export const unitLabel = (code) =>
  UNITS.find((u) => u.value === code)?.label || code;

export const formatDateTime = (iso) => {
  if (!iso) return "—";
  const d = new Date(iso);
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

export const formatDate = (iso) => {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

export const formatQty = (value) => {
  const num = parseFloat(value);
  if (Number.isNaN(num)) return value;
  return Number.isInteger(num) ? String(num) : num.toFixed(1);
};

export const toLocalDateTimeInput = (dateObj = new Date()) => {
  const pad = (n) => String(n).padStart(2, "0");
  return `${dateObj.getFullYear()}-${pad(dateObj.getMonth() + 1)}-${pad(
    dateObj.getDate()
  )}T${pad(dateObj.getHours())}:${pad(dateObj.getMinutes())}`;
};

export const timeUntil = (iso) => {
  if (!iso) return "";
  const diffMs = new Date(iso).getTime() - Date.now();
  if (diffMs <= 0) return "Expired";
  const mins = Math.floor(diffMs / 60000);
  if (mins < 60) return `${mins}m left`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ${mins % 60}m left`;
  const days = Math.floor(hrs / 24);
  return `${days}d ${hrs % 24}h left`;
};
