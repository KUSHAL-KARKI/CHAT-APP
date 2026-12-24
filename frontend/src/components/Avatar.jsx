const COLORS = [
  "bg-sky-600",
  "bg-emerald-600",
  "bg-violet-600",
  "bg-rose-600",
  "bg-amber-600",
  "bg-teal-600",
];

// Same name always gives the same color
const pickColor = (text) => {
  let hash = 0;
  for (const ch of text) hash = (hash * 31 + ch.charCodeAt(0)) | 0;
  return COLORS[Math.abs(hash) % COLORS.length];
};

const Avatar = ({ user, size = "w-12 h-12", textSize = "text-xl" }) => {
  const name = user?.username || user?.fullName || "?";
  const letter = name.trim().charAt(0).toUpperCase() || "?";

  return (
    <div
      className={`${size} ${pickColor(name)} ${textSize} rounded-full flex items-center justify-center text-white font-bold select-none`}
    >
      {letter}
    </div>
  );
};

export default Avatar;
