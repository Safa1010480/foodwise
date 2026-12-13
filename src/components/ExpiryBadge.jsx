export default function ExpiryBadge({ status, label }) {
  const styles = {
    expired: {
      wrapper: "bg-terracotta/12 text-terracotta border-terracotta/25",
      dot: "bg-terracotta",
    },
    expiring_soon: {
      wrapper: "bg-amber-warn/15 text-amber-warn border-amber-warn/30",
      dot: "bg-amber-warn",
    },
    fresh: {
      wrapper: "bg-sage-soft/75 text-forest-dark border-sage/30",
      dot: "bg-forest-light",
    },
  };

  const theme = styles[status] || styles.fresh;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${theme.wrapper}`}
    >
      <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${theme.dot}`} />
      {label}
    </span>
  );
}
