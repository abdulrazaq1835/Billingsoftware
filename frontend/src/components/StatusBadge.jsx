const styles = {
  paid: "bg-green-100 text-green-800",
  partial: "bg-orange-100 text-orange-800",
  unpaid: "bg-red-100 text-red-800"
};

export default function StatusBadge({ status }) {
  return (
    <span
      className={`px-2 py-0.5 rounded text-xs font-medium capitalize ${
        styles[status] || "bg-gray-100 text-gray-700"
      }`}
    >
      {status}
    </span>
  );
}