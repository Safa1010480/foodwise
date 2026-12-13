export default function ExpiryBadge({ status, label }) {
  const styles = {
    expired: {
      wrapper: "bg-rust-soft text-rust-dark border-rust",
      dot: "bg-rust-dark",
    },
    expiring_soon: {
      wrapper: "bg-cream text-rust border-rust/70",
      dot: "bg-rust",
    },
    fresh: {
      wrapper: "bg-sage-soft text-ink border-sage",
      dot: "bg-sage",
    },
  };

  const theme = styles[status] || styles.fresh;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${theme.wrapper}`}
    >
      <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${theme.dot}`} />
      {label}
    </span>
  );
}
